#!/usr/bin/env python3
"""Create a project from a JSON file: python3 scripts/new_project.py /path/to/data.json"""
import argparse
from content_utils import create, run


def main():
    parser = argparse.ArgumentParser(description='Create a project from a JSON file.')
    parser.add_argument('json_file', help='Path to the JSON file containing the project data')
    args = parser.parse_args()
    create('project', args.json_file)


if __name__ == '__main__':
    run(main)
