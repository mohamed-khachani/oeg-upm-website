#!/usr/bin/env python3
"""Create a organization from a JSON file: python3 scripts/new_organization.py /path/to/data.json"""
import argparse
from content_utils import create, run


def main():
    parser = argparse.ArgumentParser(description='Create a organization from a JSON file.')
    parser.add_argument('json_file', help='Path to the JSON file containing the organization data')
    args = parser.parse_args()
    create('organization', args.json_file)


if __name__ == '__main__':
    run(main)
