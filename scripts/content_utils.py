"""Small shared helpers for the individual content scripts (standard library only)."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / 'content'
TYPES = {
    'person': ('people/active', 'person'), 'research': ('research', 'research'),
    'project': ('projects', 'project'), 'publication': ('publications', 'publication'),
    'resource': ('resources', 'resource'), 'opportunity': ('opportunities/active', 'opportunity'),
    'organization': ('organizations', 'organization'), 'award': ('awards', 'award'),
    'page': ('pages', 'page'), 'blog': ('blog', 'blog-post'),
}


def load(path):
    return json.loads(Path(path).read_text(encoding='utf-8'))


def save(path, data, overwrite=False):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w' if overwrite else 'x', encoding='utf-8') as file:
        json.dump(data, file, ensure_ascii=False, indent=2)
        file.write('\n')
    print(f'Saved {path.relative_to(ROOT)}')


def identifier(value):
    if not isinstance(value, str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9-]*', value):
        raise ValueError('IDs and slugs must use letters, numbers and hyphens only')
    return value


def validate_record(kind, data):
    if not isinstance(data, dict):
        raise ValueError('The JSON file must contain an object')
    identifier(data.get('id'))
    if kind != 'page':
        identifier(data.get('slug'))
    schema = load(ROOT / 'schemas' / (TYPES[kind][1] + '.schema.json'))
    missing = [key for key in schema['required'] if key not in data]
    if missing:
        raise ValueError('Missing required fields: ' + ', '.join(missing))
    for key in ('title', 'description'):
        if not isinstance(data.get(key), dict) or not all(isinstance(data[key].get(lang), str) and data[key][lang].strip() for lang in ('en', 'es')):
            raise ValueError(f'{key} needs nonempty en and es values')
    if kind != 'page':
        if not re.match(r'^https?://[^\s]+$', data.get('source', '')):
            raise ValueError('source must be an HTTP(S) URL')
        for field in ('researchAreaIds', 'personIds', 'projectIds'):
            if not isinstance(data.get(field), list):
                raise ValueError(f'{field} must be a list')
    photo = data.get('photo')
    if photo:
        if not isinstance(photo, str) or not photo.startswith('/') or '..' in Path(photo).parts or not (ROOT / 'public' / photo.lstrip('/')).is_file():
            raise ValueError(f'Photo does not exist in public/: {photo}')


def create(kind, filename):
    data = load(filename)
    validate_record(kind, data)
    directory = CONTENT / TYPES[kind][0]
    # IDs are shared across all entity types; slugs are unique within each type.
    if kind != 'page':
        for other_kind, (subdir, _) in TYPES.items():
            if other_kind == 'page':
                continue
            folder = CONTENT / subdir
            paths = list(folder.glob('*/metadata.json' if other_kind == 'blog' else '*.json'))
            if other_kind in ('person', 'opportunity'):
                paths += list((folder.parent / 'archive').glob('*.json'))
            for path in paths:
                old = load(path)
                if old.get('id') == data['id']:
                    raise ValueError(f'ID already exists: {data["id"]}')
                if other_kind == kind and old.get('slug') == data['slug']:
                    raise ValueError(f'Slug already exists: {data["slug"]}')
    save(directory / (data['id'] + '.json'), data)


def locate(kind, item_id, archived=False):
    identifier(item_id)
    if kind == 'config':
        path = CONTENT / 'config' / (item_id + '.json')
    elif kind == 'blog':
        matches = [p for p in (CONTENT / 'blog').glob('*/metadata.json') if load(p).get('id') == item_id]
        if not matches:
            raise ValueError(f'Blog post not found: {item_id}')
        return matches[0]
    else:
        folder = CONTENT / TYPES[kind][0]
        path = folder / (item_id + '.json')
        if archived and not path.exists() and kind in ('person', 'opportunity'):
            path = folder.parent / 'archive' / path.name
    if not path.is_file():
        raise ValueError(f'File not found: {path}')
    return path


def run(action):
    try:
        action()
    except (ValueError, OSError, KeyError, json.JSONDecodeError) as error:
        raise SystemExit(f'Error: {error}') from None
