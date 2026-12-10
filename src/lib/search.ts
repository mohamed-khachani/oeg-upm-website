import {
  resourceTypeLabel,
  categoriesForResource,
  contributorNames,
  resourceCategories,
  resourceCategoryLabels,
  resourceCategoryDescriptions,
} from './resources';
import {
  tags,
  keywords,
  data,
  groups,
  labels,
  pageData,
  href,
  type Lang,
} from './content';
import type { SearchRecord } from './search-client';
export { rank, weights, normalise } from './search-client';
export function searchRecords(lang: Lang): SearchRecord[] {
  return [
    ...groups.flatMap((g) =>
      data[g].map((e) => ({
        title: e.title[lang],
        description: e.description[lang],
        url: href(lang, g, e.slug),
        group: g,
        label:
          g === 'resources'
            ? resourceTypeLabel(e, lang)
            : g === 'blog' && e.category === 'event'
              ? lang === 'es'
                ? 'Eventos'
                : 'Events'
              : labels[g][lang],
        authors: [
          ...(e.authors?.map((a) => a.name) || []),
          ...contributorNames(e),
        ].join(' '),
        tags:
          [
            ...tags(e, lang),
            ...keywords(e, lang),
            ...(e.programmingLanguages || []),
            ...(g === 'resources'
              ? categoriesForResource(e).map(
                  (key) => resourceCategoryLabels[key][lang],
                )
              : []),
          ].join(' ') || '',
      })),
    ),
    ...resourceCategories.map((key) => ({
      title: resourceCategoryLabels[key][lang],
      description: resourceCategoryDescriptions[key][lang],
      url: href(lang, 'resources', key),
      group: 'resources',
      label: labels.resources[lang],
      authors: '',
      tags: key,
    })),
    ...Object.values(pageData).map((p) => ({
      title: p.title[lang],
      description: p.description[lang],
      url: href(lang, p.id === 'home' ? '' : p.id),
      group: p.id,
      label: lang === 'es' ? 'Página' : 'Page',
      authors: '',
      tags: '',
    })),
  ];
}
