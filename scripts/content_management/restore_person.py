#!/usr/bin/env python3
"""Restore an archived person."""
import argparse
from content_utils import CONTENT, identifier, load, run, save


def main():
    """Lee los argumentos necesarios para restaurar una persona archivada."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Restore an archived person.')
    parser.add_argument('id')
    args = parser.parse_args()
    # Escribe primero el destino para no borrar el original si ya existe.
    source = CONTENT / 'people/archive' / (identifier(args.id) + '.json')
    person = load(source)
    person['endDate'] = None
    save(CONTENT / 'people/active' / source.name, person)
    source.unlink()


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
