#!/usr/bin/env python3
"""Create a publication from a JSON file: python3 scripts/new_publication.py /path/to/data.json"""
import argparse
from content_utils import create, run


def main():
    parser = argparse.ArgumentParser(description='Create a publication from a JSON file.')
    parser.add_argument('json_file', help='Path to the JSON file containing the publication data')
    args = parser.parse_args()
    create('publication', args.json_file)


if __name__ == '__main__':
    run(main)
