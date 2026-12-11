/** Split MDX into editable Markdown and contextual Astro blocks without executing author code. */
import { mdxToMdast } from 'satteri';
import { parseExpression } from '@babel/parser';
let input = '';
for await (const chunk of process.stdin) input += chunk;
const { source } = JSON.parse(input);
const tree = await mdxToMdast(source);
/** Decode literal props; retain reviewed media/raw-file references as expressions. */
function value(node, raw) {
  if (['StringLiteral', 'NumericLiteral', 'BooleanLiteral'].includes(node.type))
    return node.value;
  if (node.type === 'NullLiteral') return null;
  if (node.type === 'ArrayExpression')
    return node.elements.map((v) => value(v, raw));
  if (node.type === 'ObjectExpression')
    return Object.fromEntries(
      node.properties.map((p) => {
        if (p.type !== 'ObjectProperty' || p.computed)
          throw Error('Propiedad dinámica no compatible.');
        return [p.key.name ?? p.key.value, value(p.value, raw)];
      }),
    );
  return { $expression: raw.slice(node.start, node.end) };
}
const segments = [];
const imports = [];
let cursor = 0;
/** Keep untouched Markdown byte-for-byte, including whitespace and fenced code. */
function markdown(end) {
  if (end > cursor) {
    const text = source.slice(cursor, end);
    if (text.trim())
      segments.push({
        type: 'markdown',
        source: text,
        id: crypto.randomUUID(),
      });
  }
}
for (const node of tree.children) {
  if (node.type === 'mdxjsEsm') {
    markdown(node.position.start.offset);
    imports.push(node.value);
    cursor = node.position.end.offset;
  } else if (
    node.type === 'image' ||
    (node.type === 'paragraph' &&
      node.children?.length === 1 &&
      node.children[0].type === 'image')
  ) {
    const image = node.type === 'image' ? node : node.children[0];
    markdown(node.position.start.offset);
    segments.push({
      type: 'component',
      name: 'ArticleImage',
      props: {
        image: {
          src: image.url,
          alt: { es: image.alt || '', en: image.alt || '' },
          credit: '',
          source: '',
          license: '',
          position: 'center',
        },
        caption: image.title || '',
        lang: 'es',
      },
      content: '',
      source: source.slice(
        node.position.start.offset,
        node.position.end.offset,
      ),
      id: crypto.randomUUID(),
    });
    cursor = node.position.end.offset;
  } else if (node.type === 'mdxJsxFlowElement') {
    markdown(node.position.start.offset);
    const props = {};
    for (const attr of node.attributes ?? []) {
      if (attr.type !== 'mdxJsxAttribute') continue;
      if (attr.value && typeof attr.value === 'object')
        props[attr.name] = value(
          parseExpression(attr.value.value),
          attr.value.value,
        );
      else props[attr.name] = attr.value ?? true;
    }
    const children = node.children ?? [];
    const content = children.length
      ? source.slice(
          children[0].position.start.offset,
          children.at(-1).position.end.offset,
        )
      : '';
    segments.push({
      type: 'component',
      name: node.name,
      props,
      content,
      source: source.slice(
        node.position.start.offset,
        node.position.end.offset,
      ),
      id: crypto.randomUUID(),
    });
    cursor = node.position.end.offset;
  }
}
markdown(source.length);
if (!segments.length)
  segments.push({ type: 'markdown', source: '', id: crypto.randomUUID() });
console.log(JSON.stringify({ imports, segments }));
