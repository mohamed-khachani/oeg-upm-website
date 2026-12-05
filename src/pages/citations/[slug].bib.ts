import { data } from '../../lib/content';
import type { APIRoute } from 'astro';
export const getStaticPaths = () =>
  data.publications.map((e) => ({
    params: { slug: e.slug },
    props: { bibtex: e.bibtex },
  }));
export const GET: APIRoute = ({ props }) =>
  new Response(props.bibtex, {
    headers: { 'Content-Type': 'application/x-bibtex; charset=utf-8' },
  });
