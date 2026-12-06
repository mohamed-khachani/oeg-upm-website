"""Data operations; every mutation targets a temporary validated tree."""
from __future__ import annotations

import copy
import datetime as dt
import json
from pathlib import Path
import re
import shutil
import stat
import subprocess
import os
import zipfile
import xml.etree.ElementTree as ET

from .store import TYPES, REFERENCES, Store, require, read_json, json_bytes, safe_path, managed_path, digest, body_ready


def scaffold(store, kind, identifier, name=None):
    schema = store.schema(kind, name)
    common = read_json(store.root / 'schemas/common.schema.json')
    def seed(rule):
        if '$ref' in rule:
            ref = rule['$ref']
            target = common if ref.startswith('common.schema.json') else schema
            for key in ref.split('#', 1)[1].strip('/').split('/'):
                target = target[key]
            return seed(target)
        if 'const' in rule:
            return rule['const']
        if 'enum' in rule:
            return None
        typ = rule.get('type')
        if isinstance(typ, list):
            if 'null' in typ:
                return None
            typ = typ[0]
        if typ == 'object':
            return {k: seed(rule['properties'][k]) for k in rule.get('required', [])}
        if typ == 'array':
            return [seed(rule['items']) for _ in range(rule.get('minItems', 0))]
        return {'string': '', 'integer': None, 'number': None, 'boolean': False}.get(typ)
    data = seed(schema)
    if isinstance(data, dict):
        if 'id' in schema.get('properties', {}):
            data['id'] = identifier
        if 'slug' in data:
            data['slug'] = identifier
        if kind == 'blog':
            data.update(status='draft', publishedAt=None, category='technical')
        if kind == 'opportunity':
            data['status'] = 'closed'
    return data


def merge_patch(target, patch):
    if not isinstance(patch, dict):
        return patch
    target = target.copy() if isinstance(target, dict) else {}
    for key, value in patch.items():
        if value is None:
            target.pop(key, None)
        else:
            target[key] = merge_patch(target.get(key), value)
    return target


def set_pointer(data, assignment):
    pointer, sep, raw = assignment.partition('=')
    require(sep and pointer.startswith('/'), '--set expects /json/pointer=JSON_VALUE')
    value = json.loads(raw)
    keys = [k.replace('~1', '/').replace('~0', '~') for k in pointer[1:].split('/')]
    current = data
    for key in keys[:-1]:
        if isinstance(current, dict):
            current = current.setdefault(key, {})
        else:
            current = current[int(key)]
    key = keys[-1]
    if isinstance(current, list):
        if key == '-':
            current.append(value)
        else:
            current[int(key)] = value
    else:
        current[key] = value


def update_data(data, args, creating=False):
    if args.data:
        supplied = read_json(args.data)
        if creating:
            # Null is a legitimate schema value on creation, not a deletion.
            data = {**data, **supplied} if isinstance(data, dict) and isinstance(supplied, dict) else supplied
        else:
            data = merge_patch(data, supplied)
    for field in ('title', 'description'):
        for lang in ('en', 'es'):
            value = getattr(args, field + '_' + lang, None)
            if value is not None:
                data.setdefault(field, {})[lang] = value
    if getattr(args, 'source', None):
        data['source'] = args.source
    for assignment in args.set:
        set_pointer(data, assignment)
    return data


def write_bodies(tree, metadata, args, creating=False):
    folder = tree / 'content/blog' / metadata['slug']
    for lang in ('en', 'es'):
        body = getattr(args, 'body_' + lang, None)
        p = folder / (lang + '.mdx')
        if body:
            p.write_text(Path(body).read_text(encoding='utf-8'), encoding='utf-8')
        elif creating:
            p.write_text(f'<!-- TODO: write and review the {lang} article before publishing. -->\n', encoding='utf-8')


def edit(store, args, creating=False):
    with store.transaction(args.dry_run, args.diff) as tree:
        stage = Store(tree)
        if creating:
            data = update_data(scaffold(store, args.type, args.id, args.id if args.type == 'config' else None), args, True)
            require(not isinstance(data, dict) or data.get('id') == args.id, 'The ID must match the new record ID')
            p = tree / store.destination(args.type, args.id, data.get('slug') if isinstance(data, dict) else None)
            require(not p.exists(), 'Record already exists; use edit')
        else:
            p = stage.locate(args.type, args.id, True)
            old = read_json(p)
            data = update_data(copy.deepcopy(old), args)
            if isinstance(old, dict):
                require(isinstance(data, dict) and data.get('id') == old.get('id') and data.get('slug') == old.get('slug'),
                        'IDs and slugs are immutable; create a new record to change identity')
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(json_bytes(data))
        if args.type == 'blog':
            write_bodies(tree, data, args, creating)


def references(store, kind, identifier):
    hits = []
    for p in (store.root / 'content').rglob('*.json'):
        data = read_json(p)
        if not isinstance(data, dict):
            continue
        for field, target in REFERENCES.items():
            values = data.get(field) or []
            if isinstance(values, str):
                values = [values]
            if target == kind and identifier in values:
                hits.append(f'{p.relative_to(store.root)}: {field}')
        if kind == 'person' and any(isinstance(a, dict) and a.get('personId') == identifier for a in data.get('authors', [])):
            hits.append(f'{p.relative_to(store.root)}: authors')
        if p.name == 'home.json':
            for group, ids in data.get('featured', {}).items():
                if identifier in ids:
                    hits.append(f'{p.relative_to(store.root)}: featured.{group}')
    return hits


def lifecycle(store, args):
    with store.transaction(args.dry_run, args.diff) as tree:
        stage = Store(tree)
        p = stage.locate(args.type, args.id, True)
        data = read_json(p)
        if args.command in ('archive', 'restore'):
            require(args.type in ('person', 'opportunity'), 'Archive/restore supports person and opportunity; use edit for other statuses')
            archiving = args.command == 'archive'
            require(p.parent.name == ('active' if archiving else 'archive'), 'Record already has the requested archive state')
            if args.type == 'person':
                require(not archiving or args.date, 'Archiving a person requires --date YYYY-MM-DD')
                data['endDate'] = dt.date.fromisoformat(args.date).isoformat() if archiving else None
            else:
                data['status'] = 'closed' if archiving else 'open'
            dest = p.parent.parent / ('archive' if archiving else 'active') / p.name
            require(not dest.exists(), 'Archive destination exists')
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(json_bytes(data))
            p.unlink()
        elif args.command in ('publish', 'unpublish'):
            require(args.type == 'blog', 'Publish/unpublish supports blog posts')
            data['status'] = 'published' if args.command == 'publish' else 'draft'
            if args.command == 'publish':
                require(args.date, 'Publishing requires an explicit --date YYYY-MM-DD (future dates schedule publication)')
                data['publishedAt'] = dt.date.fromisoformat(args.date).isoformat()
                for lang in ('en', 'es'):
                    body = (p.parent / (lang + '.mdx')).read_text(encoding='utf-8')
                    require(body_ready(body), f'Complete {lang}.mdx before publishing')
            p.write_bytes(json_bytes(data))
        elif args.command in ('link', 'unlink'):
            require(args.field in REFERENCES and args.field != 'affiliationId', 'Use an array relationship field, or edit affiliationId')
            values = data.setdefault(args.field, [])
            if args.command == 'link' and args.target not in values:
                values.append(args.target)
            elif args.command == 'unlink' and args.target in values:
                values.remove(args.target)
            p.write_bytes(json_bytes(data))
        elif args.command == 'remove':
            require(args.type not in ('page', 'config'), 'Core pages and configuration cannot be removed; use edit')
            require(args.confirm == args.id, 'Removal requires --confirm ID; use archive for historical people')
            hits = references(stage, args.type, args.id)
            require(not hits, 'Record is referenced:\n' + '\n'.join(hits))
            if args.type == 'blog':
                shutil.rmtree(p.parent)
                media_path = tree / 'content/config/media.json'
                media = read_json(media_path)
                media.get('blog', {}).pop(data['slug'], None)
                media_path.write_bytes(json_bytes(media))
            else:
                p.unlink()


def translate(store, args):
    with store.transaction(args.dry_run, args.diff) as tree:
        for lang in ('en', 'es'):
            p = tree / f'content/translations/{lang}.json'
            data = read_json(p)
            data[args.key] = getattr(args, lang)
            p.write_bytes(json_bytes(data))


def validate_svg(payload):
    text = payload.decode('utf-8')
    require(not re.search(r'<!DOCTYPE|<!ENTITY', text, re.I), 'SVG declarations are not supported')
    try:
        root = ET.fromstring(text)
    except ET.ParseError as exc:
        raise ValueError(f'Invalid SVG: {exc}') from exc
    require(root.tag.split('}')[-1] == 'svg', 'Not an SVG image')
    forbidden = {'script', 'foreignobject', 'iframe', 'object', 'embed', 'style', 'animate', 'animatetransform', 'set'}
    for element in root.iter():
        require(element.tag.split('}')[-1].lower() not in forbidden, 'SVG contains active or embedded content')
        for key, value in element.attrib.items():
            name = key.split('}')[-1].lower()
            require(not name.startswith('on'), 'SVG event handlers are not supported')
            if name in ('href', 'src'):
                require(value.startswith('#'), 'SVG external references are not supported')
            if name == 'style':
                require(not re.search(r'url\s*\(|@import|expression|javascript|\\', value, re.I), 'SVG active styles are not supported')


def asset_add(store, args):
    source = Path(args.file).resolve()
    require(source.is_file(), 'Image not found')
    suffix = source.suffix.lower()
    require(suffix in ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'), 'Unsupported image type')
    payload = source.read_bytes()
    require(len(payload) <= 20 * 1024 * 1024, 'Image exceeds 20 MiB')
    if suffix == '.svg':
        validate_svg(payload)
    else:
        valid = (suffix in ('.jpg', '.jpeg') and payload.startswith(b'\xff\xd8\xff') or
                 suffix == '.png' and payload.startswith(b'\x89PNG\r\n\x1a\n') or
                 suffix == '.gif' and payload[:6] in (b'GIF87a', b'GIF89a') or
                 suffix == '.webp' and payload[:4] == b'RIFF' and payload[8:12] == b'WEBP')
        require(valid, 'File signature does not match the image extension')
    require(args.folder != 'editorial' or suffix == '.webp', 'Editorial images must be WebP to match the media schema')
    name = args.name or source.name
    require(Path(name).name == name and Path(name).suffix.lower() == suffix, 'Use a basename with the original extension')
    with store.transaction(args.dry_run, args.diff) as tree:
        dest = safe_path(tree, 'public/' + args.folder + '/' + name)
        require(not dest.exists(), 'Asset already exists; choose a different name')
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(payload)
        if args.type or args.id:
            require(args.type and args.id, 'Attach an asset using both --type and --id')
            p = Store(tree).locate(args.type, args.id, True)
            data = read_json(p)
            data['photo'] = '/' + args.folder + '/' + name
            p.write_bytes(json_bytes(data))
    print('/' + args.folder + '/' + name)


def export_bundle(store, args):
    output = Path(args.output).resolve()
    require(not output.exists(), 'Export destination already exists')
    require(not output.is_relative_to(store.root / 'content') and not output.is_relative_to(store.root / 'public'), 'Export outside content/ and public/')
    with zipfile.ZipFile(output, 'x', compression=zipfile.ZIP_DEFLATED) as z:
        for folder in ('content', 'public') if args.assets else ('content',):
            for p in sorted((store.root / folder).rglob('*')):
                if p.is_file():
                    require(not p.is_symlink(), 'Cannot export symlinks')
                    z.write(p, p.relative_to(store.root))
    print(f'Exported {output}. Includes archived/private editorial records; this is a local data bundle, not a hosting package.')


def import_bundle(store, args):
    with store.transaction(args.dry_run, args.diff) as tree, zipfile.ZipFile(args.file) as z:
        entries = z.infolist()
        require(len(entries) <= 10000 and sum(e.file_size for e in entries) <= 100 * 1024 * 1024, 'Bundle is too large')
        seen = set()
        for entry in entries:
            name = entry.filename
            require(name not in seen, 'Duplicate ZIP path')
            seen.add(name)
            require(managed_path(name), 'Bundle may contain only content/ and public/ data')
            p = safe_path(tree, name)
            if name.startswith('public/') and not entry.is_dir():
                require(name in ('public/_redirects', 'public/_headers') or p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.csv', '.json', '.txt', '.xml', '.webmanifest'), 'Unsupported public data asset: ' + name)
                if p.suffix.lower() == '.svg':
                    if not p.exists() or p.read_bytes() != z.read(entry):
                        validate_svg(z.read(entry))
            require(not stat.S_ISLNK(entry.external_attr >> 16), 'ZIP symlinks are not supported')
            if entry.is_dir():
                continue
            payload = z.read(entry)
            if p.exists() and p.read_bytes() != payload:
                require(args.replace, f'{name} exists; use --replace with --dry-run to review overwrites')
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_bytes(payload)


def undo(store, args):
    require(re.fullmatch(r'\d{8}T\d{6}Z-[a-f0-9]{8}', args.backup), 'Use the backup ID printed by a previous operation')
    folder = store.root / '.content-backups' / args.backup
    manifest = read_json(folder / 'manifest.json')
    with store.transaction(args.dry_run, args.diff) as tree:
        for relative, hashes in manifest.items():
            require(managed_path(relative), 'Invalid backup path')
            p = safe_path(tree, relative)
            require(digest(p.read_bytes() if p.exists() else None) == hashes['after'], f'{relative} changed since that backup; refusing to overwrite newer edits')
            if hashes['before'] is None:
                p.unlink()
            else:
                original = safe_path(folder, relative).read_bytes()
                require(digest(original) == hashes['before'], 'Backup checksum mismatch')
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_bytes(original)


def catalog_sync(store, args):
    require(re.fullmatch('[a-f0-9]{40}', args.commit), 'Provide the exact source commit SHA')
    date = dt.date.fromisoformat(args.date).isoformat()
    source = Path(args.source_dir).resolve()
    require((source / 'cards_data.json').is_file(), 'Source directory needs cards_data.json')
    with store.transaction(args.dry_run, args.diff) as tree:
        env = dict(os.environ, OEG_CATALOG_COMMIT=args.commit, OEG_CATALOG_DATE=date)
        subprocess.run(['node', str(store.root / 'scripts/import-software-catalog.mjs'), str(source)], cwd=tree, env=env, check=True)
