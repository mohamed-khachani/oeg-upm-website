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

test('theme reveal covers every viewport corner and remains centred on its button', async () => {
  const { revealGeometry } = await import('../src/lib/theme');
  const g = revealGeometry(
    { left: 1100, top: 50, width: 36, height: 40 },
    1280,
    720,
  );
  assert.equal(g.x, 1118);
  assert.equal(g.y, 70);
  for (const [x, y] of [
    [0, 0],
    [1280, 0],
    [0, 720],
    [1280, 720],
  ])
    assert.ok(Math.hypot(x - g.x, y - g.y) <= g.radius);
});
test('reading progress is clamped and increases over the article', async () => {
  const { readingProgress } = await import('../src/lib/reading');
  assert.equal(readingProgress(0, 500, 2000, 800, 100), 0);
  assert.equal(readingProgress(1700, 500, 2000, 800, 100), 1);
  assert.ok(
    readingProgress(1000, 500, 2000, 800, 100) >
      readingProgress(600, 500, 2000, 800, 100),
  );
  assert.equal(readingProgress(9000, 500, 2000, 800, 100), 1);
});
test('people and blog discovery start collapsed, with no placeholder extra filters', () => {
  for (const section of ['people', 'blog']) {
    const $ = load(readFileSync(`dist/es/${section}/index.html`, 'utf8'));
    assert.ok($('[data-search-panel]').is('[hidden]'));
    assert.ok($('[data-toggle-search]').length);
    assert.equal($('[data-toggle-filters]').length, 0);
    assert.equal($('[data-sort]').length, 1);
  }
});
test('people and resource images keep a shared transition name to their detail page', () => {
  for (const [group, id, name] of [
    ['people', 'dgarijo', 'person-photo-dgarijo'],
    ['resources', '3xtudio', 'resource-image-3xtudio'],
  ]) {
    const index = readFileSync(`dist/es/${group}/index.html`, 'utf8');
    const detail = readFileSync(`dist/es/${group}/${id}/index.html`, 'utf8');
    assert.ok(index.includes('view-transition-name: ' + name));
    assert.ok(detail.includes('view-transition-name: ' + name));
  }
});
test('articles have one body, a tracked contents list and dates without fabricated posting days', () => {
  const $ = load(
    readFileSync(
      'dist/es/blog/knowledge-graphs-in-practice/index.html',
      'utf8',
    ),
  );
  assert.equal($('[data-reading-article]').length, 1);
  assert.equal($('.article-prose').length, 1);
  assert.equal($('[data-reading-progress]').length, 1);
  assert.ok($('[data-article-toc] a').length >= 4);
  const ids = $('[data-reading-article] [id]')
    .toArray()
    .map((e) => $(e).attr('id'));
  assert.equal(new Set(ids).size, ids.length);
  const list = load(readFileSync('dist/es/blog/index.html', 'utf8'));
  assert.equal(list('.card-publication-date').length, data.blog.length);
  assert.equal(
    data.blog.find(
      (e) =>
        e.id ===
        '398-asun-vice-rector-research-innovation-doctoral-studies-upm',
    )?.publishedAt,
    '2016-05-04',
  );
  assert.equal(
    data.blog.find((e) => e.id === '403-discurso-asun')?.publishedAt,
    null,
  );
});
test('official software catalogue is complete, deduplicated and locally illustrated', () => {
  const imported = data.resources.filter((r) => r.catalogCommit);
  assert.equal(imported.length, 327);
  assert.equal(data.resources.length, 331);
  assert.equal(
    new Set(imported.map((r) => r.repositoryUrl?.toLowerCase())).size,
    327,
  );
  assert.ok(imported.filter((r) => r.photo).length >= 12);
  for (const r of imported)
    if (r.photo) assert.ok(existsSync('public' + r.photo));
});
test('each paper provides a substantial bilingual academic summary', () => {
  for (const p of data.publications)
    for (const lang of ['en', 'es'] as const)
      assert.ok(
        (p.abstract?.[lang] || '').trim().split(/\s+/).length >= 140,
        p.id + ' ' + lang,
      );
});

test('refactored detail routes retain biographies, paper summaries and citations', () => {
  for (const lang of ['en', 'es'] as const) {
    for (const person of data.people) {
      const $ = load(
        readFileSync(`dist/${lang}/people/${person.slug}/index.html`, 'utf8'),
      );
      assert.equal($('.profile-biography').length, 1);
      assert.ok(
        $('.profile-biography')
          .text()
          .includes(person.biography?.[lang]?.[0] || person.description[lang]),
      );
      assert.equal($('[data-reading-article]').length, 0);
    }
    for (const paper of data.publications) {
      const $ = load(
        readFileSync(
          `dist/${lang}/publications/${paper.slug}/index.html`,
          'utf8',
        ),
      );
      assert.ok(
        $('.paper-abstract p')
          .toArray()
          .map((p) => $(p).text())
          .join(' ')
          .replace(/\s+/g, ' ')
          .includes(paper.abstract![lang].replace(/\s+/g, ' ')),
      );
      assert.equal(
        $('.publication-actions a[download]').attr('href'),
        `/citations/${paper.slug}.bib`,
      );
      assert.ok($('.paper-authors').text().includes(paper.authors![0]!.name));
    }
  }
});

test('project research relationships display the matching area images and shared transitions', () => {
  const media = JSON.parse(readFileSync('content/config/media.json', 'utf8'));
  for (const project of data.projects) {
    const $ = load(
      readFileSync(`dist/es/projects/${project.slug}/index.html`, 'utf8'),
    );
    for (const id of project.researchAreaIds) {
      const area = data.research.find((r) => r.id === id)!;
      const image = $(
        `.related-research a[href="/es/research/${area.slug}/"] img`,
      );
      assert.equal(image.attr('src'), media.research[id].src);
      assert.ok(image.attr('data-astro-transition-scope'));
    }
  }
});

test('multimedia notebook renders accessible diagrams, a pinned GitHub source and a lazy map in both languages', () => {
  const source = readFileSync(
    'content/blog/connected-data-notebook/morph-dataframe.py',
    'utf8',
  );
  for (const lang of ['en', 'es']) {
    const $ = load(
      readFileSync(
        `dist/${lang}/blog/connected-data-notebook/index.html`,
        'utf8',
      ),
    );
    assert.equal($('.article-diagram svg[role="img"]').length, 2);
    assert.equal($('.article-image img[alt]').length, 2);
    assert.equal($('.article-prose table tbody tr').length, 4);
    assert.equal($('[data-github-embed] pre').text().trim(), source.trim());
    assert.ok(
      $('[data-github-embed] a')
        .first()
        .attr('href')
        ?.includes('85933595633297adb91c93761699b0f455291f4f'),
    );
    assert.equal(
      $('[data-github-embed] button[data-copy]').attr('data-copy'),
      source,
    );
    const map = $('[data-map-embed] iframe');
    assert.equal(new URL(map.attr('src')!).hostname, 'maps.google.com');
    assert.equal(map.attr('loading'), 'lazy');
    assert.ok(map.attr('title'));
    assert.ok($('[data-article-toc] a').length >= 8);
    assert.equal(
      $('.article-prose a[href="/examples/observations.csv"]').length,
      1,
    );
    assert.equal($('.related-resources a[href$="/morph-kgc/"]').length, 1);
  }
});

test('portal-selected blog covers override the previous cover while unchanged assets keep their credits', async () => {
  const { blogImage } = await import('../src/lib/editorial');
  const configured = JSON.parse(
    readFileSync('content/config/media.json', 'utf8'),
  ).blog['ontology-quality-by-design'];
  assert.equal(
    blogImage('ontology-quality-by-design', configured.src)?.credit,
    configured.credit,
  );
  assert.equal(
    blogImage('ontology-quality-by-design', '/uploads/editorial/new-cover.webp')
      ?.src,
    '/uploads/editorial/new-cover.webp',
  );
  assert.equal(
    blogImage('ontology-quality-by-design', '/uploads/editorial/new-cover.webp')
      ?.credit,
    '',
  );
});
