import { load } from 'cheerio';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const root =
  '/Users/mohamedkhachaniupm/mohamed/webs/download-tool/downloads/upm.es/oeg.fi';
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory()
      ? walk(path.join(dir, f.name))
      : f.name === 'index.html'
        ? [path.join(dir, f.name)]
        : [],
  );
}
const inventory = walk(path.join(root, 'index.php')).map((file) => {
  const $ = load(readFileSync(file, 'utf8'));
  return {
    path: path.relative(root, file),
    title: $('.custPostHeader').first().text().trim() || $('title').text(),
    section: path.relative(root, file).split('/')[2],
  };
});
writeFileSync(
  'docs/migration-inventory.json',
  JSON.stringify(
    { snapshot: '2026-12-03', total: inventory.length, pages: inventory },
    null,
    2,
  ) + '\n',
);
const dirs = [
  'research',
  'people/active',
  'projects',
  'resources',
  'publications',
];
const entities = dirs.flatMap((dir) =>
  readdirSync('content/' + dir).map((f) => ({
    group: dir === 'people/active' ? 'people' : dir,
    e: JSON.parse(readFileSync(`content/${dir}/${f}`)),
  })),
);
const redirects = [];
for (const { group, e } of entities) {
  const old = new URL(e.source).pathname;
  if (
    !old.includes('/index.php/') ||
    ['publications', 'resources'].includes(group)
  )
    continue;
  for (const lang of ['en', 'es'])
    redirects.push(
      `${old.replace('/en/', '/' + lang + '/')} /${lang}/${group}/${e.slug}/ 301`,
    );
}
redirects.push('/es/* /es/404/index.html 404', '/en/* /en/404/index.html 404');
writeFileSync('public/_redirects', redirects.join('\n') + '\n');
console.log(`Inventoried ${inventory.length} source pages`);
