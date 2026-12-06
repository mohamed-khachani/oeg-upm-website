#!/usr/bin/env python3
"""Create a opportunity from a JSON file: python3 scripts/new_opportunity.py /path/to/data.json"""
import argparse
from content_utils import create, run


def main():
    parser = argparse.ArgumentParser(description='Create a opportunity from a JSON file.')
    parser.add_argument('json_file', help='Path to the JSON file containing the opportunity data')
    args = parser.parse_args()
    create('opportunity', args.json_file)


if __name__ == '__main__':
    run(main)
