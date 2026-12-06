#!/usr/bin/env python3
"""Replace a record from a JSON file, preserving its ID and slug."""
import argparse
from content_utils import TYPES, load, locate, run, save, validate_record


def main():
    """Lee los argumentos necesarios para actualizar un registro o configuración."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Update one existing record using a complete JSON file.')
    parser.add_argument('type', choices=[*TYPES, 'config'])
    parser.add_argument('id')
    parser.add_argument('json_file')
    args = parser.parse_args()
    # Lee los datos actuales y comprueba que la identidad siga siendo la misma.
    path = locate(args.type, args.id, archived=True)
    old = load(path)
    new = load(args.json_file)
    if args.type != 'config':
        validate_record(args.type, new)
        if new['id'] != old['id'] or new.get('slug') != old.get('slug'):
            raise ValueError('The ID and slug must remain unchanged')
        if args.type == 'blog' and new.get('status') != old.get('status'):
            raise ValueError('Use publish_blog.py or unpublish_blog.py to change blog status')
    save(path, new, overwrite=True)


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
