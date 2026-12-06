#!/usr/bin/env python3
"""Delete an unreferenced record or blog post after explicit confirmation."""
import argparse
import shutil
from content_utils import CONTENT, TYPES, load, locate, run


def main():
    """Lee los argumentos necesarios para eliminar un registro sin referencias."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Delete a record after checking structured references.')
    parser.add_argument('type', choices=[kind for kind in TYPES if kind != 'page'])
    parser.add_argument('id')
    parser.add_argument('--confirm', required=True, help='Repeat the ID to confirm deletion')
    args = parser.parse_args()
    if args.confirm != args.id:
        raise ValueError('Confirmation must match the ID')
    path = locate(args.type, args.id, archived=True)
    # Revisa las relaciones estructuradas antes de eliminar el registro.
    groups = {'person': ['personIds', 'authorIds', 'mentionedPersonIds'],
              'research': ['researchAreaIds'], 'project': ['projectIds'],
              'resource': ['resourceIds'], 'publication': ['publicationIds'],
              'organization': ['affiliationId']}
    references = []
    for other in CONTENT.rglob('*.json'):
        if other == path:
            continue
        data = load(other)
        if not isinstance(data, dict):
            continue
        for key in groups.get(args.type, []):
            value = data.get(key, [])
            if value == args.id or isinstance(value, list) and args.id in value:
                references.append(str(other.relative_to(CONTENT)) + ': ' + key)
        if args.type == 'person' and any(isinstance(a, dict) and a.get('personId') == args.id for a in data.get('authors', [])):
            references.append(str(other.relative_to(CONTENT)) + ': authors')
        if other.name == 'home.json' and any(args.id in ids for ids in data.get('featured', {}).values()):
            references.append(str(other.relative_to(CONTENT)) + ': featured')
    if references:
        raise ValueError('Record is referenced by:\n' + '\n'.join(references))
    # Los artículos tienen su propia carpeta; los demás registros son JSON.
    if args.type == 'blog':
        shutil.rmtree(path.parent)
    else:
        path.unlink()
    print(f'Deleted {args.type}: {args.id}')


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
