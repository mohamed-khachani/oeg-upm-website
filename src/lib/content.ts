import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
export type Lang = 'en' | 'es';
export type Localized = { en: string; es: string };
import type { Entity } from '../types/content';
export type { Entity } from '../types/content';
export function read<T = unknown>(p: string): T {
  return JSON.parse(readFileSync(path.resolve(p), 'utf8')) as T;
}
export const site = read<{
  name: string;
  shortName: string;
  university: string;
  url: string;
  address: string;
  street: string;
  github: string;
  linkedin: string;
  sourceDate: string;
  location: {
    latitude: number;
    longitude: number;
    building: string;
    laboratory: string;
    coordinateSource: string;
    addressSource: string;
    roomSource: string;
  };
  email: string | null;
}>('content/config/site.json');
export const navigation = read<{ slug: string; title: Localized }[]>(
  'content/config/navigation.json',
);
export const pageData = Object.fromEntries(
  readdirSync('content/pages').map((f) => {
    const p = read<{
      id: string;
      title: Localized;
      description: Localized;
      featured?: Record<string, string[]>;
    }>('content/pages/' + f);
    return [p.id, p];
  }),
);
export function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory()
      ? files(path.join(dir, f.name))
      : f.name.endsWith('.json')
        ? [path.join(dir, f.name)]
        : [],
  );
}
export const groups = [
  'research',
  'people',
  'projects',
  'publications',
  'resources',
  'blog',
  'join-us',
] as const;
export type Group = (typeof groups)[number];
export const directories: Record<Group, string> = {
  research: 'content/research',
  people: 'content/people/active',
  projects: 'content/projects',
  publications: 'content/publications',
  resources: 'content/resources',
  blog: 'content/blog',
  'join-us': 'content/opportunities/active',
};
export function isPublic(e: Entity, group: Group, now = new Date()) {
  // Private local development shows editorial drafts without changing their real dates/status.
  // Production builds always retain the normal publication rules.
  if (
    group === 'blog' &&
    import.meta.env?.DEV &&
    process.env.OEG_LOCAL_PREVIEW === '1'
  )
    return true;
  if (group === 'blog')
    return (
      e.status === 'published' &&
      (!e.publishedAt || new Date(e.publishedAt) <= now)
    );
  if (group === 'join-us')
    return (
      e.status === 'open' &&
      (!e.publishedAt || new Date(e.publishedAt) <= now) &&
      (!e.applicationDeadline ||
        new Date(e.applicationDeadline + 'T23:59:59Z') >= now)
    );
  return true;
}
export const data = Object.fromEntries(
  groups.map((g) => [
    g,
    files(directories[g])
      .map((f) => read<Entity>(f))
      .filter((e) => isPublic(e, g)),
  ]),
) as Record<Group, Entity[]>;
data.blog.sort((a, b) =>
  (b.publishedAt || '').localeCompare(a.publishedAt || ''),
);
export const href = (lang: Lang, group: string, slug?: string) =>
  `/${lang}/${group ? group + '/' : ''}${slug ? slug + '/' : ''}`;
export const t = (value: Localized, lang: Lang) => value[lang];
export const labels: Record<Group, Localized> = {
  research: { en: 'Research', es: 'Investigación' },
  people: { en: 'People', es: 'Equipo' },
  projects: { en: 'Projects', es: 'Proyectos' },
  publications: { en: 'Publications', es: 'Publicaciones' },
  resources: { en: 'Open Resources', es: 'Recursos abiertos' },
  blog: { en: 'News', es: 'Actualidad' },
  'join-us': { en: 'Opportunities', es: 'Oportunidades' },
};

export const featured = (group: Group) => {
  const ids = pageData.home?.featured?.[group];
  return ids
    ? ids
        .map((id) => data[group].find((e) => e.id === id))
        .filter((e): e is Entity => !!e)
    : data[group].filter((e) => e.featured);
};
export const tags = (e: Entity, lang: Lang): string[] =>
  Array.isArray(e.tags) ? e.tags : e.tags?.[lang] || [];

export const keywords = (e: Entity, lang: Lang): string[] =>
  Array.isArray(e.keywords) ? e.keywords : e.keywords?.[lang] || [];
