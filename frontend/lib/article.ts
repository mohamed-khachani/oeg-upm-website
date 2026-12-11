import type { Article, Value } from '../types';
/** Serialize JSON props and retained references without evaluating JavaScript. */
function literal(value: Value): string {
  if (
    value &&
    typeof value === 'object' &&
    Object.keys(value).length === 1 &&
    '$expression' in value
  )
    return value.$expression;
  if (Array.isArray(value)) return '[' + value.map(literal).join(',') + ']';
  if (value && typeof value === 'object')
    return (
      '{' +
      Object.entries(value)
        .map(([k, v]) => JSON.stringify(k) + ':' + literal(v))
        .join(',') +
      '}'
    );
  return JSON.stringify(value);
}
/** Untouched rich components retain their original MDX, including raw-code imports. */
export function serializeArticle(article: Article) {
  const imports = [...article.imports];
  for (const segment of article.segments) {
    if (
      segment.type === 'component' &&
      (segment.changed || segment.source.trim().startsWith('<')) &&
      [
        'ArticleImage',
        'GoogleMap',
        'PipelineDiagram',
        'GraphDiagram',
        'Callout',
        'GitHubCode',
      ].includes(segment.name || '')
    ) {
      const declaration = `import ${segment.name} from '../../../src/components/article/${segment.name}.astro';`;
      if (!imports.some((line) => line.includes(`import ${segment.name} `)))
        imports.push(declaration);
    }
  }
  return [
    ...imports,
    ...article.segments.map((segment) =>
      segment.type === 'markdown' || !segment.changed
        ? segment.source
        : `<${segment.name} ${Object.entries(segment.props || {})
            .filter(([, v]) => v !== undefined)
            .map(([key, v]) => `${key}={${literal(v)}}`)
            .join(
              ' ',
            )}${segment.content?.trim() ? `>\n${segment.content}\n</${segment.name}>` : ' />'}`,
    ),
  ].join('\n\n');
}
/** Resolve only existing editorial media references for visual editing; never use eval. */
export function resolveMedia(value: Value, media: Value) {
  if (!value?.$expression) return value;
  const expression = value.$expression;
  if (!expression.startsWith('media')) return value;
  const keys = [...expression.matchAll(/\.([\w]+)|\[['"]([^'"]+)['"]\]/g)].map(
    (match: RegExpMatchArray) => match[1] || match[2],
  );
  return (
    keys.reduce((current: Value, key: string) => current?.[key], media) || value
  );
}
