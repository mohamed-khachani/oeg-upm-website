#!/usr/bin/env python3
"""Archive an existing person using their departure date."""
import argparse
from datetime import date
from content_utils import CONTENT, load, locate, run, save


def main():
    parser = argparse.ArgumentParser(description='Archive a person using their actual departure date.')
    parser.add_argument('id')
    parser.add_argument('departure_date', help='YYYY-MM-DD')
    args = parser.parse_args()
    end_date = date.fromisoformat(args.departure_date).isoformat()
    source = locate('person', args.id)
    destination = CONTENT / 'people/archive' / source.name
    person = load(source)
    person['endDate'] = end_date
    save(destination, person)
    source.unlink()


if __name__ == '__main__':
    run(main)
