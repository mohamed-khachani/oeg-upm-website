import { load } from 'cheerio';
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  existsSync,
  readdirSync,
} from 'node:fs';
import path from 'node:path';
const root =
  '/Users/mohamedkhachaniupm/mohamed/webs/download-tool/downloads/upm.es/oeg.fi';
const bi = (en, es) => ({ en, es });
const write = (file, data) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
};
function doc(rel) {
  const $ = load(readFileSync(path.join(root, rel), 'utf8'));
  $('script,style,noscript').remove();
  const body = $('.custPostContent').first();
  return {
    $,
    body,
    title: $('.custPostHeader').first().text().trim(),
    text: body.text().replace(/\s+/g, ' ').trim(),
  };
}
function files(dir) {
  const p = path.join(root, 'index.php/en', dir);
  return existsSync(p)
    ? readdirSync(p, { withFileTypes: true })
        .filter((x) => x.isDirectory())
        .map((x) => `index.php/en/${dir}/${x.name}/index.html`)
        .filter((x) => existsSync(path.join(root, x)))
    : [];
}
function image(rel, src) {
  if (!src) return null;
  const p = path.resolve(root, path.dirname(rel), decodeURI(src));
  if (!p.startsWith(root) || !existsSync(p)) return null;
  const dest = '/media/' + path.basename(p).replace(/[^a-zA-Z0-9.\-_]/g, '-');
  mkdirSync('public/media', { recursive: true });
  copyFileSync(p, 'public' + dest);
  return dest;
}
function base(id, title, description, source) {
  return {
    schemaVersion: 1,
    id,
    slug: id,
    title,
    description,
    source: 'https://oeg.fi.upm.es/' + source.replace(/index.html$/, ''),
    researchAreaIds: [],
    personIds: [],
    projectIds: [],
    featured: false,
  };
}
const areas = [
  [
    'ontology-engineering',
    '2-ontologicalengineering',
    'Ontology Engineering',
    'Ingeniería ontológica',
    'Methods, languages and tools for building, evaluating and reusing ontologies.',
    'Métodos, lenguajes y herramientas para construir, evaluar y reutilizar ontologías.',
    'OWL · RDF · Ontology design',
  ],
  [
    'semantic-web',
    '4-semanticweb',
    'Semantic Web & Linked Data',
    'Web Semántica y Linked Data',
    'Connecting heterogeneous data through shared meaning and open standards.',
    'Conectamos datos heterogéneos mediante significados compartidos y estándares abiertos.',
    'Knowledge graphs · Linked Data · RDF',
  ],
  [
    'natural-language',
    '6-naturallanguageprocessing',
    'Language & Knowledge',
    'Lenguaje y conocimiento',
    'Bridging human language and machine-readable knowledge across languages.',
    'Acercamos el lenguaje humano al conocimiento procesable por máquinas en distintos idiomas.',
    'NLP · Multilingualism · Terminology',
  ],
  [
    'semantic-science',
    '3-semanticscience',
    'Open & Semantic Science',
    'Ciencia abierta y semántica',
    'Making scientific methods, data and research outputs easier to share and reuse.',
    'Facilitamos que los métodos, datos y resultados científicos se compartan y reutilicen.',
    'Open science · Provenance · FAIR',
  ],
  [
    'data-integration',
    '5-internetofthings',
    'Data Integration & IoT',
    'Integración de datos e IoT',
    'Semantic technologies for understanding data from databases, sensors and connected systems.',
    'Tecnologías semánticas para comprender datos de bases de datos, sensores y sistemas conectados.',
    'IoT · Data integration · Sensors',
  ],
];
for (const [id, old, en, es, de, ds, tags] of areas) {
  const rel = `index.php/en/researchareas/${old}/index.html`;
  write(`content/research/${id}.json`, {
    ...base(id, bi(en, es), bi(de, ds), rel),
    featured: true,
    tags: tags.split(' · '),
  });
}
const people = [];
for (const rel of files('teachers')) {
  const { body, title, text } = doc(rel);
  if (!title) continue;
  const id = rel.split('/').at(-2).replace(/^\d+-/, '');
  let bio = body
    .find('p')
    .map((_i, e) => (body.constructor ? load(e).text() : ''))
    .get()
    .map((x) => x.trim())
    .filter((x) => x.length > 120 && !/e-mail|spambots|Office/.test(x))
    .slice(0, 2)
    .join(' ');
  if (!bio) bio = text.slice(0, 500);
  const role = /Full [Pp]rofessor/.test(text)
    ? bi('Full Professor', 'Catedrático/a')
    : /Distinguished/.test(text)
      ? bi('Distinguished Researcher', 'Investigador distinguido')
      : /Associate/.test(text)
        ? bi('Associate Professor', 'Profesor/a titular')
        : bi('Faculty member', 'Personal docente');
  const d = {
    ...base(id, bi(title, title), bi(bio, bio), rel),
    roles: [role],
    photo: image(rel, body.find('img').first().attr('src')),
    affiliationId: 'upm',
    researchAreaIds: [],
    snapshot: true,
  };
  people.push(d);
  write(`content/people/active/${id}.json`, d);
}
const match = (str) =>
  people
    .filter(
      (p) =>
        str.includes(p.title.en) ||
        str
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .includes(
            p.title.en.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
          ),
    )
    .map((p) => p.id);
for (const [id, old] of areas) {
  const rel = `index.php/en/researchareas/${old}/index.html`;
  const d = JSON.parse(readFileSync(`content/research/${id}.json`));
  d.personIds = match(doc(rel).text);
  write(`content/research/${id}.json`, d);
  for (const p of people.filter((p) => d.personIds.includes(p.id))) {
    p.researchAreaIds.push(id);
    write(`content/people/active/${p.id}.json`, p);
  }
}
const projects = [
  [
    'neon',
    'completedprojects',
    '75-neon',
    'NeOn',
    'Lifecycle support for networked ontologies.',
    'Soporte al ciclo de vida de redes de ontologías.',
    'ontology-engineering',
  ],
  [
    'monnet',
    'completedprojects',
    '69-monnet',
    'MONNET',
    'Multilingual ontologies for networked knowledge.',
    'Ontologías multilingües para el conocimiento en red.',
    'natural-language',
  ],
  [
    'wf4ever',
    'completedprojects',
    '136-wf4ever',
    'Wf4Ever',
    'Preserving scientific workflows and research objects.',
    'Preservación de flujos de trabajo científicos y objetos de investigación.',
    'semantic-science',
  ],
  [
    'stars4all',
    'activeprojects',
    '504-stars4all',
    'STARS4ALL',
    'A collective awareness platform for promoting dark skies.',
    'Una plataforma de conciencia colectiva para promover cielos oscuros.',
    'semantic-web',
  ],
  [
    'slidewiki',
    'activeprojects',
    '500-slidewiki',
    'SlideWiki',
    'Open, collaborative educational content authoring.',
    'Creación abierta y colaborativa de contenidos educativos.',
    'semantic-web',
  ],
  [
    'vicinity',
    'activeprojects',
    '505-vicinity',
    'VICINITY',
    'Interoperability for connected Internet of Things ecosystems.',
    'Interoperabilidad para ecosistemas conectados del Internet de las Cosas.',
    'data-integration',
  ],
];
for (const [id, cat, old, name, en, es, area] of projects) {
  let rel = `index.php/en/${cat}/${old}/index.html`;
  if (!existsSync(path.join(root, rel))) {
    const f = files(cat).find((x) => x.toLowerCase().includes(id));
    if (f) rel = f;
    else continue;
  }
  const { body, text } = doc(rel);
  const logo =
    body
      .find('img')
      .toArray()
      .map((e) => image(rel, load(e)('img').attr('src')))
      .find(Boolean) || null;
  write(`content/projects/${id}.json`, {
    ...base(id, bi(name, name), bi(en, es), rel),
    researchAreaIds: [area],
    personIds: match(text),
    status: 'historical',
    photo: logo,
    featured: true,
  });
}
const resources = [
  [
    'oops',
    'OOPS!',
    'Ontology Pitfall Scanner',
    'Evaluación de errores en ontologías',
    'ontology-engineering',
    'https://oops.linkeddata.es/',
    'logooops.png',
  ],
  [
    'morph-rdb',
    'morph-RDB',
    'Access relational databases as RDF with R2RML mappings.',
    'Acceso a bases de datos relacionales como RDF mediante mapeos R2RML.',
    'data-integration',
    'https://github.com/oeg-upm/morph-rdb',
    'r2o.png',
  ],
  [
    'geolinkeddata',
    'GeoLinkedData',
    'An open initiative for enriching the Web of Data with Spanish geospatial data.',
    'Una iniciativa abierta para enriquecer la Web de Datos con datos geoespaciales de España.',
    'semantic-web',
    'https://geo.linkeddata.es/',
    'geolinkeddata.png',
  ],
  [
    'dbpedia-es',
    'DBpedia en español',
    'Structured knowledge extracted from Spanish Wikipedia.',
    'Conocimiento estructurado extraído de Wikipedia en español.',
    'semantic-web',
    'https://es.dbpedia.org/',
    'logo-esdbpedia.png',
  ],
];
for (const [id, name, en, es, area, url, logo] of resources) {
  copyFileSync(
    path.join(root, 'images/stories/logos', logo),
    'public/branding/' + logo,
  );
  write(`content/resources/${id}.json`, {
    ...base(id, bi(name, name), bi(en, es), 'index.php/en/downloads/'),
    researchAreaIds: [area],
    type:
      id === 'dbpedia-es' || id === 'geolinkeddata' ? 'dataset' : 'software',
    url,
    photo: '/branding/' + logo,
    featured: true,
  });
}
const pubs = [
  [
    'ssn',
    'The SSN ontology of the W3C semantic sensor network incubator group',
    2012,
    'Web Semantics: Science, Services and Agents on the World Wide Web',
    [
      'Michael Compton',
      'Payam Barnaghi',
      'Luis Bermudez',
      'Raúl García-Castro',
      'Oscar Corcho',
      'Simon Cox',
      'John Graybeal',
      'Manfred Hauswirth',
      'Cory Henson',
      'Arthur Herzog',
      'Vincent Huang',
      'Krzysztof Janowicz',
      'W. David Kelsey',
      'Danh Le Phuoc',
      'Laurent Lefort',
      'Myriam Leggieri',
      'Holger Neuhaus',
      'Andriy Nikolov',
      'Kevin Page',
      'Alexandre Passant',
      'Amit Sheth',
      'Kerry Taylor',
    ],
    'data-integration',
    '10.1016/j.websem.2012.05.003',
  ],
  [
    'five-challenges',
    'Five Challenges for the Semantic Sensor Web',
    2010,
    'Semantic Web',
    ['Oscar Corcho', 'Raúl García-Castro'],
    'data-integration',
    null,
  ],
  [
    'ontology-localization',
    'Ontology Localization',
    2009,
    'Proceedings of the Fifth International Conference on Knowledge Capture (K-CAP)',
    ['Mauricio Espinoza', 'Elena Montiel-Ponsoda', 'Asunción Gómez-Pérez'],
    'natural-language',
    null,
  ],
  [
    'benchmarking',
    'Benchmarking Semantic Web technology',
    2010,
    'Studies on the Semantic Web, vol. 3 · AKA Verlag / IOS Press',
    ['Raúl García-Castro'],
    'semantic-web',
    null,
  ],
];
for (const [id, title, year, venue, names, area, doi] of pubs) {
  const norm = (x) =>
    x
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/-/g, ' ')
      .toLowerCase();
  write(`content/publications/${id}.json`, {
    ...base(
      id,
      bi(title, title),
      bi(
        'Bibliographic record migrated from the official OEG website. Consult the original source for the full text.',
        'Registro bibliográfico migrado de la web oficial de OEG. Consulta la fuente original para acceder al texto completo.',
      ),
      'index.php/en/teachers/12-rgarcia/',
    ),
    authors: names.map((name) => ({
      name,
      personId: people.find((p) => norm(p.title.en) === norm(name))?.id || null,
    })),
    year,
    venue,
    doi,
    type: id === 'benchmarking' ? 'book' : 'article',
    researchAreaIds: [area],
    openAccess: false,
    bibtex: `@${id === 'benchmarking' ? 'book' : 'article'}{${id}${year},\n  title = {${title}},\n  author = {${names.join(' and ')}},\n  year = {${year}},\n  ${id === 'benchmarking' ? 'publisher' : 'journal'} = {${venue}}${doi ? ',\n  doi = {' + doi + '}' : ''}\n}`,
    featured: true,
  });
}
const site = {
  name: 'Ontology Engineering Group',
  shortName: 'OEG',
  university: 'Universidad Politécnica de Madrid',
  url: 'https://oeg.fi.upm.es',
  address: 'ETSI Informáticos · Campus de Montegancedo',
  street: 'Avda. de Montepríncipe, s/n · 28660 Boadilla del Monte, Madrid',
  github: 'https://github.com/oeg-upm',
  linkedin: 'https://www.linkedin.com/company/ontologyengineeringgroup',
  sourceDate: '2026-12-03',
  email: null,
};
write('content/config/site.json', site);
write('content/config/contact.json', {
  enabled: false,
  endpoint: null,
  method: 'POST',
  timeout: 10000,
});
write('content/config/search.json', {
  weights: { exact: 20, title: 15, author: 12, tags: 8, description: 4 },
});
write('content/organizations/upm.json', {
  ...base(
    'upm',
    bi(site.university, site.university),
    bi('Technical University of Madrid', 'Universidad Politécnica de Madrid'),
    'index.php/en/',
  ),
  url: 'https://www.upm.es',
  photo: '/branding/upm.jpg',
});
write(
  'content/config/navigation.json',
  [
    ['', 'Home', 'Inicio'],
    ['about', 'About', 'El grupo'],
    ['research', 'Research', 'Investigación'],
    ['people', 'People', 'Equipo'],
    ['publications', 'Publications', 'Publicaciones'],
    ['blog', 'News', 'Actualidad'],
    ['contact', 'Contact', 'Contacto'],
  ].map(([slug, en, es]) => ({ slug, title: bi(en, es) })),
);
const pages = [
  [
    'home',
    'Knowledge connects.',
    'El conocimiento conecta.',
    'We build the methods and technologies that turn data into shared knowledge.',
    'Desarrollamos los métodos y las tecnologías que transforman los datos en conocimiento compartido.',
  ],
  [
    'about',
    'Research with a shared purpose.',
    'Investigación con un propósito compartido.',
    'We are the Ontology Engineering Group at Universidad Politécnica de Madrid. Our work connects ontologies, language, data and open science.',
    'Somos el Ontology Engineering Group de la Universidad Politécnica de Madrid. Nuestro trabajo conecta ontologías, lenguaje, datos y ciencia abierta.',
  ],
  [
    'research',
    'Exploring connected knowledge.',
    'Exploramos el conocimiento conectado.',
    'From the foundations of ontologies to the systems that put them to work. Explore our research and its connections.',
    'Desde los fundamentos de las ontologías hasta los sistemas que las ponen en práctica. Explora nuestra investigación y sus conexiones.',
  ],
  [
    'people',
    'People behind the knowledge.',
    'Personas detrás del conocimiento.',
    'Meet the researchers and faculty listed in the official OEG directory.',
    'Conoce al personal investigador y docente del directorio oficial de OEG.',
  ],
  [
    'projects',
    'Research in practice.',
    'Investigación en la práctica.',
    'A selection of projects from the OEG research archive.',
    'Una selección de proyectos del archivo de investigación de OEG.',
  ],
  [
    'publications',
    'Knowledge, published.',
    'Conocimiento publicado.',
    'Explore scientific contributions from the OEG website.',
    'Explora las contribuciones científicas recogidas en la web de OEG.',
  ],
  [
    'resources',
    'Built to be shared.',
    'Creado para compartir.',
    'Software, datasets and semantic technologies from our research.',
    'Software, conjuntos de datos y tecnologías semánticas fruto de nuestra investigación.',
  ],
  [
    'blog',
    'From the group.',
    'Desde el grupo.',
    'Research, events and institutional news from the OEG archive.',
    'Investigación, eventos y noticias institucionales del archivo de OEG.',
  ],
  [
    'join-us',
    'Bring your curiosity.',
    'Trae tu curiosidad.',
    'Explore our research and get in touch about doctoral studies, final projects and scientific collaboration.',
    'Explora nuestras líneas y contacta con el grupo para consultar sobre doctorados, trabajos de fin de estudios y colaboración científica.',
  ],
  [
    'contact',
    'Let’s connect.',
    'Conectemos.',
    'Find us at the Montegancedo campus of Universidad Politécnica de Madrid.',
    'Encuéntranos en el campus de Montegancedo de la Universidad Politécnica de Madrid.',
  ],
  [
    'search',
    'Find your connection.',
    'Encuentra tu conexión.',
    'Search research, people, publications and resources.',
    'Busca líneas de investigación, personas, publicaciones y recursos.',
  ],
  [
    'privacy',
    'Privacy.',
    'Privacidad.',
    'This static site does not use advertising cookies or analytics. Theme and language preferences are stored only in your browser.',
    'Esta web estática no utiliza cookies publicitarias ni analítica. Las preferencias de tema e idioma se guardan únicamente en tu navegador.',
  ],
];
for (const [id, en, es, de, ds] of pages)
  write(`content/pages/${id}.json`, {
    id,
    title: bi(en, es),
    description: bi(de, ds),
  });
// Only migrate dated institutional news, preserving provenance. Never assign a fabricated date.
for (const rel of files('last-news').filter((x) =>
  /403-discurso-asun|398-asun-vice|407-proyectos/.test(x),
)) {
  const { title, body, text } = doc(rel);
  const id = rel.split('/').at(-2);
  const esRel = rel.replace('/en/', '/es/');
  const es = existsSync(path.join(root, esRel)) ? doc(esRel) : null;
  const date = doc(rel)
    .$('.custPostMetadata,.createdate')
    .first()
    .text()
    .trim();
  const enbody = body
    .find('p')
    .map((_i, e) => load(e).text().trim())
    .get()
    .filter((x) => x.length > 35 && !/spambots/.test(x))
    .slice(0, 5)
    .join('\n\n');
  const esbody =
    es?.body
      .find('p')
      .map((_i, e) => load(e).text().trim())
      .get()
      .filter((x) => x.length > 35 && !/spambots/.test(x))
      .slice(0, 5)
      .join('\n\n') || enbody;
  write(`content/blog/${id}/metadata.json`, {
    ...base(
      id,
      bi(title, es?.title || title),
      bi(enbody.slice(0, 180), esbody.slice(0, 180)),
      rel,
    ),
    category: 'news',
    status: 'published',
    publishedAt: null,
    sourceDate: date || null,
    authorIds: [],
    mentionedPersonIds: match(text),
    photo: image(rel, body.find('img').first().attr('src')),
  });
  for (const [lang, txt] of [
    ['en', enbody],
    ['es', esbody],
  ])
    writeFileSync(
      `content/blog/${id}/${lang}.mdx`,
      txt.replace(/[<>{}]/g, '') + '\n',
    );
}
console.log(
  `Migrated ${people.length} faculty profiles, ${areas.length} research areas and verified historical records.`,
);
