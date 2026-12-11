#!/usr/bin/env python3
"""Return a published blog post to draft."""
import argparse
from content_utils import load, locate, run, save


def main():
    """Lee los argumentos necesarios para devolver un artículo a borrador."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Return a blog post to draft.')
    parser.add_argument('id')
    args = parser.parse_args()
    # La función compartida comprueba los datos y crea el archivo JSON.
    path = locate('blog', args.id)
    data = load(path)
    data['status'] = 'draft'
    save(path, data, overwrite=True)


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
