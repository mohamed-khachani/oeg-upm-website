import { compileFromFile } from 'json-schema-to-typescript';
import { writeFileSync, mkdirSync } from 'node:fs';
const names = [
  'research',
  'person',
  'project',
  'publication',
  'resource',
  'blog-post',
  'opportunity',
  'organization',
  'award',
];
let output =
  '// Generated from JSON Schema. Run npm run types after changing schemas.\n';
const types = [];
mkdirSync('src/types/generated', { recursive: true });
for (const name of names) {
  const type = name
    .split('-')
    .map((x) => x[0].toUpperCase() + x.slice(1))
    .join('');
  types.push(type);
  const s = await compileFromFile(`schemas/${name}.schema.json`, {
    bannerComment: '// Generated file. Do not edit.',
    declareExternallyReferenced: true,
  });
  writeFileSync(`src/types/generated/${name}.ts`, s);
  output += `import type {${type}} from './generated/${name}';\n`;
}
output += `type AnyEntity = ${types.join(' | ')};\ntype KeysOfUnion<T> = T extends T ? keyof T : never;\ntype OptionalUnion<T> = { [K in KeysOfUnion<T>]?: T extends Partial<Record<K,infer V>> ? V : never };\nexport type Entity = Pick<Research,'schemaVersion'|'id'|'slug'|'title'|'description'|'source'|'researchAreaIds'|'personIds'|'projectIds'|'featured'> & OptionalUnion<AnyEntity>;\n`;
writeFileSync('src/types/content.ts', output);
