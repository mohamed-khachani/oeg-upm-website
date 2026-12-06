#!/usr/bin/env python3
"""Create a page from a JSON file: python3 scripts/content_management/new_page.py /path/to/data.json"""
import argparse
from content_utils import create, run


def main():
    """Lee los argumentos necesarios para crear los datos de una página."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Create a page from a JSON file.')
    parser.add_argument('json_file', help='Path to the JSON file containing the page data')
    args = parser.parse_args()
    # La función compartida comprueba los datos y crea el archivo JSON.
    create('page', args.json_file)


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
