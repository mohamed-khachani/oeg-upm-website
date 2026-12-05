import { data, site, href, type Lang } from '../../lib/content';
import type { APIRoute } from 'astro';
export const getStaticPaths = () =>
  ['en', 'es'].map((lang) => ({ params: { lang } }));
const xml = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&apos;',
      })[c]!,
  );
export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Lang;
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${site.name}</title><link>${site.url}/${lang}/</link><description>OEG news archive</description><language>${lang}</language>${data.blog.map((e) => `<item><title>${xml(e.title[lang])}</title><link>${site.url}${href(lang, 'blog', e.slug)}</link><guid>${site.url}${href(lang, 'blog', e.slug)}</guid><description>${xml(e.description[lang])}</description>${e.publishedAt ? `<pubDate>${new Date(e.publishedAt).toUTCString()}</pubDate>` : ''}</item>`).join('')}</channel></rss>`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  );
};
