#!/usr/bin/env python3
"""Replace one blog language version from a Markdown or MDX file."""
import argparse
from pathlib import Path
from content_utils import locate, run


def main():
    """Lee los argumentos necesarios para actualizar el contenido de un artículo."""
    # Define los argumentos que recibe este script desde la terminal.
    parser = argparse.ArgumentParser(description='Update the English or Spanish body of a blog post.')
    parser.add_argument('id')
    parser.add_argument('language', choices=['en', 'es'])
    parser.add_argument('file', help='Markdown or MDX file')
    args = parser.parse_args()
    # Lee y comprueba el Markdown antes de reemplazar la versión existente.
    source = Path(args.file)
    if source.suffix.lower() not in ('.md', '.mdx'):
        raise ValueError('Provide a .md or .mdx file')
    text = source.read_text(encoding='utf-8')
    if not text.strip():
        raise ValueError('The article body cannot be empty')
    destination = locate('blog', args.id).parent / (args.language + '.mdx')
    destination.write_text(text, encoding='utf-8')
    print(f'Updated {args.language}.mdx')


# Solo ejecuta la operación cuando este archivo se lanza directamente.
if __name__ == '__main__':
    run(main)
