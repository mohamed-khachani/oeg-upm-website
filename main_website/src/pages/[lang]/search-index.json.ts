import { searchRecords } from '../../lib/search';
import type { Lang } from '../../lib/content';
import type { APIRoute } from 'astro';
export const getStaticPaths = () =>
  ['en', 'es'].map((lang) => ({ params: { lang } }));
export const GET: APIRoute = ({ params }) =>
  new Response(JSON.stringify(searchRecords(params.lang as Lang)), {
    headers: { 'Content-Type': 'application/json' },
  });
