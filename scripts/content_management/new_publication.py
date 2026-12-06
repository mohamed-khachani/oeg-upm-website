#!/usr/bin/env python3
"""Create a publication from a JSON file: python3 scripts/content_management/new_publication.py /path/to/data.json"""
import argparse
from content_utils import create, run


def main():
    """Lee los argumentos necesarios para crear una publicación."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Create a publication from a JSON file.')
    parser.add_argument('json_file', help='Path to the JSON file containing the publication data')
    args = parser.parse_args()
    # La función compartida comprueba los datos y crea el archivo JSON.
    create('publication', args.json_file)


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
