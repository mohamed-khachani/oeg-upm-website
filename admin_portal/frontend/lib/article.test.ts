import { describe, it, expect } from 'vitest';
import { serializeArticle, resolveMedia } from './article';
import { defaults, slugify } from '../api';
/** Check canonical content semantics rather than mirroring implementation details. */
describe('editorial records', () => {
  it('retains existing component source and fenced code verbatim', () => {
    const source =
      '<Callout title="Original">\nText with **formatting**.\n</Callout>';
    const code = '```python\n  print("keep indentation")\n```';
    const result = serializeArticle({
      imports: [],
      segments: [
        {
          id: 'one',
          type: 'component',
          name: 'Callout',
          source,
          props: { title: 'Original' },
        },
        { id: 'two', type: 'markdown', source: code },
      ],
    });
    expect(result).toContain(source);
    expect(result).toContain(code);
  });
  it('serializes external collaborator records without inventing internal links', () => {
    const value = defaults({
      type: 'object',
      properties: {
        contributors: { type: 'array', items: { type: 'object' } },
      },
      required: ['contributors'],
    });
    value.contributors.push({ name: 'External researcher' });
    expect(value.contributors[0]).toEqual({ name: 'External researcher' });
    expect(value.contributors[0]).not.toHaveProperty('personId');
  });
  it('keeps literal image styling on the same Astro component', () => {
    const text = serializeArticle({
      imports: [],
      segments: [
        {
          id: 'image',
          type: 'component',
          name: 'ArticleImage',
          source: '',
          changed: true,
          props: {
            image: {
              src: '/uploads/test.webp',
              position: 'top',
              alt: { en: 'A picture', es: 'Una imagen' },
            },
            caption: 'Caption',
            lang: 'es',
          },
        },
      ],
    });
    expect(text).toContain('import ArticleImage');
    expect(text).toContain('"position":"top"');
    expect(text).toContain('"src":"/uploads/test.webp"');
  });
  it('resolves known editorial image references without eval', () => {
    const media = {
      research: {
        'data-integration': { src: '/editorial/iot.webp', position: 'center' },
      },
    };
    expect(
      resolveMedia(
        { $expression: "media.research['data-integration']" },
        media,
      ),
    ).toEqual(media.research['data-integration']);
  });
  it('creates stable readable URLs from Spanish titles', () => {
    expect(slugify('Integración de datos e IoT')).toBe(
      'integracion-de-datos-e-iot',
    );
  });
});
