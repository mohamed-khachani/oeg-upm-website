import { data, type Entity, type Lang } from './content';

export const resourceCategories = [
  'datasets',
  'software',
  'tools',
  'ontologies',
] as const;
export type ResourceCategory = (typeof resourceCategories)[number];
export const resourceCategoryLabels: Record<
  ResourceCategory,
  { en: string; es: string }
> = {
  datasets: { en: 'Datasets', es: 'Conjuntos de datos' },
  software: { en: 'Software', es: 'Software' },
  tools: { en: 'Tools', es: 'Herramientas' },
  ontologies: { en: 'Ontologies', es: 'Ontologías' },
};
export const resourceCategoryDescriptions = {
  datasets: {
    en: 'Published data collections and linked data resources.',
    es: 'Colecciones de datos publicadas y recursos de datos enlazados.',
  },
  software: {
    en: 'Research software, libraries and reusable implementations.',
    es: 'Software de investigación, bibliotecas e implementaciones reutilizables.',
  },
  tools: {
    en: 'Tools for developing, documenting and assessing semantic technologies.',
    es: 'Herramientas para desarrollar, documentar y evaluar tecnologías semánticas.',
  },
  ontologies: {
    en: 'Ontologies and vocabularies for representing shared knowledge.',
    es: 'Ontologías y vocabularios para representar conocimiento compartido.',
  },
};
/** Combine the recorded source type with explicitly assigned resource categories. */
export function categoriesForResource(e: Entity): ResourceCategory[] {
  const base: ResourceCategory[] =
    e.type === 'dataset'
      ? ['datasets']
      : e.type === 'ontology'
        ? ['ontologies']
        : e.type === 'tool' || e.type === 'api'
          ? ['tools']
          : e.type === 'software'
            ? ['software']
            : [];
  return [...new Set([...base, ...(e.categories || [])])] as ResourceCategory[];
}
/** Return the bilingual type label without guessing authorship or release metadata. */
export function resourceTypeLabel(e: Entity, lang: Lang) {
  const category = categoriesForResource(e)[0];
  return category
    ? resourceCategoryLabels[category][lang]
    : lang === 'es'
      ? 'Sitio web'
      : 'Website';
}
/** Use explicit contributor/maintainer records; repository owners are not authors. */
export function contributorNames(e: Entity): string[] {
  return [
    ...new Set([
      ...(e.contributors?.map((p) => p.name) || []),
      ...(e.maintainerIds || [])
        .map((id) => data.people.find((p) => p.id === id)?.title.en)
        .filter((name): name is string => !!name),
    ]),
  ];
}
/** Derive a year only from publication, release or project dates, never repository activity. */
export function contentYear(e: Entity): number | undefined {
  return (
    e.year ||
    Number((e.releaseDate || e.publishedAt || e.startDate || '').slice(0, 4)) ||
    undefined
  );
}
