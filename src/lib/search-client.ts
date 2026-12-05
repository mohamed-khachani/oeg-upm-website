import config from '../../content/config/search.json';
export const weights = config.weights;
export const normalise = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export interface SearchRecord {
  title: string;
  description: string;
  url: string;
  group: string;
  label: string;
  authors: string;
  tags: string;
}
export function rank(
  records: SearchRecord[],
  query: string,
  type = '',
  w = weights,
) {
  const q = normalise(query.trim());
  if (!q) return [];
  const terms = q.split(/\s+/);
  return records
    .filter((r) => !type || r.group === type)
    .map((r) => {
      const title = normalise(r.title),
        desc = normalise(r.description),
        authors = normalise(r.authors),
        tags = normalise(r.tags);
      const hay = `${title} ${desc} ${authors} ${tags}`;
      if (!terms.every((t) => hay.includes(t))) return { r, score: 0 };
      const score =
        (title === q ? w.exact : 0) +
        terms.reduce(
          (s, t) =>
            s +
            (title.includes(t) ? w.title : 0) +
            (authors.includes(t) ? w.author : 0) +
            (tags.includes(t) ? w.tags : 0) +
            (desc.includes(t) ? w.description : 0),
          0,
        );
      return { r, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.r);
}
