"""Repository data access, canonical validation and recoverable transactions (stdlib only)."""
from __future__ import annotations

import contextlib
import datetime as dt
import difflib
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import uuid

TYPES = {
    'person': ('people/active', 'person'), 'research': ('research', 'research'),
    'project': ('projects', 'project'), 'publication': ('publications', 'publication'),
    'resource': ('resources', 'resource'), 'blog': ('blog', 'blog-post'),
    'opportunity': ('opportunities/active', 'opportunity'),
    'organization': ('organizations', 'organization'), 'award': ('awards', 'award'),
    'page': ('pages', 'page'), 'config': ('config', None),
}
REFERENCES = {'researchAreaIds': 'research', 'personIds': 'person', 'projectIds': 'project',
              'authorIds': 'person', 'mentionedPersonIds': 'person', 'resourceIds': 'resource',
              'publicationIds': 'publication', 'affiliationId': 'organization'}
ID = re.compile(r'^[a-zA-Z0-9][a-zA-Z0-9-]*$')


def require(condition, message):
    if not condition:
        raise ValueError(message)


def json_bytes(value):
    return (json.dumps(value, ensure_ascii=False, indent=2) + '\n').encode()


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def safe_path(root, relative):
    require(isinstance(relative, str) and '\\' not in relative, 'Invalid path')
    p = Path(relative)
    require(not p.is_absolute() and '..' not in p.parts, f'Unsafe path: {relative}')
    target = root / p
    require(target.resolve().is_relative_to(root.resolve()), f'Path escapes repository: {relative}')
    return target


def managed_path(relative):
    p = Path(relative)
    return bool(p.parts and p.parts[0] in ('content', 'public') and not any(x.startswith('.') for x in p.parts))


def snapshot(root):
    result = {}
    for folder in ('content', 'public'):
        for p in (root / folder).rglob('*'):
            if p.is_file():
                require(not p.is_symlink(), f'Symlink not supported in data: {p}')
                result[p.relative_to(root).as_posix()] = p.read_bytes()
    return result


def digest(data):
    return hashlib.sha256(data).hexdigest() if data is not None else None


def body_ready(body):
    visible_source = re.sub(r'<!--.*?-->', '', body, flags=re.S).strip()
    return bool(visible_source) and '<!-- TODO: write and review the' not in body


class Store:
    def __init__(self, root):
        self.root = Path(root).resolve()
        require((self.root / 'schemas/person.schema.json').is_file(), 'Not an OEG website repository')

    def schema(self, kind, name=None):
        require(kind in TYPES, f'Unknown type: {kind}')
        schema = TYPES[kind][1]
        if kind == 'config':
            require(name and ID.fullmatch(name), 'Specify the configuration name')
            schema = 'config/' + name
        p = self.root / 'schemas' / (schema + '.schema.json')
        require(p.is_file(), f'Unknown schema: {schema}')
        return read_json(p)

    def records(self, kind, archived=False):
        folder = self.root / 'content' / TYPES[kind][0]
        paths = list(folder.glob('*/metadata.json' if kind == 'blog' else '*.json'))
        if archived and kind in ('person', 'opportunity'):
            paths += list((folder.parent / 'archive').glob('*.json'))
        return sorted(paths)

    def locate(self, kind, identifier, archived=False):
        require(ID.fullmatch(identifier), 'Identifiers must contain letters, numbers and hyphens only')
        for p in self.records(kind, archived):
            data = read_json(p)
            if (data.get('id') if isinstance(data, dict) else p.stem) == identifier:
                return p
            if kind == 'config' and p.stem == identifier:
                return p
        raise ValueError(f'{kind} {identifier!r} not found')

    def destination(self, kind, identifier, slug=None):
        require(ID.fullmatch(identifier), 'Invalid identifier')
        if kind == 'blog':
            slug = slug or identifier
            require(ID.fullmatch(slug), 'Invalid blog slug')
            return f'content/blog/{slug}/metadata.json'
        return f'content/{TYPES[kind][0]}/{identifier}.json'

    def validate(self, tree=None):
        tree = Path(tree or self.root)
        node = shutil.which('node')
        loader = self.root / 'node_modules/tsx/dist/loader.mjs'
        require(node and loader.is_file(), 'Validation requires Node and npm ci in the website repository')
        result = subprocess.run([node, '--import', str(loader), str(self.root / 'scripts/validate-content.ts')],
                                cwd=tree, capture_output=True, text=True)
        require(result.returncode == 0, (result.stderr or result.stdout).strip())
        # Validate relationships outside the original TypeScript validator as well.
        entities = {}
        for kind in TYPES:
            if kind in ('page', 'config'):
                continue
            folder = tree / 'content' / TYPES[kind][0]
            paths = list(folder.glob('*/metadata.json' if kind == 'blog' else '*.json'))
            if kind in ('person', 'opportunity'):
                paths += list((folder.parent / 'archive').glob('*.json'))
            for p in paths:
                d = read_json(p)
                require(d['id'] not in entities, f'Duplicate ID including archives: {d["id"]}')
                entities[d['id']] = (kind, d)
        for kind, d in entities.values():
            if d.get('photo'):
                require(str(d['photo']).startswith('/') and safe_path(tree / 'public', d['photo'][1:]).is_file(), f'{d["id"]}: missing photo')
            if kind == 'blog' and d.get('status') == 'published':
                for lang in ('en', 'es'):
                    body = (tree / 'content/blog' / d['slug'] / (lang + '.mdx')).read_text(encoding='utf-8')
                    require(body_ready(body), f'{d["id"]}: complete {lang}.mdx before publishing')
            for field, target in REFERENCES.items():
                values = d.get(field) or []
                if isinstance(values, str):
                    values = [values]
                for identifier in values:
                    require(identifier in entities and entities[identifier][0] == target,
                            f'{d["id"]}: invalid {field}: {identifier}')
        for p in (tree / 'content/config').glob('*.json'):
            def images(value):
                if isinstance(value, dict):
                    if isinstance(value.get('src'), str) and value['src'].startswith('/'):
                        require(safe_path(tree / 'public', value['src'][1:]).is_file(), f'{p.name}: missing {value["src"]}')
                    for v in value.values():
                        images(v)
                elif isinstance(value, list):
                    for v in value:
                        images(v)
            images(read_json(p))
        home = read_json(tree / 'content/pages/home.json')
        group_types = {'people': 'person', 'projects': 'project', 'publications': 'publication',
                       'resources': 'resource', 'blog': 'blog', 'research': 'research', 'join-us': 'opportunity'}
        for group, ids in home.get('featured', {}).items():
            for identifier in ids:
                require(identifier in entities and entities[identifier][0] == group_types.get(group),
                        f'Invalid home featured reference: {group}/{identifier}')
        contact = read_json(tree / 'content/config/contact.json')
        require(not contact.get('enabled') or str(contact.get('endpoint', '')).startswith('https://'),
                'Enabled contact endpoint must use HTTPS')
        return result.stdout.strip()

    @contextlib.contextmanager
    def transaction(self, dry_run=False, show_diff=False):
        lock = self.root / '.content-tools.lock'
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        except FileExistsError:
            raise ValueError('Another data operation is running (.content-tools.lock). If it crashed, inspect and remove the stale lock.') from None
        try:
            os.close(fd)
            baseline = snapshot(self.root)
            with tempfile.TemporaryDirectory(prefix='oeg-data-') as tmp:
                tree = Path(tmp)
                for folder in ('content', 'public', 'schemas'):
                    shutil.copytree(self.root / folder, tree / folder)
                yield tree
                self.validate(tree)
                current = snapshot(tree)
                changes = {p: current.get(p) for p in baseline.keys() | current.keys() if baseline.get(p) != current.get(p)}
                for p in sorted(changes):
                    print(('DELETE ' if changes[p] is None else 'UPDATE ' if p in baseline else 'CREATE ') + p)
                    if show_diff:
                        try:
                            before = (baseline.get(p) or b'').decode('utf-8').splitlines(keepends=True)
                            after = (changes[p] or b'').decode('utf-8').splitlines(keepends=True)
                            print(''.join(difflib.unified_diff(before, after, fromfile='a/' + p, tofile='b/' + p)), end='')
                        except UnicodeDecodeError:
                            print('(binary asset)')
                if not changes or dry_run:
                    print('Dry run: no files changed.' if dry_run else 'No changes.')
                    return
                require(snapshot(self.root) == baseline, 'Data changed during validation; retry against the latest files')
                self._commit(baseline, changes)
        finally:
            lock.unlink(missing_ok=True)

    def _commit(self, baseline, changes):
        token = dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '-' + uuid.uuid4().hex[:8]
        backup = self.root / '.content-backups' / token
        backup.mkdir(parents=True)
        manifest = {}
        for p, after in changes.items():
            before = baseline.get(p)
            manifest[p] = {'before': digest(before), 'after': digest(after)}
            if before is not None:
                target = backup / p
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(before)
        (backup / 'manifest.json').write_bytes(json_bytes(manifest))
        applied = []
        try:
            for p, data in sorted(changes.items()):
                self._write(p, data)
                applied.append(p)
        except BaseException:
            for p in reversed(applied):
                self._write(p, baseline.get(p))
            raise
        print(f'Backup: {token}\nValidated and saved. Rebuild the website to update its output.')

    def _write(self, relative, data):
        require(managed_path(relative), 'Only content/ and public/ may be changed')
        p = safe_path(self.root, relative)
        if data is None:
            p.unlink(missing_ok=True)
            return
        p.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(prefix='.oeg-write-', dir=p.parent)
        try:
            with os.fdopen(fd, 'wb') as f:
                f.write(data)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, p)
        finally:
            Path(tmp).unlink(missing_ok=True)
