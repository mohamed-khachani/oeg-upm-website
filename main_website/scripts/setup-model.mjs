import { writeFileSync, readFileSync, readdirSync } from 'node:fs';
const str = { type: 'string', minLength: 1 };
const ids = {
  type: 'array',
  items: { type: 'string', pattern: '^[a-zA-Z0-9][a-zA-Z0-9-]*$' },
  uniqueItems: true,
};
const localized = {
  type: 'object',
  properties: { en: str, es: str },
  required: ['en', 'es'],
  additionalProperties: false,
};
const common = {
  schemaVersion: { const: 1 },
  id: { type: 'string', pattern: '^[a-zA-Z0-9][a-zA-Z0-9-]*$' },
  slug: { type: 'string', pattern: '^[a-zA-Z0-9][a-zA-Z0-9-]*$' },
  title: { $ref: '#/$defs/LocalizedText' },
  description: { $ref: '#/$defs/LocalizedText' },
  source: { type: 'string', format: 'uri' },
  researchAreaIds: ids,
  personIds: ids,
  projectIds: ids,
  featured: { type: 'boolean' },
};
const extras = {
  research: { tags: { type: 'array', items: str } },
  person: {
    roles: { type: 'array', items: localized, minItems: 1 },
    photo: { type: ['string', 'null'] },
    affiliationId: str,
    snapshot: { type: 'boolean' },
    endDate: { type: ['string', 'null'], format: 'date' },
  },
  project: {
    status: { enum: ['historical', 'active', 'completed'] },
    photo: { type: ['string', 'null'] },
  },
  resource: {
    type: { enum: ['dataset', 'software', 'ontology', 'api', 'tool'] },
    url: { type: 'string', format: 'uri' },
    photo: { type: ['string', 'null'] },
  },
  publication: {
    authors: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        properties: { name: str, personId: { type: ['string', 'null'] } },
        required: ['name', 'personId'],
        additionalProperties: false,
      },
    },
    year: { type: 'integer', minimum: 1900, maximum: 2200 },
    venue: str,
    doi: { type: ['string', 'null'] },
    type: { enum: ['article', 'book', 'conference', 'preprint', 'thesis'] },
    openAccess: { type: 'boolean' },
    bibtex: str,
  },
  'blog-post': {
    category: str,
    status: { enum: ['draft', 'published'] },
    publishedAt: { type: ['string', 'null'], format: 'date' },
    sourceDate: { type: ['string', 'null'] },
    authorIds: ids,
    mentionedPersonIds: ids,
    photo: { type: ['string', 'null'] },
  },
  opportunity: {
    type: str,
    status: { enum: ['open', 'closed'] },
    publishedAt: { type: 'string', format: 'date' },
    applicationDeadline: { type: ['string', 'null'], format: 'date' },
    contactEmail: { type: ['string', 'null'], format: 'email' },
    applicationUrl: { type: ['string', 'null'], format: 'uri' },
  },
  organization: {
    url: { type: 'string', format: 'uri' },
    photo: { type: ['string', 'null'] },
  },
  award: { year: { type: 'integer' } },
};
for (const [type, props] of Object.entries(extras)) {
  const schema = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: `https://oeg.fi.upm.es/schemas/${type}.schema.json`,
    title: type,
    type: 'object',
    properties: { ...common, ...props },
    required: [
      ...Object.keys(common),
      ...Object.keys(props).filter((x) => x !== 'endDate'),
    ],
    additionalProperties: false,
    $defs: { LocalizedText: localized },
  };
  writeFileSync(
    `schemas/${type}.schema.json`,
    JSON.stringify(schema, null, 2) + '\n',
  );
}
const configSchemas = {
  site: {
    type: 'object',
    properties: Object.fromEntries(
      Object.entries(JSON.parse(readFileSync('content/config/site.json'))).map(
        ([k, v]) => [
          k,
          v === null ? { type: ['string', 'null'] } : { type: 'string' },
        ],
      ),
    ),
    required: [
      'name',
      'shortName',
      'university',
      'url',
      'address',
      'street',
      'github',
      'linkedin',
      'sourceDate',
      'email',
    ],
    additionalProperties: false,
  },
  contact: {
    type: 'object',
    properties: {
      enabled: { type: 'boolean' },
      endpoint: { type: ['string', 'null'], format: 'uri' },
      method: { const: 'POST' },
      timeout: { type: 'integer', minimum: 1000 },
    },
    required: ['enabled', 'endpoint', 'method', 'timeout'],
    additionalProperties: false,
  },
  navigation: {
    type: 'array',
    items: {
      type: 'object',
      properties: { slug: { type: 'string' }, title: localized },
      required: ['slug', 'title'],
      additionalProperties: false,
    },
  },
  search: {
    type: 'object',
    properties: {
      weights: {
        type: 'object',
        properties: Object.fromEntries(
          ['exact', 'title', 'author', 'tags', 'description'].map((k) => [
            k,
            { type: 'number', minimum: 0 },
          ]),
        ),
        required: ['exact', 'title', 'author', 'tags', 'description'],
        additionalProperties: false,
      },
    },
    required: ['weights'],
    additionalProperties: false,
  },
};
for (const [type, schema] of Object.entries(configSchemas))
  writeFileSync(
    `schemas/config/${type}.schema.json`,
    JSON.stringify(
      { $schema: 'https://json-schema.org/draft/2020-12/schema', ...schema },
      null,
      2,
    ),
  );
writeFileSync(
  'schemas/page.schema.json',
  JSON.stringify(
    {
      $schema: 'https://json-schema.org/draft/2020-12/schema',
      type: 'object',
      properties: { id: str, title: localized, description: localized },
      required: ['id', 'title', 'description'],
      additionalProperties: false,
    },
    null,
    2,
  ),
);
// A concise Spanish summary supplements the unmodified English source biography.
for (const name of readdirSync('content/people/active')) {
  const p = `content/people/active/${name}`;
  const d = JSON.parse(readFileSync(p));
  d.description.es = `${d.title.es} figura en el directorio docente del Ontology Engineering Group, en la Escuela Técnica Superior de Ingenieros Informáticos de la Universidad Politécnica de Madrid. Su perfil original permite consultar su trayectoria y actividad investigadora.`;
  writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
}
