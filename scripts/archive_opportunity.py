#!/usr/bin/env python3
"""Close and archive an opportunity."""
import argparse
from content_utils import CONTENT, load, locate, run, save


def main():
    parser = argparse.ArgumentParser(description='Close and archive an opportunity.')
    parser.add_argument('id')
    args = parser.parse_args()
    source = locate('opportunity', args.id)
    item = load(source)
    item['status'] = 'closed'
    save(CONTENT / 'opportunities/archive' / source.name, item)
    source.unlink()


if __name__ == '__main__':
    run(main)
