"""Command-line interface. Run python3 scripts/data.py --help."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import subprocess
import sys

from .store import TYPES, Store, read_json, require
from . import operations as ops


def mutation(parser):
    parser.add_argument('--diff', action='store_true', help='Print unified diffs for changed text files')
    parser.add_argument('--dry-run', action='store_true', help='Validate and print the proposed changes without saving')


def record_args(parser):
    parser.add_argument('type', choices=TYPES)
    parser.add_argument('id')


def parser(fixed_type=None):
    p = argparse.ArgumentParser(description='OEG website data management. Python 3.10+; writes reuse the installed Node/AJV validator.')
    p.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[3], help='Website checkout (defaults to this script’s repository)')
    sub = p.add_subparsers(dest='command', required=True)
    sub.add_parser('types', help='List every supported content type and location')
    q = sub.add_parser('schema', help='Print the authoritative JSON Schema')
    q.add_argument('type', choices=TYPES)
    q.add_argument('--name', help='Configuration name, e.g. media or navigation')
    q = sub.add_parser('template', help='Print an empty schema-driven record to fill in; does not create live content')
    record_args(q)
    q = sub.add_parser('list', help='List records as JSON')
    q.add_argument('type', choices=TYPES)
    q.add_argument('--archived', action='store_true')
    for cmd in ('show', 'references'):
        q = sub.add_parser(cmd)
        record_args(q)
    q = sub.add_parser('check', help='Validate all data, references and configured images')
    q.add_argument('--build', action='store_true', help='Also compile MDX, types and all website routes')
    sub.add_parser('stats', help='Count active and archived records by type')
    sub.add_parser('audit', help='Report draft TODOs and potentially unused local assets; never deletes files')
    for cmd in ('new', 'edit'):
        q = sub.add_parser(cmd, help='Create a record' if cmd == 'new' else 'Patch metadata or replace blog bodies')
        if cmd == 'new' and fixed_type:
            q.add_argument('id')
            q.set_defaults(type=fixed_type)
        else:
            record_args(q)
        q.add_argument('--data', type=Path, help='JSON record (new) or RFC 7396 JSON merge patch (edit)')
        q.add_argument('--set', action='append', default=[], metavar='/FIELD=JSON', help='Assign a JSON value using a JSON Pointer; repeatable')
        for field in ('title', 'description'):
            for lang in ('en', 'es'):
                q.add_argument('--' + field + '-' + lang)
        q.add_argument('--source')
        for lang in ('en', 'es'):
            q.add_argument('--body-' + lang, type=Path, help='Blog MDX file to copy verbatim')
        mutation(q)
    for cmd in ('archive', 'restore', 'publish', 'unpublish', 'remove'):
        q = sub.add_parser(cmd)
        record_args(q)
        q.add_argument('--date', help='YYYY-MM-DD: departure date for archive, publication date for publish')
        q.add_argument('--confirm', help='Repeat the ID to confirm removal')
        mutation(q)
    for cmd in ('link', 'unlink'):
        q = sub.add_parser(cmd, help='Add/remove a related entity ID without editing JSON arrays')
        record_args(q)
        q.add_argument('field', choices=[k for k in ops.REFERENCES if k != 'affiliationId'])
        q.add_argument('target')
        mutation(q)
    q = sub.add_parser('translate', help='Set a UI translation in both languages together')
    q.add_argument('key')
    q.add_argument('--en', required=True)
    q.add_argument('--es', required=True)
    mutation(q)
    q = sub.add_parser('asset-add', help='Copy a local image, optionally attaching it to a record’s photo')
    q.add_argument('file', type=Path)
    q.add_argument('--name')
    q.add_argument('--folder', choices=['media', 'editorial', 'branding'], default='media')
    q.add_argument('--type', choices=TYPES)
    q.add_argument('--id')
    mutation(q)
    q = sub.add_parser('export', help='Export all content as a ZIP bundle (includes archives)')
    q.add_argument('output', type=Path)
    q.add_argument('--assets', action='store_true', help='Include public images and example downloads too')
    q = sub.add_parser('import', help='Merge a ZIP bundle into staged data and validate before saving')
    q.add_argument('file', type=Path)
    q.add_argument('--replace', action='store_true', help='Permit overwriting different existing files')
    mutation(q)
    q = sub.add_parser('undo', help='Restore one operation’s backup, refusing to overwrite newer edits')
    q.add_argument('backup')
    mutation(q)
    q = sub.add_parser('backups', help='List recoverable data operations')
    q = sub.add_parser('catalog-sync', help='Run the official catalogue importer against a staged data tree')
    q.add_argument('source_dir', type=Path)
    q.add_argument('--commit', required=True)
    q.add_argument('--date', required=True)
    mutation(q)
    return p


def main(argv=None, fixed_type=None):
    args = parser(fixed_type).parse_args(argv)
    try:
        store = Store(args.root)
        cmd = args.command
        if cmd == 'types':
            value = {k: 'content/' + directory for k, (directory, _) in TYPES.items()}
            value['translations'] = 'content/translations/{en,es}.json (translate command)'
            value['assets'] = 'public/ (asset-add, export --assets, import)'
        elif cmd == 'schema':
            value = store.schema(args.type, args.name)
        elif cmd == 'template':
            value = ops.scaffold(store, args.type, args.id, args.id if args.type == 'config' else None)
        elif cmd == 'list':
            value = [{'path': str(p.relative_to(store.root)), 'data': read_json(p)} for p in store.records(args.type, args.archived)]
        elif cmd == 'show':
            value = read_json(store.locate(args.type, args.id, True))
        elif cmd == 'references':
            store.locate(args.type, args.id, True)
            value = ops.references(store, args.type, args.id)
        elif cmd == 'stats':
            value = {kind: {'active': len(store.records(kind)), 'archived': len(store.records(kind, True)) - len(store.records(kind))} for kind in TYPES}
        elif cmd == 'audit':
            texts = '\n'.join(p.read_text(encoding='utf-8', errors='replace') for folder in ('content', 'src') for p in (store.root / folder).rglob('*') if p.is_file())
            assets = sorted(p.relative_to(store.root / 'public').as_posix() for p in (store.root / 'public').rglob('*') if p.is_file())
            value = {'assetCount': len(assets), 'unreferencedAssetCandidates': [a for a in assets if a not in ('_redirects', '_headers', 'robots.txt', 'favicon.ico', 'favicon.svg') and '/' + a not in texts and Path(a).name not in texts],
                     'unfinishedDraftBodies': [str(p.relative_to(store.root)) for p in (store.root / 'content/blog').glob('*/*.mdx') if '<!-- TODO: write and review the' in p.read_text(encoding='utf-8')],
                     'note': 'Asset candidates are advisory: dynamic references may exist. No files are removed.'}
        elif cmd == 'backups':
            value = [p.parent.name for p in sorted((store.root / '.content-backups').glob('*/manifest.json'))]
        else:
            value = None
            if cmd == 'check':
                print(store.validate())
                if args.build:
                    subprocess.run(['npm', 'run', 'build'], cwd=store.root, check=True)
            elif cmd in ('new', 'edit'):
                require(args.type == 'blog' or not (args.body_en or args.body_es), 'MDX bodies apply only to blog posts')
                ops.edit(store, args, creating=cmd == 'new')
            elif cmd in ('archive', 'restore', 'publish', 'unpublish', 'link', 'unlink', 'remove'):
                ops.lifecycle(store, args)
            elif cmd == 'translate':
                ops.translate(store, args)
            elif cmd == 'asset-add':
                ops.asset_add(store, args)
            elif cmd == 'export':
                ops.export_bundle(store, args)
            elif cmd == 'import':
                ops.import_bundle(store, args)
            elif cmd == 'undo':
                ops.undo(store, args)
            elif cmd == 'catalog-sync':
                ops.catalog_sync(store, args)
        if value is not None:
            print(json.dumps(value, ensure_ascii=False, indent=2))
        return 0
    except (ValueError, KeyError, TypeError, IndexError, OSError, subprocess.SubprocessError, ops.zipfile.BadZipFile) as exc:
        print(f'Error: {exc}', file=sys.stderr)
        return 1
