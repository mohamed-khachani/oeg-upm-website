#!/usr/bin/env python3
"""Create a blog draft from a metadata JSON file and two Markdown/MDX files."""
import argparse
from pathlib import Path
import shutil
from content_utils import CONTENT, TYPES, identifier, load, run, validate_record, save


def main():
    parser = argparse.ArgumentParser(description='Create a blog draft from metadata and English/Spanish Markdown files.')
    parser.add_argument('metadata', help='JSON metadata file')
    parser.add_argument('english', help='English .md or .mdx file')
    parser.add_argument('spanish', help='Spanish .md or .mdx file')
    args = parser.parse_args()
    data = load(args.metadata)
    validate_record('blog', data)
    data['status'] = 'draft'
    data['publishedAt'] = None
    slug = identifier(data['slug'])
    folder = CONTENT / 'blog' / slug
    if folder.exists():
        raise ValueError(f'Blog directory already exists: {slug}')
    for path in (args.english, args.spanish):
        if Path(path).suffix.lower() not in ('.md', '.mdx') or not Path(path).is_file():
            raise ValueError(f'Provide an existing .md or .mdx file: {path}')
        if not Path(path).read_text(encoding='utf-8').strip():
            raise ValueError(f'Article body is empty: {path}')
    for kind, (directory, _) in TYPES.items():
        if kind == 'page':
            continue
        paths = list((CONTENT / directory).glob('*/metadata.json' if kind == 'blog' else '*.json'))
        if kind in ('person', 'opportunity'):
            paths += list((CONTENT / directory).parent.joinpath('archive').glob('*.json'))
        if any(load(path).get('id') == data['id'] for path in paths):
            raise ValueError(f'ID already exists: {data["id"]}')
    folder.mkdir(parents=True)
    try:
        shutil.copyfile(args.english, folder / 'en.mdx')
        shutil.copyfile(args.spanish, folder / 'es.mdx')
        save(folder / 'metadata.json', data)
    except BaseException:
        shutil.rmtree(folder)
        raise
    print('Draft created. Review it before publishing.')


if __name__ == '__main__':
    run(main)
