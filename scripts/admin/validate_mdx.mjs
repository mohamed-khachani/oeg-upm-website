/** Validate editorial MDX as data: allow approved Astro components, never executable author code. */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { mdxToMdast } from 'satteri';
import { parse, parseExpression } from '@babel/parser';
const file = process.argv[2];
const components = new Set([
  'ArticleImage',
  'PipelineDiagram',
  'GraphDiagram',
  'GitHubCode',
  'GoogleMap',
  'Callout',
]);
const elements = new Set([
  'details',
  'summary',
  'div',
  'span',
  'p',
  'strong',
  'em',
  'a',
  'img',
  'figure',
  'figcaption',
  'br',
  'hr',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'ul',
  'ol',
  'li',
  'pre',
  'code',
  'sup',
  'sub',
  'blockquote',
  'h2',
  'h3',
  'h4',
]);
const forbidden = new Set(['__proto__', 'prototype', 'constructor']);
const identifiers = new Set();
/** Restrict references to static media paths, blocking prototype/property escapes. */
function mediaReference(node) {
  if (node.type === 'Identifier') return node.name === 'media';
  if (node.type !== 'MemberExpression' || node.optional) return false;
  const name = node.computed
    ? node.property.type === 'StringLiteral'
      ? node.property.value
      : null
    : node.property.name;
  return (
    typeof name === 'string' &&
    !forbidden.has(name) &&
    mediaReference(node.object)
  );
}
/** Accept only literal props, static media references, and reviewed raw-code imports. */
function literal(node) {
  if (
    [
      'StringLiteral',
      'NumericLiteral',
      'BooleanLiteral',
      'NullLiteral',
    ].includes(node.type)
  )
    return;
  if (node.type === 'Identifier' && identifiers.has(node.name)) return;
  if (node.type === 'MemberExpression' && mediaReference(node)) return;
  if (
    node.type === 'UnaryExpression' &&
    ['-', '+'].includes(node.operator) &&
    node.argument.type === 'NumericLiteral'
  )
    return;
  if (node.type === 'ArrayExpression') {
    node.elements.forEach((n) => {
      if (!n) throw Error('Array vacío no permitido.');
      literal(n);
    });
    return;
  }
  if (node.type === 'ObjectExpression') {
    node.properties.forEach((p) => {
      if (
        p.type !== 'ObjectProperty' ||
        p.computed ||
        p.method ||
        forbidden.has(p.key.name || p.key.value)
      )
        throw Error('Propiedad dinámica no permitida.');
      literal(p.value);
    });
    return;
  }
  throw Error(
    `Expresión JavaScript no permitida (${node.type}). Usa texto, JSON o componentes del editor.`,
  );
}
/** Check URL protocols before emitting Markdown or JSX links and media references. */
function safeUrl(value) {
  if (
    !/^(https?:\/\/|mailto:|\/(?!\/)|#|\.\.?\/)/i.test(value) &&
    !/^[-\w./]+$/.test(value)
  )
    throw Error('URL no permitida: ' + value);
}
/** Walk the MDX syntax tree without evaluating imports or expressions. */
function walk(node) {
  if (node.type === 'mdxjsEsm') {
    const ast = parse(node.value, { sourceType: 'module' });
    for (const entry of ast.program.body) {
      if (entry.type !== 'ImportDeclaration')
        throw Error('Solo se permiten imports de componentes editoriales.');
      const src = entry.source.value;
      if (src === '../../../src/lib/editorial') {
        if (
          entry.specifiers.length !== 1 ||
          entry.specifiers[0].type !== 'ImportSpecifier' ||
          entry.specifiers[0].imported.name !== 'media' ||
          entry.specifiers[0].local.name !== 'media'
        )
          throw Error('Import de media inválido.');
        identifiers.add('media');
        continue;
      }
      const match = src.match(
        /^\.\.\/\.\.\/\.\.\/src\/components\/article\/(\w+)\.astro$/,
      );
      if (
        match &&
        components.has(match[1]) &&
        entry.specifiers.length === 1 &&
        entry.specifiers[0].type === 'ImportDefaultSpecifier' &&
        entry.specifiers[0].local.name === match[1]
      )
        continue;
      if (
        /^\.\/[-\w]+\.(py|txt|csv|json)\?raw$/.test(src) &&
        entry.specifiers.length === 1 &&
        entry.specifiers[0].type === 'ImportDefaultSpecifier' &&
        existsSync(resolve(dirname(file), src.slice(0, -4)))
      ) {
        identifiers.add(entry.specifiers[0].local.name);
        continue;
      }
      throw Error('Import no permitido: ' + src);
    }
  }
  if (['mdxFlowExpression', 'mdxTextExpression'].includes(node.type))
    literal(parseExpression(node.value));
  if (node.type === 'html')
    throw Error(
      'Usa Markdown o los componentes del editor en lugar de HTML sin procesar.',
    );
  if (['link', 'image', 'definition'].includes(node.type)) safeUrl(node.url);
  if (['mdxJsxFlowElement', 'mdxJsxTextElement'].includes(node.type)) {
    if (!components.has(node.name) && !elements.has(node.name))
      throw Error('Componente no permitido: ' + node.name);
    for (const attr of node.attributes || []) {
      if (
        attr.type !== 'mdxJsxAttribute' ||
        /^on/i.test(attr.name) ||
        /[:.]/.test(attr.name) ||
        ['style', 'dangerouslySetInnerHTML', 'srcdoc'].includes(attr.name)
      )
        throw Error('Atributo dinámico no permitido.');
      if (attr.value && typeof attr.value === 'object') {
        const expression = parseExpression(attr.value.value);
        literal(expression);
        if (['href', 'src'].includes(attr.name)) {
          if (expression.type !== 'StringLiteral')
            throw Error('Los enlaces usan URLs estáticas.');
          safeUrl(expression.value);
        }
      }
      if (['src', 'href'].includes(attr.name) && typeof attr.value === 'string')
        safeUrl(attr.value);
    }
  }
  for (const child of node.children || []) walk(child);
}
try {
  walk(await mdxToMdast(readFileSync(file, 'utf8')));
  console.log('MDX validado: ' + file);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
