#!/usr/bin/env python3
"""Close and archive an opportunity."""
import argparse
from content_utils import CONTENT, load, locate, run, save


def main():
    """Lee los argumentos necesarios para archivar una oportunidad."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Close and archive an opportunity.')
    parser.add_argument('id')
    args = parser.parse_args()
    # Escribe primero el destino para no borrar el original si ya existe.
    source = locate('opportunity', args.id)
    item = load(source)
    item['status'] = 'closed'
    save(CONTENT / 'opportunities/archive' / source.name, item)
    source.unlink()


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
