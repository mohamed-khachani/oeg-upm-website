#!/usr/bin/env python3
"""Publish a reviewed blog post on the specified date."""
import argparse
from datetime import date
from content_utils import load, locate, run, save


def main():
    """Lee los argumentos necesarios para publicar un artículo revisado."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Publish a reviewed blog post.')
    parser.add_argument('id')
    parser.add_argument('date', help='Publication date, YYYY-MM-DD')
    args = parser.parse_args()
    published = date.fromisoformat(args.date).isoformat()
    path = locate('blog', args.id)
    # Exige contenido en ambos idiomas antes de publicar.
    for lang in ('en', 'es'):
        body = (path.parent / (lang + '.mdx')).read_text(encoding='utf-8').strip()
        if not body:
            raise ValueError(f'{lang}.mdx is empty')
    data = load(path)
    data['status'] = 'published'
    data['publishedAt'] = published
    save(path, data, overwrite=True)


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
