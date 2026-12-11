#!/usr/bin/env python3
"""Run after installing/authenticating gh to apply the requested repository setup.

Usage: python3 .github/setup_repository.py
Read-only status report: python3 .github/setup_repository.py --check [--json]
This checks open AND closed issues before creating any issue with the same title.
It does not close issues or push/merge code. Review completed work before closure.
"""
import argparse
import json
from pathlib import Path
import subprocess
import tempfile

REPO = 'mohamed-khachani/oeg-upm-website'
PREVIEW = 'https://oeg.webs.mohamedkhachani.com'
OWNER = REPO.split('/')[0]
LABELS = {
    'bug': ('d73a4a', 'Something is not working'),
    'enhancement': ('a2eeef', 'New feature or improvement'),
    'design': ('d4c5f9', 'Visual design and user interface'),
    'content': ('0075ca', 'Website content and metadata'),
    'accessibility': ('fbca04', 'Website accessibility'),
    'translation': ('c5def5', 'Spanish and English translations'),
    'feedback': ('e4e669', 'Feedback from research group members'),
    'priority: high': ('b60205', 'High-priority task'),
    'needs approval': ('f9d0c4', 'Requires approval from the research group'),
}


def gh(*args, json_output=False, input_json=None):
    """Run a GitHub CLI command and optionally decode its JSON output."""
    result = subprocess.run(['gh', *args], check=True, text=True, capture_output=True, input=json.dumps(input_json) if input_json is not None else None)
    return json.loads(result.stdout) if json_output else result.stdout.strip()


def main():
    """Dispatch a read-only check, or apply the requested repository setup."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Report tracked issue resolution without changing GitHub.')
    parser.add_argument('--json', action='store_true', help='Output the --check report as JSON.')
    args = parser.parse_args()
    # Return before setup so checking cannot create issues or change repository settings.
    if args.check:
        from check_issues import main as check_issues
        return check_issues(['--json'] if args.json else [])
    if args.json:
        parser.error('--json requires --check')

    gh('auth', 'status')
    gh('repo', 'view', REPO)
    labels = gh('label', 'list', '--repo', REPO, '--limit', '1000', '--json', 'name', json_output=True)
    existing_labels = {item['name'] for item in labels}
    for name, (color, description) in LABELS.items():
        if name not in existing_labels:
            gh('label', 'create', name, '--repo', REPO, '--color', color, '--description', description)
    # Inspect all states so a completed issue is not created again.
    existing = gh('issue', 'list', '--repo', REPO, '--state', 'all', '--limit', '10000', '--json', 'number,title,url,state', json_output=True)
    by_title = {item['title'].casefold(): item for item in existing}
    by_number = {item['number']: item for item in existing}
    issue_urls = []
    for item in json.loads(Path(__file__).with_name('feedback-issues.json').read_text()):
        old = by_number.get(item.get('number')) or by_title.get(item['title'].casefold())
        if old:
            issue_urls.append(old['url'])
            print('Existing:', old['url'], old['state'])
            continue
        with tempfile.NamedTemporaryFile(mode='w', suffix='.md', encoding='utf-8') as body:
            body.write(item['body'])
            body.flush()
            args = ['issue', 'create', '--repo', REPO, '--title', item['title'], '--body-file', body.name]
            for label in item['labels']:
                args += ['--label', label]
            url = gh(*args)
        issue_urls.append(url)
        print('Created:', url)
    gh('repo', 'edit', REPO, '--description', 'Website of the Ontology Engineering Group (OEG) at Universidad Politécnica de Madrid.', '--homepage', PREVIEW,
       '--add-topic', 'astro,typescript,semantic-web,knowledge-graphs,ontology-engineering,research,open-science,upm,oeg')
    # Projects can require additional scopes even when repository issues work.
    try:
        projects = gh('project', 'list', '--owner', OWNER, '--limit', '100', '--format', 'json', json_output=True)['projects']
        project = next((p for p in projects if p['title'] == 'OEG Website Development'), None)
        created = project is None
        if created:
            project = gh('project', 'create', '--owner', OWNER, '--title', 'OEG Website Development', '--format', 'json', json_output=True)
        number = str(project['number'])
        if created:
            # Set the options before adding items, so existing status assignments are never lost.
            fields = gh('project', 'field-list', number, '--owner', OWNER, '--format', 'json', json_output=True)['fields']
            status = next(field for field in fields if field['name'] == 'Status')
            options = [{'name': name, 'color': color, 'description': ''} for name, color in [('Backlog', 'GRAY'), ('To do', 'BLUE'), ('In progress', 'YELLOW'), ('Review', 'PURPLE'), ('Done', 'GREEN')]]
            query = 'mutation($field: ID!, $options: [ProjectV2SingleSelectFieldOptionInput!]!) { updateProjectV2Field(input: {fieldId: $field, singleSelectOptions: $options}) { projectV2Field { ... on ProjectV2SingleSelectField { id name } } } }'
            gh('api', 'graphql', '--input', '-', input_json={'query': query, 'variables': {'field': status['id'], 'options': options}})
        for url in issue_urls:
            gh('project', 'item-add', number, '--owner', OWNER, '--url', url)
        print('Project:', project.get('url', number))
        print('Use Board layout grouped by Status. For an existing project, review its Status field options manually: Backlog, To do, In progress, Review, Done.')
    except subprocess.CalledProcessError as error:
        print(error.stderr)
        print('Enable Projects permissions: gh auth refresh -s read:project,project')
        print(f'Create the project: gh project create --owner {OWNER} --title "OEG Website Development"')
        print('Then set Status options to Backlog, To do, In progress, Review, Done and add the issue URLs printed above.')


if __name__ == '__main__':
    raise SystemExit(main())
