#!/usr/bin/env python3
"""Return a published blog post to draft."""
import argparse
from content_utils import load, locate, run, save


def main():
    parser = argparse.ArgumentParser(description='Return a blog post to draft.')
    parser.add_argument('id')
    args = parser.parse_args()
    path = locate('blog', args.id)
    data = load(path)
    data['status'] = 'draft'
    save(path, data, overwrite=True)


if __name__ == '__main__':
    run(main)
