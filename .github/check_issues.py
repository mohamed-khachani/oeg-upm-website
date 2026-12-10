#!/usr/bin/env python3
"""Read the GitHub status of issues in feedback-issues.json without changing them.

Usage: python3 .github/check_issues.py [--json]
Requires an installed, authenticated GitHub CLI (gh auth login).
GitHub completion and dated local review notes are reported separately: this
command does not verify acceptance criteria or automatically close issues.
"""
import argparse
from collections import Counter
import json
from pathlib import Path
import subprocess
import sys

from setup_repository import REPO


def fetch_issues():
    """Fetch every issue page, including closed issues, using read-only GET requests."""
    result = subprocess.run(
        ['gh', 'api', '--method', 'GET', f'repos/{REPO}/issues',
         '-f', 'state=all', '-f', 'per_page=100', '--paginate', '--slurp'],
        check=True, text=True, capture_output=True,
    )
    # GitHub's issues endpoint also returns pull requests; exclude those records.
    return [issue for page in json.loads(result.stdout) for issue in page
            if 'pull_request' not in issue]


def resolution(issue):
    """Distinguish completed issues from open issues and other closure reasons."""
    if issue['state'] == 'open':
        return 'OPEN'
    if issue.get('state_reason') == 'completed':
        return 'RESOLVED'
    if issue.get('state_reason') == 'not_planned':
        return 'CLOSED_NOT_PLANNED'
    # Older issues may have no closure reason; do not assume completion.
    return 'CLOSED_REVIEW'


def build_report(tracked, issues):
    """Match tracked issues by stable number, falling back to an exact title match."""
    by_number = {issue['number']: issue for issue in issues}
    rows = []
    for item in tracked:
        if item.get('number') is not None:
            matches = [by_number[item['number']]] if item['number'] in by_number else []
        else:
            matches = [issue for issue in issues
                       if issue['title'].casefold() == item['title'].casefold()]
        # Report ambiguity instead of silently choosing a potentially unrelated issue.
        issue = matches[0] if len(matches) == 1 else None
        rows.append({
            'number': issue['number'] if issue else item.get('number'),
            'title': issue['title'] if issue else item['title'],
            'status': resolution(issue) if issue else ('AMBIGUOUS' if matches else 'NOT_FOUND'),
            'state_reason': issue.get('state_reason') if issue else None,
            'url': issue['html_url'] if issue else None,
            'local_review': item.get('local_review'),
        })
    return {'repository': REPO, 'summary': dict(Counter(row['status'] for row in rows)),
            'issues': rows}


def print_report(report):
    """Print live GitHub states and clearly labelled historical local review notes."""
    print(f"Tracked issues: {report['repository']}")
    print(' | '.join(f'{status}: {count}' for status, count in report['summary'].items()))
    print('RESOLVED = closed as completed on GitHub. Local notes are not a live implementation audit.\n')
    for issue in report['issues']:
        number = f"#{issue['number']}" if issue['number'] is not None else '(no number)'
        print(f"[{issue['status']}] {number} {issue['title']}")
        if issue['url']:
            print(f"  {issue['url']}")
        if issue['local_review']:
            review = issue['local_review']
            print(f"  Local review ({review['date']}): {review['note']}")


def main(argv=None):
    """Run the read-only report; return one on a CLI, network or input failure."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true', help='Print machine-readable JSON.')
    args = parser.parse_args(argv)
    try:
        # The manifest defines the tracked scope; unrelated repository issues are omitted.
        tracked = json.loads(Path(__file__).with_name('feedback-issues.json').read_text(encoding='utf-8'))
        report = build_report(tracked, fetch_issues())
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        detail = error.stderr.strip() if isinstance(error, subprocess.CalledProcessError) else str(error)
        print(f'Could not check issues: {detail}', file=sys.stderr)
        print('Check that gh is installed, gh auth login succeeds, and GitHub is reachable.', file=sys.stderr)
        return 1
    if args.json:
        print(json.dumps(report, indent=2, ensure_ascii=False))
    else:
        print_report(report)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
