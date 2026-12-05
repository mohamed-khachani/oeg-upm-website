import type { Entity, Lang } from './content';
export function articleDate(entity: Entity, lang: Lang) {
  if (entity.publishedAt)
    return {
      datetime: entity.publishedAt,
      label: new Date(entity.publishedAt + 'T12:00:00Z').toLocaleDateString(
        lang,
        { day: 'numeric', month: 'long', year: 'numeric' },
      ),
      kind: 'published',
    };
  if (entity.eventDate)
    return {
      datetime: entity.eventDate,
      label:
        (lang === 'es' ? 'Acto · ' : 'Event · ') +
        new Date(entity.eventDate + 'T12:00:00Z').toLocaleDateString(lang, {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }),
      kind: 'event',
    };
  if (entity.referenceYear)
    return {
      datetime: String(entity.referenceYear),
      label: String(entity.referenceYear),
      kind: 'year',
    };
  return null;
}
