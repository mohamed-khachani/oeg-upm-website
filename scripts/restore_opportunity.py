#!/usr/bin/env python3
"""Restore an archived opportunity as closed for review."""
import argparse
from content_utils import CONTENT, identifier, load, run, save


def main():
    parser = argparse.ArgumentParser(description='Restore an archived opportunity as closed for review.')
    parser.add_argument('id')
    args = parser.parse_args()
    source = CONTENT / 'opportunities/archive' / (identifier(args.id) + '.json')
    item = load(source)
    item['status'] = 'closed'
    save(CONTENT / 'opportunities/active' / source.name, item)
    source.unlink()


if __name__ == '__main__':
    run(main)
