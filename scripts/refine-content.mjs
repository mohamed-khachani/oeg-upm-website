import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
const root =
  '/Users/mohamedkhachaniupm/mohamed/webs/download-tool/downloads/upm.es/oeg.fi';
const photos = {
  asun: 'asun_oeg.png',
  dgarijo: 'dgarijo.png',
  emilioserrano: 'emilioserra.jpg',
  emontiel: 'emontiel.png',
  jbajo: 'jbajo.jpg',
  marianorico: 'm-rico.png',
  mcsuarez: 'mc-suarez.png',
  ocorcho: 'ocorcho.jpg',
  rgarcia: 'r-garcia.png',
  vrodriguez: 'vrodriguez.png',
};
for (const [id, photo] of Object.entries(photos)) {
  const file = `content/people/active/${id}.json`;
  const e = JSON.parse(readFileSync(file));
  copyFileSync(
    `${root}/images/stories/people/${photo}`,
    `public/media/${photo}`,
  );
  e.photo = '/media/' + photo;
  writeFileSync(file, JSON.stringify(e, null, 2) + '\n');
}
const homeFile = 'content/pages/home.json';
const home = JSON.parse(readFileSync(homeFile));
home.featured = {
  research: [
    'ontology-engineering',
    'semantic-web',
    'natural-language',
    'semantic-science',
    'data-integration',
  ],
  projects: ['neon', 'wf4ever', 'monnet'],
  resources: ['oops', 'morph-rdb', 'geolinkeddata', 'dbpedia-es'],
};
writeFileSync(homeFile, JSON.stringify(home, null, 2) + '\n');
// Correct the one source profile name variant without changing its identity.
const names = {
  rgarcia: 'Raúl García-Castro',
  ocorcho: 'Óscar Corcho',
  asun: 'Asunción Gómez-Pérez',
  emontiel: 'Elena Montiel-Ponsoda',
};
for (const [id, name] of Object.entries(names)) {
  const file = `content/people/active/${id}.json`;
  const e = JSON.parse(readFileSync(file));
  e.title = { en: name, es: name };
  writeFileSync(file, JSON.stringify(e, null, 2) + '\n');
}
// Provide English editorial summaries for Spanish-only archival source articles.
const articles = [
  [
    '403-discurso-asun',
    'Research, innovation and teaching: Asunción Gómez-Pérez’s Aritmel award address',
    'Asunción Gómez-Pérez received the Aritmel award at the 2015 National Computer Science Awards. Her acceptance speech reflects on research, innovation and teaching as the three pillars of academic life.',
  ],
  [
    '407-proyectos-oeg',
    'Three OEG projects among the top ten ideas in Desafío Aporta 2017',
    'Three projects from the Ontology Engineering Group were selected among the ten best ideas in Desafío Aporta 2017. The initiative highlighted the use of open data and its social and economic value.',
  ],
];
for (const [id, title, body] of articles) {
  const file = `content/blog/${id}/metadata.json`;
  const e = JSON.parse(readFileSync(file));
  e.title.en = title;
  e.description.en = body;
  writeFileSync(file, JSON.stringify(e, null, 2) + '\n');
  writeFileSync(
    `content/blog/${id}/en.mdx`,
    body + '\n\nRead the original source for the full announcement.\n',
  );
}
