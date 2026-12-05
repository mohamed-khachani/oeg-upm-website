import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => JSON.parse(readFileSync(p));
const write = (p, d) => writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
const localized = {
  type: 'object',
  properties: {
    en: { type: 'string', minLength: 1 },
    es: { type: 'string', minLength: 1 },
  },
  required: ['en', 'es'],
  additionalProperties: false,
};
const localizedArray = {
  type: 'object',
  properties: {
    en: { type: 'array', items: { type: 'string' } },
    es: { type: 'array', items: { type: 'string' } },
  },
  required: ['en', 'es'],
  additionalProperties: false,
};
const url = { type: ['string', 'null'], format: 'uri' },
  date = { type: ['string', 'null'], format: 'date' },
  text = { type: ['string', 'null'] },
  ids = {
    type: 'array',
    items: { type: 'string', pattern: '^[a-zA-Z0-9][a-zA-Z0-9-]*$' },
    uniqueItems: true,
  };
const links = { type: 'object', additionalProperties: url };
const additions = {
  person: {
    firstName: { type: 'string' },
    lastName: { type: 'string' },
    email: { type: ['string', 'null'], format: 'email' },
    office: text,
    startDate: date,
    researchInterests: localizedArray,
    links,
  },
  project: {
    objectives: localizedArray,
    startDate: date,
    endDate: date,
    principalInvestigatorIds: ids,
    organizationIds: ids,
    funderIds: ids,
    fundingProgramme: text,
    fundingId: text,
    results: localizedArray,
    url,
    links,
  },
  publication: {
    abstract: localized,
    publicationDate: date,
    publisher: text,
    volume: text,
    issue: text,
    pages: text,
    resourceIds: ids,
    keywords: localizedArray,
    links,
  },
  resource: {
    maintainerIds: ids,
    license: text,
    version: text,
    status: { enum: ['active', 'maintained', 'archived', 'unknown'] },
    documentationUrl: url,
    repositoryUrl: url,
    downloadUrl: url,
    publicationIds: ids,
  },
  research: {
    objectives: localizedArray,
    topics: localizedArray,
    leadIds: ids,
  },
  opportunity: {
    requirements: localizedArray,
    responsibilities: localizedArray,
    benefits: localizedArray,
    location: text,
    workMode: { enum: ['onsite', 'remote', 'hybrid'] },
    employmentType: text,
    startDate: date,
    durationMonths: { type: ['integer', 'null'], minimum: 1 },
    contactPersonIds: ids,
  },
  'blog-post': {
    updatedAt: date,
    publicationIds: ids,
    resourceIds: ids,
    tags: localizedArray,
  },
};
for (const [type, props] of Object.entries(additions)) {
  const file = `schemas/${type}.schema.json`;
  const schema = read(file);
  Object.assign(schema.properties, props);
  write(file, schema);
}
const schema = read('schemas/person.schema.json');
schema.$id = 'https://oeg.fi.upm.es/schemas/archived-person.schema.json';
schema.title = 'archived-person';
schema.required.push('endDate');
schema.properties.endDate = { type: 'string', format: 'date' };
write('schemas/archived-person.schema.json', schema);
write('schemas/common.schema.json', {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://oeg.fi.upm.es/schemas/common.schema.json',
  $defs: {
    LocalizedText: localized,
    LocalizedStringArray: localizedArray,
    EntityId: { type: 'string', pattern: '^[a-zA-Z0-9][a-zA-Z0-9-]*$' },
    Date: date,
    ExternalLinks: links,
  },
});
