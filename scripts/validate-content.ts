import { files, read, directories, type Entity } from '../src/lib/content';
import { validateFile } from '../src/lib/validation';
import { existsSync } from 'node:fs';
const all = files('content').filter((f) => !f.includes('/translations/'));
for (const file of all) validateFile(file);
const records = Object.entries(directories).flatMap(([g, dir]) =>
  files(dir).map((f) => ({ g, f, e: read<Entity>(f) })),
);
const archives = files('content/people/archive').map((f) => ({
  g: 'people',
  f,
  e: read<Entity>(f),
}));
const seen = new Set<string>();
const slugs = new Set<string>();
const entities = new Map([...records, ...archives].map((r) => [r.e.id, r]));
for (const { g, f, e } of records) {
  if (seen.has(e.id)) throw Error(`${f}: duplicate id ${e.id}`);
  seen.add(e.id);
  const key = g + '/' + e.slug;
  if (slugs.has(key)) throw Error(`${f}: duplicate slug`);
  slugs.add(key);
  for (const [field, group] of [
    ['researchAreaIds', 'research'],
    ['personIds', 'people'],
    ['projectIds', 'projects'],
    ['resourceIds', 'resources'],
    ['publicationIds', 'publications'],
    ['authorIds', 'people'],
    ['mentionedPersonIds', 'people'],
  ] as const) {
    for (const id of e[field] || []) {
      if (entities.get(id)?.g !== group)
        throw Error(`${f}: invalid ${field}: ${id}`);
    }
  }
  for (const contributor of e.contributors || []) {
    if (
      contributor.personId &&
      entities.get(contributor.personId)?.g !== 'people'
    )
      throw Error(`${f}: unknown contributor ${contributor.personId}`);
  }
  for (const a of e.authors || []) {
    if (a.personId && entities.get(a.personId)?.g !== 'people')
      throw Error(`${f}: unknown author ${a.personId}`);
  }
  if (e.photo && !existsSync('public' + e.photo))
    throw Error(`${f}: missing image ${e.photo}`);
  if (g === 'blog')
    for (const lang of ['en', 'es'])
      if (!existsSync(`content/blog/${e.slug}/${lang}.mdx`))
        throw Error(`${f}: missing ${lang}.mdx`);
  if (
    e.publishedAt &&
    e.applicationDeadline &&
    e.applicationDeadline < e.publishedAt
  )
    throw Error(`${f}: deadline before publication`);
}
for (const f of files('content/people/archive')) {
  if (!read<Entity>(f).endDate) throw Error(`${f}: archive requires endDate`);
}
console.log(
  `Validated ${all.length} files, ${records.length} entities and all references.`,
);

const contact = read<{ enabled: boolean; endpoint: string | null }>(
  'content/config/contact.json',
);
if (contact.enabled && !contact.endpoint)
  throw Error(
    'content/config/contact.json: enabled contact form requires endpoint',
  );
const en = read<Record<string, string>>('content/translations/en.json'),
  es = read<Record<string, string>>('content/translations/es.json');
for (const key of new Set([...Object.keys(en), ...Object.keys(es)]))
  if (!en[key] || !es[key]) throw Error(`translations: missing ${key}`);
