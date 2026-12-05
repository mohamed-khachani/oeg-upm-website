import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { load } from 'cheerio';
import { rank, searchRecords } from '../src/lib/search';
import { data, isPublic } from '../src/lib/content';
import {
  getPublicationsByPerson,
  getProjectsByResearchArea,
} from '../src/lib/relations';
test('exact names rank above incidental mentions and accents are normalised', () => {
  const records = searchRecords('en');
  const results = rank(records, 'Oscar Corcho');
  assert.equal(results[0]?.url, '/en/people/ocorcho/');
  assert.ok(results.some((r) => r.group === 'publications'));
  assert.equal(rank(records, 'Raul Garcia')[0]?.url, '/en/people/rgarcia/');
  assert.equal(rank(records, 'zzzz-no-match').length, 0);
});
test('search language and content-type boundaries are preserved', () => {
  assert.ok(
    rank(searchRecords('es'), 'ontologia').every((r) =>
      r.url.startsWith('/es/'),
    ),
  );
  assert.ok(
    rank(searchRecords('en'), 'ontology', 'publications').every(
      (r) => r.group === 'publications',
    ),
  );
});
test('drafts, future news and expired opportunities are excluded at build time', () => {
  const e = data.blog[0]!;
  const now = new Date('2026-12-05T12:00:00Z');
  assert.equal(isPublic({ ...e, status: 'draft' }, 'blog', now), false);
  assert.equal(
    isPublic(
      { ...e, status: 'published', publishedAt: '2027-01-01' },
      'blog',
      now,
    ),
    false,
  );
  assert.equal(
    isPublic(
      {
        ...e,
        status: 'open',
        publishedAt: '2026-01-01',
        applicationDeadline: '2026-12-04',
      },
      'join-us',
      now,
    ),
    false,
  );
  assert.equal(
    isPublic(
      {
        ...e,
        status: 'open',
        publishedAt: '2026-01-01',
        applicationDeadline: '2026-12-05',
      },
      'join-us',
      now,
    ),
    true,
  );
});
test('scientific relationships resolve from source references', () => {
  assert.ok(getPublicationsByPerson('ocorcho').some((e) => e.id === 'ssn'));
  assert.ok(
    getProjectsByResearchArea('ontology-engineering').some(
      (e) => e.id === 'neon',
    ),
  );
});
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const f = path.join(dir, name);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });
}
test('every generated local link and image points to a real output', () => {
  assert.ok(existsSync('dist/en/index.html'), 'Build first');
  const errors: string[] = [];
  for (const f of walk('dist').filter((f) => f.endsWith('.html'))) {
    const $ = load(readFileSync(f, 'utf8'));
    $('[href],img[src],script[src]').each((_, el) => {
      const ref = $(el).attr('href') || $(el).attr('src');
      if (!ref || !ref.startsWith('/') || ref.startsWith('//')) return;
      const pathname = decodeURIComponent(ref.split(/[?#]/)[0]!);
      const file = path.join('dist', pathname);
      if (!existsSync(file) && !existsSync(path.join(file, 'index.html')))
        errors.push(`${f}: ${ref}`);
    });
    if (!f.endsWith('dist/index.html') && !f.endsWith('dist/404.html')) {
      assert.equal($('h1').length, 1, `${f}: one h1`);
      assert.ok($('html').attr('lang'));
      assert.ok($('meta[name=description]').attr('content'));
    }
  }
  assert.deepEqual(errors, []);
});
test('private archive directories and prompts are absent from static output', () => {
  const files = walk('dist');
  assert.ok(
    files.every(
      (f) =>
        !f.includes('/archive/') &&
        !f.endsWith('.mdx') &&
        !f.includes('.prompt.') &&
        !f.includes('/schemas/'),
    ),
  );
});
test('directory preserves leadership hierarchy and authentic portraits', () => {
  const $ = load(readFileSync('dist/es/people/index.html', 'utf8'));
  const sections = $('[data-directory-section]')
    .toArray()
    .map((e) => $(e).attr('id'));
  assert.equal(sections[0], 'leadership');
  assert.equal(sections[1], 'faculty');
  assert.equal($('#leadership [data-entry]').length, 2);
  assert.ok($('#faculty [data-entry]').length > 10);
  assert.ok($('.portrait img').length > 20);
});
test('blog covers share the same named Astro transition in list and article', () => {
  const index = readFileSync('dist/es/blog/index.html', 'utf8'),
    detail = readFileSync(
      'dist/es/blog/knowledge-graphs-in-practice/index.html',
      'utf8',
    );
  const name = 'view-transition-name: blog-cover-knowledge-graphs-in-practice';
  assert.ok(index.includes(name));
  assert.ok(detail.includes(name));
  const $ = load(detail);
  assert.ok($('meta[name=astro-view-transitions-enabled]').length);
  assert.equal(
    $('.detail-cover img').attr('src'),
    '/editorial/data-infrastructure.webp',
  );
});
test('research relationships include portraits and project logos', () => {
  const $ = load(
    readFileSync('dist/es/research/ontology-engineering/index.html', 'utf8'),
  );
  assert.ok($('.related-people img').length > 0);
  assert.ok($('.related-projects img').length > 0);
  assert.ok($('.research-body p').length >= 3);
});
