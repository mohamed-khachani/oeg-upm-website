#!/usr/bin/env python3
"""Restore an archived person."""
import argparse
from content_utils import CONTENT, identifier, load, run, save


def main():
    parser = argparse.ArgumentParser(description='Restore an archived person.')
    parser.add_argument('id')
    args = parser.parse_args()
    source = CONTENT / 'people/archive' / (identifier(args.id) + '.json')
    person = load(source)
    person['endDate'] = None
    save(CONTENT / 'people/active' / source.name, person)
    source.unlink()


if __name__ == '__main__':
    run(main)
