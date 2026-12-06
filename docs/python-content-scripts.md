# Simple Python content scripts

Each script performs one task and uses Python's standard library. Run commands from the website root. Use `--help` on any script for its arguments.

## Create a blog post

1. Copy `scripts/content_management/examples/blog-post.json` to your own file and fill in its fields. Set a unique `id` and `slug`, bilingual title and description, a real source URL, and any real relationships. Set `photo` to `null` or an existing public image path.
2. Write the article in two `.md` or `.mdx` files, one English and one Spanish.
3. Run:

```sh
python3 scripts/content_management/new_blog.py /path/to/metadata.json /path/to/en.md /path/to/es.md
```

This creates a **draft** in `content/blog/<slug>/`. The Markdown files are copied as `en.mdx` and `es.mdx`. To update a body later:

```sh
python3 scripts/content_management/update_blog_body.py my-post en /path/to/updated.md
python3 scripts/content_management/update_blog_body.py my-post es /path/to/actualizado.md
```

After reviewing the post, publish it with the real date:

```sh
python3 scripts/content_management/publish_blog.py my-post 2026-12-06
python3 scripts/content_management/unpublish_blog.py my-post
```

Future dates require a rebuild on or after the publication date. The website supports the MDX components documented in [article-components.md](article-components.md).

## Create other content

Copy and complete the appropriate example JSON from `scripts/content_management/examples/`, then pass it to the matching script:

```sh
python3 scripts/content_management/new_person.py /path/to/person.json
python3 scripts/content_management/new_project.py /path/to/project.json
python3 scripts/content_management/new_research.py /path/to/research.json
python3 scripts/content_management/new_publication.py /path/to/publication.json
python3 scripts/content_management/new_resource.py /path/to/resource.json
python3 scripts/content_management/new_opportunity.py /path/to/opportunity.json
python3 scripts/content_management/new_organization.py /path/to/organization.json
python3 scripts/content_management/new_award.py /path/to/award.json
python3 scripts/content_management/new_page.py /path/to/page.json
```

The examples are blank forms, not real content. Fill in all required fields and use valid values from the corresponding `schemas/*.schema.json`. For example, a person's `roles` contains bilingual objects and `affiliationId` is an organization ID such as `upm`. Publication `authors` is an array of objects with `name` and `personId` (use `null` for an external author). New page metadata, organizations and awards do not automatically add new public Astro pages.

## Find, update and archive

```sh
python3 scripts/content_management/list_content.py person
python3 scripts/content_management/list_content.py blog
python3 scripts/content_management/update_content.py person dgarijo /path/to/updated-person.json
python3 scripts/content_management/update_content.py config site /path/to/site.json
python3 scripts/content_management/update_content.py page home /path/to/home.json
python3 scripts/content_management/archive_person.py dgarijo 2026-12-06
python3 scripts/content_management/restore_person.py dgarijo
python3 scripts/content_management/archive_opportunity.py opportunity-id
python3 scripts/content_management/restore_opportunity.py opportunity-id
```

Replace the example IDs and date with real editorial data. `update_content.py` expects the **complete replacement JSON**, not a partial patch. Copy the existing file first, edit it and pass the copy to the script. Existing IDs and slugs cannot be changed through this command. Restored opportunities remain closed for review; change their status when appropriate.

To update homepage featured items, give the script a JSON array of IDs:

```sh
python3 scripts/content_management/update_home_featured.py projects /path/to/project-ids.json
```

To delete an unreferenced record, explicitly repeat its ID:

```sh
python3 scripts/content_management/delete_content.py project old-project --confirm old-project
```

The script checks structured relationships before deleting. Blog deletion also removes its Markdown and any files in that article's folder. It does not remove shared images or edit free-text links; review those manually. Archiving is preferable for people whose historical attribution should remain.

## Images and translations

```sh
python3 scripts/content_management/add_image.py /path/to/portrait.jpg
python3 scripts/content_management/add_image.py /path/to/portrait.jpg --name new-portrait.jpg
python3 scripts/content_management/add_translation.py my-label "English text" "Texto en español"
```

`add_image.py` prints the `/media/...` path to put in the record's `photo` field. Editorial covers and research-area images are configured separately in `content/config/media.json`; edit a copy and use `update_content.py config media ...`.

## Check your work

The scripts check required fields, IDs, bilingual titles/descriptions and image paths, but they do **not** implement the complete schemas or check every relationship. After creating or editing content, run:

```sh
npm run validate
npm run build
npm test
```

These existing website commands use Node and check the full schemas, relationships and MDX compilation. Review the content and commit it when ready. The Python scripts do not publish the website or automatically make Git commits. The previous CLI is preserved under `scripts/archive/previous_data_cli/` for reference; it is not part of this workflow.
