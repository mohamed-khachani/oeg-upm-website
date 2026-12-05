import { ui } from './i18n';
import type { Lang, Entity } from './content';
export const academicLinks = (entity: Entity) =>
  Object.entries(entity.links || {}).filter(
    (entry): entry is [string, string] => !!entry[1],
  );
export const academicLinkLabels = (lang: Lang): Record<string, string> => ({
  linkedin: 'LinkedIn',
  github: 'GitHub',
  googleScholar: 'Google Scholar',
  orcid: 'ORCID',
  dblp: 'DBLP',
  semanticScholar: 'Semantic Scholar',
  website: ui(lang, 'personal-website'),
  repository: ui(lang, 'repository'),
  documentation: ui(lang, 'documentation'),
  paper: ui(lang, 'full-paper'),
  pdf: 'PDF',
  dataset: 'Dataset',
});
