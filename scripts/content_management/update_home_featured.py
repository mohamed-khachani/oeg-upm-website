#!/usr/bin/env python3
"""Set homepage featured IDs from a JSON list."""
import argparse
from content_utils import CONTENT, load, run, save


def main():
    """Lee los argumentos necesarios para actualizar los elementos destacados de la portada."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Set featured IDs on the homepage from a JSON array.')
    parser.add_argument('section', choices=['research', 'projects', 'resources'])
    parser.add_argument('json_file', help='A JSON array of existing IDs')
    args = parser.parse_args()
    # Comprueba que todos los IDs existen antes de actualizar la portada.
    ids = load(args.json_file)
    if not isinstance(ids, list) or not all(isinstance(item, str) for item in ids) or len(ids) != len(set(ids)):
        raise ValueError('The file must contain a JSON array of unique IDs')
    known = {load(p)['id'] for p in (CONTENT / args.section).glob('*.json')}
    if set(ids) - known:
        raise ValueError('Unknown IDs: ' + ', '.join(sorted(set(ids) - known)))
    path = CONTENT / 'pages/home.json'
    data = load(path)
    data.setdefault('featured', {})[args.section] = ids
    save(path, data, overwrite=True)


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
