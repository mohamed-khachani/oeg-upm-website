#!/usr/bin/env python3
"""List IDs and titles in a content category."""
import argparse
from content_utils import CONTENT, TYPES, load, run


def main():
    parser = argparse.ArgumentParser(description='List content records and their IDs.')
    parser.add_argument('type', choices=[*TYPES, 'config'])
    args = parser.parse_args()
    folder = CONTENT / ('config' if args.type == 'config' else TYPES[args.type][0])
    for path in sorted(folder.glob('*/metadata.json' if args.type == 'blog' else '*.json')):
        item = load(path)
        title = item.get('title', {}).get('en', '') if isinstance(item, dict) else ''
        item_id = item.get('id', path.stem) if isinstance(item, dict) else path.stem
        print(f'{item_id}\t{title}')


if __name__ == '__main__':
    run(main)
