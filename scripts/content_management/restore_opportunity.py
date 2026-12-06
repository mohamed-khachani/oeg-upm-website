#!/usr/bin/env python3
"""Restore an archived opportunity as closed for review."""
import argparse
from content_utils import CONTENT, identifier, load, run, save


def main():
    """Lee los argumentos necesarios para restaurar una oportunidad archivada."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Restore an archived opportunity as closed for review.')
    parser.add_argument('id')
    args = parser.parse_args()
    # Escribe primero el destino para no borrar el original si ya existe.
    source = CONTENT / 'opportunities/archive' / (identifier(args.id) + '.json')
    item = load(source)
    item['status'] = 'closed'
    save(CONTENT / 'opportunities/active' / source.name, item)
    source.unlink()


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
