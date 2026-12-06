> Archived previous implementation. These instructions describe the old CLI and its original paths. Use docs/python-content-scripts.md for the current scripts.

# Python data tools

Use `python3 scripts/data.py` to maintain the website's data without editing Astro components. Two shortcuts are also available: `scripts/new_blog.py` and `scripts/new_person.py`.

## Setup

- Python **3.10+**, using only the standard library. No `pip install` is needed.
- The website's supported Node version and `npm ci` are required for validation and writes. The Python CLI calls the **existing AJV/TypeScript validator**, rather than maintaining a second implementation of JSON Schema.
- Run from the repository, or invoke the script by absolute path from another directory. To manage another checkout, put `--root /path/to/website` **before** the command.

```sh
python3 scripts/data.py --help
python3 scripts/data.py types
python3 scripts/data.py stats
python3 scripts/data.py check
# Equivalent npm shortcut:
npm run data -- check
```

There is no deployment, automatic Git commit, external account connection or database. A data change takes effect on the generated website after its next build.

## Everything the tools cover

| Type           | Files managed                                                                      |
| -------------- | ---------------------------------------------------------------------------------- |
| `blog`         | Metadata and both language versions under `content/blog/<slug>/`                   |
| `person`       | Active and archived profiles                                                       |
| `research`     | Research areas                                                                     |
| `project`      | Projects and their statuses                                                        |
| `publication`  | Bibliography, authors, summaries, links and BibTeX                                 |
| `resource`     | Software, ontologies, datasets, APIs and websites                                  |
| `opportunity`  | Active and archived opportunities                                                  |
| `organization` | Institutional records and affiliations                                             |
| `award`        | Award records                                                                      |
| `page`         | Page metadata, homepage selections, group content and other page data              |
| `config`       | Site identity, navigation, contact, directory sections, search and editorial media |
| Translations   | Both UI dictionaries, changed together with `translate`                            |
| Assets         | Local images, ZIP export/import of public data assets, example files               |
| Catalogue      | Staged updates through the existing official software catalogue importer           |

All schema-supported optional fields are available through `--data` or `--set`; the tool does not restrict you to its convenience flags. Metadata for a new page, organization or award does **not** invent a new Astro route: public rendering still follows the site's explicit route structure.

## Create a blog post

```sh
python3 scripts/new_blog.py my-research-post \
  --title-en "My research post" \
  --title-es "Mi artículo de investigación" \
  --description-en "A concise description of the article." \
  --description-es "Una descripción breve del artículo." \
  --source "https://your-verified-source.example/article" \
  --dry-run
```

Use your real source URL. Remove `--dry-run` to create the files. New posts start as **drafts**. If no body files are supplied, the CLI creates an explicit TODO in both MDX files; these cannot be published until completed.

You can supply finished language versions during creation or editing:

```sh
python3 scripts/data.py edit blog my-research-post \
  --body-en /path/to/en.mdx --body-es /path/to/es.mdx

python3 scripts/data.py link blog my-research-post researchAreaIds semantic-web
python3 scripts/data.py link blog my-research-post authorIds dgarijo
python3 scripts/data.py publish blog my-research-post --date 2026-12-06 --dry-run
python3 scripts/data.py publish blog my-research-post --date 2026-12-06
python3 scripts/data.py unpublish blog my-research-post
```

Only link actual authors and real relationships. Publishing requires an explicit date and two completed, nonempty bodies. A future date schedules the article according to the existing build-time publication rules; a rebuild is still needed on that date. `unpublish` returns a post to draft without removing its files.

For reusable diagrams, images, GitHub code and maps in MDX, see [article-components.md](article-components.md). This CLI checks metadata and body presence; `check --build` also asks Astro to compile MDX and check its imports.

## Create people and every other record type

Generate an empty schema-driven template in a temporary location:

```sh
python3 scripts/data.py template person new-researcher > /tmp/new-person.json
# Fill the bilingual text, verified source, roles and affiliation in your editor.
python3 scripts/new_person.py new-researcher --data /tmp/new-person.json --dry-run
python3 scripts/new_person.py new-researcher --data /tmp/new-person.json
```

Templates contain **only required fields**, with empty/null values where editorial information is needed. They are intentionally incomplete, do not copy someone else's identity, and are not written into live content. The validator rejects them until the required information is supplied. Optional fields are listed by the authoritative schemas:

```sh
python3 scripts/data.py schema person
python3 scripts/data.py schema publication
python3 scripts/data.py schema config --name media
```

The same workflow works for all record types:

```sh
python3 scripts/data.py template publication new-paper > /tmp/new-paper.json
python3 scripts/data.py new publication new-paper --data /tmp/new-paper.json --dry-run

python3 scripts/data.py template project new-project > /tmp/new-project.json
python3 scripts/data.py new project new-project --data /tmp/new-project.json --dry-run
```

Use `research`, `resource`, `opportunity`, `organization`, `award` or `page` in the same commands. Preserve publication authors in their original order, use `personId: null` for external authors, and supply actual year, venue, type and BibTeX. For people, `roles` contains bilingual objects and `affiliationId` refers to an organization such as `upm`. New opportunities default to closed until you explicitly set their real status and dates. No factual year or enum value is guessed by the template.

## Inspect and edit any field

```sh
python3 scripts/data.py list person
python3 scripts/data.py list person --archived
python3 scripts/data.py show person dgarijo
python3 scripts/data.py references person dgarijo
python3 scripts/data.py audit
```

`audit` reports unfinished TODO bodies and potentially unused assets. Its asset list is advisory because dynamic references can exist; it never deletes anything.

`--set` uses **JSON Pointer** paths and a JSON value, and can be repeated. Quote the complete assignment in the shell; strings need JSON double quotes inside that assignment.

```sh
python3 scripts/data.py edit person dgarijo \
  --set '/biography/en=["A verified English biography."]' \
  --set '/biography/es=["Una biografía verificada en español."]' --dry-run

python3 scripts/data.py edit resource morph-kgc \
  --set '/documentationUrl="https://morph-kgc.readthedocs.io/"' --dry-run

python3 scripts/data.py edit page home \
  --set '/featured/projects=["neon","wf4ever","monnet"]' --dry-run
```

Arrays can be replaced as a whole; `/array/-=JSON_VALUE` appends an item. Use `~1` for a literal slash in a field name and `~0` for a tilde. IDs and slugs cannot be changed through `edit`, preserving existing URLs and relationships.

For a large change, `edit --data patch.json` applies a JSON merge patch: object fields merge recursively, arrays replace, and `null` removes a field. To assign a literal null instead, use `--set '/photo=null'`. On **creation**, `--data` is a record whose null fields are retained.

## Relationships and lifecycle

```sh
python3 scripts/data.py link project neon personIds dgarijo --dry-run
python3 scripts/data.py unlink project neon personIds dgarijo --dry-run

python3 scripts/data.py archive person dgarijo --date 2026-12-06 --dry-run
python3 scripts/data.py restore person dgarijo --dry-run
python3 scripts/data.py archive opportunity an-existing-opportunity --dry-run
```

Examples using existing researchers are demonstrations: do not run them without the corresponding real editorial change. Archiving people requires their actual departure date. Archived names remain valid historical attributions; the public profile follows the site's existing archive rules. Opportunities close on archive and reopen on restore, while the website continues to exclude expired deadlines.

For other types, edit their schema-supported status: for example a project's `completed` status or a resource's `archived` status. `link`/`unlink` manage ID-array relationships; publication authors and scalar affiliations are edited as structured metadata.

Removal is explicit and refuses known structured references:

```sh
python3 scripts/data.py remove blog an-unreferenced-draft --confirm an-unreferenced-draft --dry-run
```

Blog removal includes its MDX and article-local files and removes its cover mapping. Shared public assets are retained. Core pages and configuration cannot be removed through this command. Free-text/MDX links are not automatically rewritten; run the site checks after any removal and review editorial links.

## Configuration, translations and images

```sh
python3 scripts/data.py show config site
python3 scripts/data.py edit config site --set '/name="Ontology Engineering Group"' --dry-run
python3 scripts/data.py translate a-new-label --en "A label" --es "Una etiqueta" --dry-run

python3 scripts/data.py asset-add /path/to/portrait.jpg \
  --name researcher-portrait.jpg --type person --id new-researcher --dry-run
python3 scripts/data.py asset-add /path/to/cover.webp --folder editorial --dry-run
```

Images are copied locally, never downloaded from an arbitrary URL. Existing names are not overwritten. Raster file signatures are checked and active SVG content is rejected. `--folder` supports `media` (default), `editorial` and `branding`; the editorial media schema requires WebP. Attaching an image updates the record's `photo` in the same operation.

For editorial covers or area images, also edit `config media` with the image's `src`, bilingual `alt`, credit, source, licence and position. For example, assign a complete image object with `--set '/blog/my-research-post=JSON_OBJECT'` or a merge-patch file. A photo assignment alone does not provide a full editorial rights record.

Navigation is an array: use `edit config navigation --data /path/to/navigation.json` to replace it. Directory sections, search weights, contact configuration and the full media configuration are editable through the same schema-checked interface. Enabling contact requires a real HTTPS endpoint.

## Export, import, backups and recovery

```sh
python3 scripts/data.py export /tmp/oeg-data.zip
python3 scripts/data.py export /tmp/oeg-data-with-assets.zip --assets
python3 scripts/data.py import /tmp/oeg-data-with-assets.zip --dry-run
python3 scripts/data.py import /tmp/oeg-data-with-assets.zip --replace --dry-run
```

ZIP exports contain **all content**, including archived profiles, unpublished drafts, article-local files and configuration. `--assets` also includes the public data assets. These are local editorial bundles, not hosting packages. Imports merge all files in one validated operation; they do not delete files absent from a bundle. Different existing files require `--replace`; identical files are unchanged. Paths escaping the data folders, duplicate ZIP paths, symlinks, active SVG and oversized archives are rejected. Only import editorial content you trust: MDX remains source code when Astro compiles it.

Add `--diff` to any mutation to print a unified diff of text changes (for example `--dry-run --diff`). Binary assets are identified separately.

Every successful change stores the previous bytes and before/after checksums in an ignored `.content-backups/<backup-id>/` directory. The operation prints that ID.

```sh
python3 scripts/data.py backups
python3 scripts/data.py undo 20261206T120000Z-0123abcd --dry-run
python3 scripts/data.py undo 20261206T120000Z-0123abcd
```

Use a real backup ID from your output. Undo refuses to overwrite a file changed since that operation and validates the proposed restored state. Undo itself creates another backup. Keep backups private and retain them until you have reviewed and committed the content; they are not committed automatically.

## Refresh the official software catalogue

After obtaining an official `software_catalog` checkout or extracted ZIP:

```sh
python3 scripts/data.py catalog-sync /path/to/software_catalog-main \
  --commit EXACT_40_CHARACTER_COMMIT_SHA --date 2026-12-06 --dry-run
```

Supply the real source SHA and snapshot date. This wraps the existing importer in the same staging/validation/backup flow. It may download genuine catalogue logos into the temporary tree, including during a dry run. Existing source classification, deduplication and editorial descriptions follow [software-catalog.md](software-catalog.md). The script does not silently fetch or invent a source revision.

## Validation and tests

```sh
python3 scripts/data.py check
python3 scripts/data.py check --build
npm test
npm run test:data
```

Writes first copy the data into an isolated temporary tree, run canonical schema/reference checks, check affiliations, configured images and publication readiness, then compare the working data against the original snapshot. A lock prevents simultaneous CLI writes. Each changed file uses atomic replacement; ordinary write failures roll back applied changes. Multi-file operations are **not a filesystem-wide atomic transaction across power loss**; recoverable backups are written before changes begin. If a process crashes and leaves `.content-tools.lock`, inspect that no operation is still running before removing the stale lock.

The Python tests work on temporary copies of the real data. They exercise all record families, draft/publish, archive/restore, schema rejection, identity stability, relationships, configuration, translations, images, ZIP traversal and round trips, undo, write-failure rollback and concurrent-edit detection. They do not create test profiles or posts in the real site.
