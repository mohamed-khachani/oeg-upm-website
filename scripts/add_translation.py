#!/usr/bin/env python3
"""Add or update one interface translation in both languages."""
import argparse
from content_utils import CONTENT, load, run, save


def main():
    parser = argparse.ArgumentParser(description='Set a UI translation in English and Spanish.')
    parser.add_argument('key')
    parser.add_argument('english')
    parser.add_argument('spanish')
    args = parser.parse_args()
    if not all((args.key.strip(), args.english.strip(), args.spanish.strip())):
        raise ValueError('Key and both translations must be nonempty')
    for lang, text in [('en', args.english), ('es', args.spanish)]:
        path = CONTENT / 'translations' / (lang + '.json')
        data = load(path)
        data[args.key] = text
        save(path, data, overwrite=True)


if __name__ == '__main__':
    run(main)
