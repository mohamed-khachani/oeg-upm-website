import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { readFileSync } from 'node:fs';
const ajv = new Ajv2020({ allErrors: true });
addFormats(ajv);
ajv.addSchema(JSON.parse(readFileSync('schemas/common.schema.json', 'utf8')));
const types: Record<string, string> = {
  research: 'research',
  people: 'person',
  projects: 'project',
  resources: 'resource',
  publications: 'publication',
  blog: 'blog-post',
  opportunities: 'opportunity',
  organizations: 'organization',
  awards: 'award',
  pages: 'page',
};
export function validateFile(file: string) {
  const parts = file.split('/');
  const type =
    parts[1] === 'config'
      ? 'config/' + parts[2]!.replace('.json', '')
      : parts[1] === 'people' && parts[2] === 'archive'
        ? 'archived-person'
        : types[parts[1]!]!;
  const schema = JSON.parse(
    readFileSync(`schemas/${type}.schema.json`, 'utf8'),
  );
  const validate = ajv.getSchema(schema.$id || type) || ajv.compile(schema);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  if (!validate(data))
    throw new Error(
      `${file}: ${ajv.errorsText(validate.errors, { separator: '; ' })}`,
    );
  return data;
}
