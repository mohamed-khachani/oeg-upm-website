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
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const write = (p, d) => {
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
};
const normalise = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-—]/g, ' ')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .trim();
function doc(rel) {
  const $ = load(readFileSync(path.join(root, rel), 'utf8'));
  $('script,style,noscript').remove();
  const body = $('.custPostContent').first();
  return {
    $,
    body,
    title: $('.custPostHeader').first().text().trim(),
    text: body.text().replace(/\s+/g, ' ').trim(),
    paragraphs: body
      .find('p')
      .map((_, e) => $(e).text().replace(/\s+/g, ' ').trim())
      .get()
      .filter(
        (x) =>
          x.length > 70 &&
          !/spam bots|spambots|Despacho|Office|Laboratorio|E-mail/.test(x),
      ),
  };
}
function media(rel, src) {
  if (!src || /unknown/.test(src)) return null;
  let file = path.resolve(root, path.dirname(rel), decodeURI(src));
  if (!existsSync(file)) {
    const basename = path.basename(file);
    file = path.join(root, 'images/stories/people', basename);
    if (!existsSync(file))
      file = path.join(root, 'images/stories/logos', basename);
    if (!existsSync(file)) return null;
  }
  const output =
    '/media/' + path.basename(file).replace(/[^a-zA-Z0-9.\-_]/g, '-');
  copyFileSync(file, 'public' + output);
  return output;
}
const base = (id, title, description, source) => ({
  schemaVersion: 1,
  id,
  slug: id,
  title: bi(title, title),
  description,
  source: 'https://oeg.fi.upm.es/' + source,
  researchAreaIds: [],
  personIds: [],
  projectIds: [],
  featured: false,
});
const localizedArray = {
  type: 'object',
  properties: {
    en: { type: 'array', items: { type: 'string', minLength: 1 } },
    es: { type: 'array', items: { type: 'string', minLength: 1 } },
  },
  required: ['en', 'es'],
  additionalProperties: false,
};
for (const type of ['person', 'archived-person']) {
  let s = read(`schemas/${type}.schema.json`);
  Object.assign(s.properties, {
    directoryGroup: {
      enum: [
        'leadership',
        'faculty',
        'researchers',
        'doctoral',
        'engineering',
        'support',
      ],
    },
    biography: localizedArray,
    photoPosition: { type: 'string' },
  });
  write(`schemas/${type}.schema.json`, s);
}
for (const type of ['research', 'project']) {
  const s = read(`schemas/${type}.schema.json`);
  s.properties.body = localizedArray;
  write(`schemas/${type}.schema.json`, s);
}
const people = [
  [
    'asun',
    'teachers/asun.html',
    'leadership',
    'Full Professor · Director',
    'Catedrática · Directora',
    ['ontology-engineering', 'semantic-web'],
    'Asunción Gómez-Pérez is a Full Professor at Universidad Politécnica de Madrid and Director of the Ontology Engineering Group. Her research connects ontology engineering, knowledge representation and the Semantic Web.',
    'Asunción Gómez-Pérez es catedrática de la Universidad Politécnica de Madrid y directora del Ontology Engineering Group. Su investigación conecta la ingeniería ontológica, la representación del conocimiento y la Web Semántica.',
  ],
  [
    'ocorcho',
    'teachers/ocorcho.html',
    'leadership',
    'Full Professor · Co-director',
    'Catedrático · Codirector',
    ['ontology-engineering', 'semantic-web', 'semantic-science'],
    'Óscar Corcho is a Full Professor in Artificial Intelligence at Universidad Politécnica de Madrid and Co-director of OEG. He combines foundational and applied research in Linked Data, semantic technologies and open science.',
    'Óscar Corcho es catedrático de Inteligencia Artificial en la Universidad Politécnica de Madrid y codirector de OEG. Combina investigación básica y aplicada en Linked Data, tecnologías semánticas y ciencia abierta.',
  ],
  [
    'dgarijo',
    'teachers/dgarijo.html',
    'faculty',
    'Associate Professor',
    'Profesor Permanente Laboral',
    ['semantic-science', 'ontology-engineering'],
    'Daniel Garijo researches knowledge representation, scientific workflows and research objects at Universidad Politécnica de Madrid. His work develops methods and tools that make scientific processes easier to understand, describe and reuse.',
    'Daniel Garijo investiga en representación del conocimiento, flujos de trabajo científicos y objetos de investigación en la Universidad Politécnica de Madrid. Su trabajo desarrolla métodos y herramientas para comprender, describir y reutilizar procesos científicos.',
  ],
  [
    'mpoveda',
    'teachers/mpoveda.html',
    'faculty',
    'Associate Professor',
    'Profesora Titular de Universidad',
    ['ontology-engineering', 'semantic-web'],
    'María Poveda Villalón is an Associate Professor at Universidad Politécnica de Madrid. Her research focuses on ontology engineering, the Semantic Web and Linked Data, with particular attention to methods and tools that support ontology development and evaluation.',
    'María Poveda Villalón es profesora titular en la Universidad Politécnica de Madrid. Investiga en ingeniería ontológica, Web Semántica y datos enlazados, con especial atención a los métodos y herramientas de desarrollo y evaluación de ontologías.',
  ],
  [
    'rgarcia',
    'teachers/rgarcia.html',
    'faculty',
    'Full Professor',
    'Catedrático de Universidad',
    ['ontology-engineering', 'data-integration'],
    'Raúl García-Castro is a Full Professor at Universidad Politécnica de Madrid. His research focuses on benchmarking semantic technologies, ontology engineering and application integration, connecting software engineering with the evaluation of interoperable systems.',
    'Raúl García-Castro es catedrático de la Universidad Politécnica de Madrid. Investiga en evaluación comparativa de tecnologías semánticas, ingeniería ontológica e integración de aplicaciones, conectando la ingeniería del software con la evaluación de sistemas interoperables.',
  ],
  [
    'emontiel',
    'teachers/emontiel.html',
    'faculty',
    'Associate Professor',
    'Profesora Titular de Universidad',
    ['natural-language'],
    'Elena Montiel-Ponsoda works at the intersection of applied linguistics and knowledge engineering. Her research addresses multilingual knowledge representation, linguistic resources and the relationship between human language and ontologies.',
    'Elena Montiel-Ponsoda trabaja en la intersección entre lingüística aplicada e ingeniería del conocimiento. Su investigación aborda la representación multilingüe del conocimiento, los recursos lingüísticos y la relación entre el lenguaje humano y las ontologías.',
  ],
  [
    'marianorico',
    'teachers/mrico.html',
    'faculty',
    'Associate Professor',
    'Profesor Titular de Universidad',
    ['semantic-web'],
    'Mariano Rico combines a background in fundamental physics and computer engineering with research in semantic technologies. His work includes the Spanish chapter of DBpedia and the publication and use of open, structured knowledge.',
    'Mariano Rico combina su formación en Física Fundamental e Ingeniería Informática con la investigación en tecnologías semánticas. Su actividad incluye el capítulo español de DBpedia y la publicación y utilización de conocimiento abierto y estructurado.',
  ],
  [
    'acimmino',
    'teachers/acimmino.html',
    'faculty',
    'Associate Professor',
    'Profesor Permanente Laboral',
    ['semantic-web', 'data-integration'],
    'Andrea Cimmino is a faculty member at Universidad Politécnica de Madrid. His research studies data interlinking using genetic programming and semantic interoperability, with the aim of connecting information across heterogeneous sources.',
    'Andrea Cimmino es profesor de la Universidad Politécnica de Madrid. Investiga en enlazado de datos mediante programación genética e interoperabilidad semántica, con el objetivo de conectar información procedente de fuentes heterogéneas.',
  ],
  [
    'cbadenes',
    'teachers/cbadenes.html',
    'faculty',
    'Associate Professor',
    'Profesor Permanente Laboral',
    ['natural-language', 'data-integration'],
    'Carlos Badenes-Olmedo is a faculty member at Universidad Politécnica de Madrid. His background brings together software architecture, large-scale real-time data and machine-to-machine communications, alongside research in knowledge extraction and text analysis.',
    'Carlos Badenes-Olmedo es profesor de la Universidad Politécnica de Madrid. Su trayectoria reúne arquitectura de software, datos masivos en tiempo real y comunicaciones máquina a máquina, junto con investigación en extracción de conocimiento y análisis de textos.',
  ],
  [
    'eamador',
    'teachers/eamador.html',
    'faculty',
    'Assistant Professor',
    'Profesora Ayudante Doctora',
    ['data-integration', 'semantic-web'],
    'Elvira Amador Domínguez is an Assistant Professor at Universidad Politécnica de Madrid. Her work studies and applies machine learning techniques, bringing together a background in computer vision, artificial intelligence and data science education.',
    'Elvira Amador Domínguez es profesora ayudante doctora en la Universidad Politécnica de Madrid. Su trabajo estudia y aplica técnicas de aprendizaje automático, con una trayectoria que reúne visión por computador, inteligencia artificial y enseñanza de ciencia de datos.',
  ],
  [
    'jarenas',
    'teachers/jarenas.html',
    'faculty',
    'Assistant Professor',
    'Profesor Ayudante',
    ['semantic-web', 'data-integration'],
    'Julián Arenas Guerrero researches knowledge graphs, data integration and the Semantic Web. He earned his PhD in Computer Science at Universidad Politécnica de Madrid in 2025 and brings previous experience as a data scientist.',
    'Julián Arenas Guerrero investiga en grafos de conocimiento, integración de datos y Web Semántica. Es doctor en Informática por la Universidad Politécnica de Madrid desde 2025 y cuenta con experiencia previa como científico de datos.',
  ],
  [
    'lmvilches',
    'teachers/lmvilches.html',
    'faculty',
    'Associate Professor',
    'Profesor Permanente Laboral',
    ['semantic-web', 'data-integration'],
    'Luis Manuel Vilches Blázquez is a faculty member at the School of Surveying, Geodesy and Cartography of Universidad Politécnica de Madrid. His research interests focus on semantic conflation and the integration of geospatial information.',
    'Luis Manuel Vilches Blázquez es profesor en la Escuela Técnica Superior de Ingenieros en Topografía, Geodesia y Cartografía de la Universidad Politécnica de Madrid. Sus intereses de investigación se centran en la conflación semántica y la integración de información geoespacial.',
  ],
  [
    'pcalleja',
    'teachers/pcalleja.html',
    'faculty',
    'Associate Professor',
    'Profesor Permanente Laboral',
    ['natural-language'],
    'Pablo Calleja researches natural language processing and mappings between medical terminologies. His background in software development and computer engineering supports the use of semantic technologies to connect specialist language and structured knowledge.',
    'Pablo Calleja investiga en procesamiento del lenguaje natural y correspondencias entre terminologías médicas. Su experiencia en desarrollo de software e ingeniería informática apoya el uso de tecnologías semánticas para conectar lenguaje especializado y conocimiento estructurado.',
  ],
  [
    'pmchozas',
    'teachers/pmartin.html',
    'faculty',
    'Assistant Professor',
    'Profesora Ayudante Doctora',
    ['natural-language', 'semantic-web'],
    'Patricia Martín Chozas works on Linguistic Linked Data at Universidad Politécnica de Madrid. With a background in English and German translation, localisation and translation technologies, her research connects multilingual language resources with the Web of Data.',
    'Patricia Martín Chozas trabaja en Datos Lingüísticos Enlazados en la Universidad Politécnica de Madrid. Su formación en traducción de inglés y alemán, localización y tecnologías de la traducción conecta los recursos lingüísticos multilingües con la Web de Datos.',
  ],
  [
    'dconde',
    'phdstudents/dconde.html',
    'doctoral',
    'Doctoral Researcher',
    'Investigador predoctoral',
    ['natural-language', 'data-integration'],
    'Diego Conde Herreros is a doctoral researcher in OEG. His work focuses on natural language processing and data integration using semantic technologies, building on his Computer Science degree and Master’s in Artificial Intelligence at UPM.',
    'Diego Conde Herreros es investigador predoctoral en OEG. Su trabajo se centra en el procesamiento del lenguaje natural y la integración de datos mediante tecnologías semánticas, tras estudiar Ingeniería Informática y el Máster en Inteligencia Artificial en la UPM.',
  ],
  [
    'idiab',
    'phdstudents/idiab.html',
    'doctoral',
    'Doctoral Researcher',
    'Investigador predoctoral',
    ['natural-language', 'ontology-engineering'],
    'Isam Diab Lozano researches cognitive accessibility and computational linguistics. His background in Hispanic Philology and Cognitive Science and Language informs work on Easy-to-Read methods and natural language understanding.',
    'Isam Diab Lozano investiga en accesibilidad cognitiva y lingüística computacional. Su formación en Filología Hispánica y Ciencia Cognitiva y Lenguaje contribuye a su trabajo sobre metodología de Lectura Fácil y comprensión del lenguaje natural.',
  ],
  [
    'iguillen',
    'phdstudents/iguillen.html',
    'doctoral',
    'Doctoral Researcher',
    'Investigador predoctoral',
    ['semantic-web', 'data-integration'],
    'Ibai Guillén Pacho is a doctoral researcher in OEG. He studied Computer Science and Digital Business Transformation at Universidad de Deusto and Artificial Intelligence at UPM, with previous research experience in open data auditing at MORElab.',
    'Ibai Guillén Pacho es investigador predoctoral en OEG. Estudió Ingeniería Informática y Transformación Digital de la Empresa en la Universidad de Deusto e Inteligencia Artificial en la UPM, con experiencia investigadora previa en auditoría de datos abiertos en MORElab.',
  ],
  [
    'lsanchez',
    'phdstudents/lsanchez.html',
    'doctoral',
    'Doctoral Researcher',
    'Investigadora predoctoral',
    ['natural-language', 'semantic-web'],
    'Lucía Sánchez González brings together biochemistry, bioinformatics and computational biology. Her work in OEG includes the semantic annotation of Spanish clinical texts and research on the governance of data.',
    'Lucía Sánchez González combina formación en bioquímica, bioinformática y biología computacional. Su trabajo en OEG incluye la anotación semántica de textos clínicos en español y la investigación sobre gobernanza de datos.',
  ],
  [
    'eguardia',
    'phdstudents/egonzalez.html',
    'engineering',
    'Research Software Engineer',
    'Ingeniero de software',
    ['semantic-science', 'semantic-web'],
    'Esteban González Guardia is a software engineer whose work connects research platforms and citizen science. He has participated in GLORIA, an open network of robotic telescopes, and in the STARS4ALL initiative on light pollution.',
    'Esteban González Guardia es ingeniero de software y trabaja en plataformas de investigación y ciencia ciudadana. Ha participado en GLORIA, una red abierta de telescopios robóticos, y en la iniciativa STARS4ALL sobre contaminación lumínica.',
  ],
  [
    'croveri',
    'phdstudents/croveri.html',
    'support',
    'Project Coordination',
    'Coordinación de proyectos',
    [],
    'Camilla Roveri works with the AI4Gov project and the ecosystem of artificial intelligence for public services. Her background combines international cooperation and sustainable development with international affairs and diplomacy.',
    'Camilla Roveri trabaja en el proyecto AI4Gov y en el ecosistema de inteligencia artificial para los servicios públicos. Su formación combina cooperación internacional y desarrollo sostenible con ciencias internacionales y diplomacia.',
  ],
  [
    'ralcazar',
    'helpers/ralcazar.html',
    'support',
    'Technical Support',
    'Soporte técnico',
    [],
    'Raúl Álcazar Valdaracete supports the computing infrastructure behind OEG’s research. His responsibilities include systems administration, project servers and technical support for the group, drawing on previous experience in enterprise infrastructure.',
    'Raúl Álcazar Valdaracete da soporte a la infraestructura informática que sostiene la investigación de OEG. Se ocupa de la administración de sistemas, servidores de proyectos y asistencia técnica al grupo, con experiencia previa en infraestructura empresarial.',
  ],
  [
    'jarg',
    '../en/phd/54-jarg/index.html',
    'researchers',
    'Postdoctoral Researcher',
    'Investigador posdoctoral',
    ['natural-language'],
    'José Ángel Ramos Gargantilla combines research in artificial intelligence with the organisation of scientific events. His work at OEG has included international conferences, summer schools and the coordination of the group’s academic activities.',
    'José Ángel Ramos Gargantilla combina investigación en inteligencia artificial con la organización de eventos científicos. Su actividad en OEG incluye conferencias internacionales, escuelas de verano y coordinación de actividades académicas del grupo.',
  ],
];
const existingNames = {
  asun: 'Asunción Gómez-Pérez',
  ocorcho: 'Óscar Corcho',
  dgarijo: 'Daniel Garijo',
  mpoveda: 'María Poveda Villalón',
  rgarcia: 'Raúl García-Castro',
  emontiel: 'Elena Montiel-Ponsoda',
  marianorico: 'Mariano Rico',
  jarg: 'José Ángel Ramos Gargantilla',
};
for (const [id, rel, group, enrole, esrole, areas, en, es] of people) {
  const source = rel.startsWith('../en/')
    ? 'index.php/en/' + rel.slice(6)
    : 'index.php/es/' + rel;
  const d = doc(source);
  const file = `content/people/active/${id}.json`;
  const e = existsSync(file)
    ? read(file)
    : {
        ...base(id, existingNames[id] || d.title, bi(en, es), source),
        roles: [],
        photo: null,
        affiliationId: 'upm',
        snapshot: true,
      };
  e.title = bi(existingNames[id] || d.title, existingNames[id] || d.title);
  e.description = bi(en, es);
  e.directoryGroup = group;
  e.roles = [bi(enrole, esrole)];
  e.source = 'https://oeg.fi.upm.es/' + source;
  e.researchAreaIds = [...new Set([...e.researchAreaIds, ...areas])];
  e.photo = media(source, d.body.find('img').first().attr('src')) || e.photo;
  e.photoPosition = '50% 25%';
  e.biography = bi([en], [es]);
  e.links = e.links || {};
  d.body.find('a[href]').each((_, a) => {
    const u = d.$(a).attr('href');
    const label = d.$(a).text().trim();
    if (!u?.startsWith('http')) return;
    if (/scholar.google/.test(u)) e.links.googleScholar = u;
    else if (/dblp/.test(u)) e.links.dblp = u;
    else if (/orcid.org/.test(u)) e.links.orcid = u;
    else if (/linkedin.com/.test(u)) e.links.linkedin = u;
    else if (/github.com/.test(u)) e.links.github = u;
    else if (
      /personal|personal page|página personal|garcia-castro|sites.google.com\/site\/marianorico|about.me\/cbadenes/.test(
        label + ' ' + u,
      )
    )
      e.links.website = u;
  });
  const office = d.text.match(/(?:Despacho|Office|Laboratorio)\s+([0-9]+)/);
  if (office) e.office = office[1];
  write(file, e);
}
// Retain the remaining established faculty and give all directory records a stable group.
for (const f of readdirSync('content/people/active')) {
  const p = 'content/people/active/' + f,
    e = read(p);
  if (!e.directoryGroup) e.directoryGroup = 'faculty';
  if (!e.biography) e.biography = bi([e.description.en], [e.description.es]);
  if (!e.links) e.links = {};
  write(p, e);
}
// Authenticated links are copied from personal / institutional profiles, never constructed from names.
const verifiedLinks = {
  dgarijo: {
    website: 'https://dgarijo.com/',
    github: 'https://github.com/dgarijo/',
    googleScholar: 'https://scholar.google.es/citations?user=meb5L6oAAAAJ',
    orcid: 'https://orcid.org/0000-0003-0454-7145',
    dblp: 'https://dblp.uni-trier.de/pers/hd/g/Garijo:Daniel.html',
    linkedin: 'https://es.linkedin.com/pub/daniel-garijo/7/b17/a77',
  },
  mpoveda: {
    website: 'https://mariapoveda.github.io/',
    linkedin: 'https://www.linkedin.com/in/mpovedavillalon',
  },
  ocorcho: {
    orcid: 'https://orcid.org/0000-0002-9260-0753',
    googleScholar: 'https://scholar.google.es/citations?user=TzubuoF0OCwC',
    linkedin: 'https://www.linkedin.com/in/ocorcho/',
  },
  asun: {
    googleScholar:
      'https://scholar.google.es/citations?user=5xmvwXQAAAAJ&hl=es',
  },
};
for (const [id, links] of Object.entries(verifiedLinks)) {
  const file = `content/people/active/${id}.json`,
    e = read(file);
  e.links = { ...e.links, ...links };
  if (id === 'dgarijo' && existsSync('public/media/dgarijo-portrait.jpg'))
    e.photo = '/media/dgarijo-portrait.jpg';
  write(file, e);
}
// A higher-resolution authentic portrait from OEG's own event materials.
copyFileSync(
  path.join(root, 'images/stories/events/asun_foto.jpg'),
  'public/media/asun-portrait.jpg',
);
{
  const f = 'content/people/active/asun.json',
    e = read(f);
  e.photo = '/media/asun-portrait.jpg';
  e.photoPosition = '50% 35%';
  write(f, e);
}
const researchText = {
  'ontology-engineering': {
    body: bi(
      [
        'An ontology makes the concepts of a domain and the relationships between them explicit. This shared model gives people and software a common reference for describing information, interpreting data and checking that they are using the same concepts. Its value lies in the agreement it supports, as much as in its formal representation.',
        'Our research considers the complete ontology development lifecycle: understanding the domain, defining requirements, selecting and reusing existing vocabularies, modelling concepts and relationships, and evaluating the result. Methodological guidance and software support help turn these steps into a process that can be documented, reviewed and maintained.',
        'This work connects formal foundations with practical engineering. Competency questions clarify what a model should be able to express; evaluation identifies design pitfalls and inconsistent assumptions; documentation and governance make it easier for a community to adopt and evolve the model. The resulting ontologies support interoperable systems across research and application domains.',
      ],
      [
        'Una ontología hace explícitos los conceptos de un dominio y las relaciones que existen entre ellos. Este modelo compartido proporciona a las personas y al software una referencia común para describir información, interpretar datos y comprobar que utilizan los mismos conceptos. Su valor está tanto en el acuerdo que facilita como en su representación formal.',
        'Nuestra investigación contempla el ciclo completo de desarrollo de una ontología: comprender el dominio, definir requisitos, seleccionar y reutilizar vocabularios existentes, modelar conceptos y relaciones y evaluar el resultado. Las guías metodológicas y el soporte tecnológico ayudan a convertir estas tareas en un proceso documentable, revisable y mantenible.',
        'Este trabajo conecta los fundamentos formales con la práctica de la ingeniería. Las preguntas de competencia aclaran lo que debe expresar un modelo; la evaluación identifica errores de diseño y supuestos inconsistentes; la documentación y la gobernanza facilitan su adopción y evolución por una comunidad. Las ontologías resultantes favorecen la interoperabilidad entre sistemas y dominios de aplicación.',
      ],
    ),
    objectives: bi(
      [
        'Develop reusable methods for creating and maintaining ontology networks.',
        'Support ontology evaluation, documentation and quality assurance.',
        'Connect ontology requirements with practical semantic applications.',
      ],
      [
        'Desarrollar métodos reutilizables para crear y mantener redes de ontologías.',
        'Facilitar la evaluación, documentación y garantía de calidad de las ontologías.',
        'Conectar los requisitos de las ontologías con aplicaciones semánticas.',
      ],
    ),
    topics: bi(
      [
        'Ontology development methodologies',
        'Ontology reuse and modularity',
        'Evaluation and quality',
        'Knowledge representation',
        'Vocabulary documentation',
      ],
      [
        'Metodologías de desarrollo de ontologías',
        'Reutilización y modularidad',
        'Evaluación y calidad',
        'Representación del conocimiento',
        'Documentación de vocabularios',
      ],
    ),
  },
  'semantic-web': {
    body: bi(
      [
        'The Web of Data extends the links between documents to the things those documents describe. People, places, organisations and scientific concepts can be identified, described and connected through shared standards. Knowledge graphs bring those descriptions together so that relationships can be explored across the boundaries of individual datasets.',
        'We study the methods and technologies needed to publish, connect and use this knowledge. The research spans the transformation of source data into RDF, the use of ontologies to provide shared meaning, and the development of applications that query and combine distributed information. Open standards make those systems easier to integrate and their information easier to reuse.',
        'A meaningful connection also needs context. Provenance, interpretation and the choice of vocabulary influence how a graph can be used. Our work therefore brings together foundational research, engineering tools and applications in domains such as geospatial information, public data and cultural knowledge.',
      ],
      [
        'La Web de Datos amplía los enlaces entre documentos a las entidades que esos documentos describen. Personas, lugares, organizaciones y conceptos científicos pueden identificarse, describirse y conectarse mediante estándares compartidos. Los grafos de conocimiento reúnen esas descripciones para explorar relaciones más allá de los límites de un conjunto de datos.',
        'Estudiamos los métodos y las tecnologías necesarios para publicar, conectar y utilizar este conocimiento. La investigación abarca la transformación de fuentes de datos a RDF, el uso de ontologías para compartir significado y el desarrollo de aplicaciones capaces de consultar y combinar información distribuida. Los estándares abiertos facilitan la integración de los sistemas y la reutilización de sus datos.',
        'Una conexión útil también necesita contexto. La procedencia, la interpretación y la elección de vocabulario determinan cómo puede utilizarse un grafo. Por eso nuestro trabajo combina fundamentos, herramientas de ingeniería y aplicaciones en ámbitos como la información geoespacial, los datos públicos y el conocimiento cultural.',
      ],
    ),
    objectives: bi(
      [
        'Connect heterogeneous information through shared identifiers and vocabularies.',
        'Develop methods for publishing and exploiting knowledge graphs.',
        'Build reusable semantic data technologies and applications.',
      ],
      [
        'Conectar información heterogénea mediante identificadores y vocabularios compartidos.',
        'Desarrollar métodos de publicación y explotación de grafos de conocimiento.',
        'Construir tecnologías y aplicaciones semánticas reutilizables.',
      ],
    ),
    topics: bi(
      [
        'Knowledge graph construction',
        'Linked Open Data',
        'RDF and SPARQL',
        'Semantic interoperability',
        'Geospatial and public data',
      ],
      [
        'Construcción de grafos de conocimiento',
        'Datos abiertos enlazados',
        'RDF y SPARQL',
        'Interoperabilidad semántica',
        'Datos geoespaciales y públicos',
      ],
    ),
  },
  'natural-language': {
    body: bi(
      [
        'Language is the bridge between the way people describe a domain and the way a computer represents it. Terminology, documents and multilingual resources contain valuable knowledge, but their meaning depends on context, specialist usage and the language in which they are expressed.',
        'Our research connects natural language processing with ontologies and linked linguistic data. We investigate how knowledge can be extracted from text, how linguistic information can enrich conceptual models, and how terminology and resources can be connected across languages. Ontology localisation is a central challenge: a domain model should remain coherent while becoming useful to different linguistic and cultural communities.',
        'The work brings together linguistics and computer science, with applications in specialist terminology, information access and the analysis of domain-specific texts. It also examines how language technologies and knowledge representation can support clearer, more accessible information.',
      ],
      [
        'El lenguaje conecta la forma en que las personas describen un dominio con la manera en que lo representa un ordenador. La terminología, los documentos y los recursos multilingües contienen conocimiento valioso, pero su significado depende del contexto, del uso especializado y del idioma en que se expresan.',
        'Nuestra investigación relaciona el procesamiento del lenguaje natural con las ontologías y los datos lingüísticos enlazados. Estudiamos cómo extraer conocimiento de los textos, cómo enriquecer modelos conceptuales con información lingüística y cómo conectar terminologías y recursos entre idiomas. La localización de ontologías plantea un reto central: mantener la coherencia de un modelo de dominio y hacerlo útil para distintas comunidades lingüísticas y culturales.',
        'El trabajo reúne lingüística e informática, con aplicaciones en terminología especializada, acceso a la información y análisis de textos de dominio. También estudia cómo las tecnologías del lenguaje y la representación del conocimiento pueden contribuir a una información más clara y accesible.',
      ],
    ),
    objectives: bi(
      [
        'Connect linguistic resources, terminology and conceptual models.',
        'Support multilingual access to structured knowledge.',
        'Extract and represent information from specialist texts.',
      ],
      [
        'Conectar recursos lingüísticos, terminologías y modelos conceptuales.',
        'Facilitar el acceso multilingüe al conocimiento estructurado.',
        'Extraer y representar información de textos especializados.',
      ],
    ),
    topics: bi(
      [
        'Linguistic Linked Data',
        'Multilingual ontologies',
        'Terminology and localisation',
        'Information extraction',
        'Accessible language',
      ],
      [
        'Datos lingüísticos enlazados',
        'Ontologías multilingües',
        'Terminología y localización',
        'Extracción de información',
        'Lenguaje accesible',
      ],
    ),
  },
  'semantic-science': {
    body: bi(
      [
        'Scientific knowledge is built from more than the final publication. Data, software, workflows, methods and the relationships between them are essential for understanding how a result was obtained and how it can be reused. Making those research objects explicit is a foundation for more open and connected science.',
        'We investigate semantic approaches to describe scientific resources, capture their provenance and connect the steps of an experiment or analysis. Shared representations help researchers discover relevant material, interpret its context and understand the dependencies of a scientific process. Workflow descriptions and research objects provide a way to preserve that context alongside the result.',
        'This line connects knowledge engineering with data-intensive research and open science. The emphasis is on reusable descriptions, interoperable infrastructure and the practical needs of scientific communities: finding data, understanding methods and building on previous work without losing its meaning.',
      ],
      [
        'El conocimiento científico no se limita a la publicación final. Los datos, el software, los flujos de trabajo, los métodos y las relaciones entre ellos resultan esenciales para comprender cómo se obtuvo un resultado y cómo puede reutilizarse. Hacer explícitos estos objetos de investigación es una base para una ciencia más abierta y conectada.',
        'Investigamos enfoques semánticos para describir recursos científicos, registrar su procedencia y conectar las etapas de un experimento o análisis. Las representaciones compartidas permiten descubrir materiales relevantes, interpretar su contexto y comprender las dependencias de un proceso científico. Las descripciones de flujos de trabajo y los objetos de investigación ayudan a conservar ese contexto junto al resultado.',
        'Esta línea relaciona la ingeniería del conocimiento con la investigación intensiva en datos y la ciencia abierta. Se centra en descripciones reutilizables, infraestructuras interoperables y necesidades reales de las comunidades científicas: encontrar datos, entender métodos y continuar trabajos previos sin perder su significado.',
      ],
    ),
    objectives: bi(
      [
        'Represent scientific workflows, methods and research objects.',
        'Preserve provenance and the context of scientific results.',
        'Support discovery, interoperability and reuse in open science.',
      ],
      [
        'Representar flujos de trabajo, métodos y objetos de investigación.',
        'Conservar la procedencia y el contexto de los resultados científicos.',
        'Facilitar descubrimiento, interoperabilidad y reutilización en ciencia abierta.',
      ],
    ),
    topics: bi(
      [
        'Scientific workflows',
        'Research objects',
        'Provenance',
        'Reproducibility',
        'Open science infrastructure',
      ],
      [
        'Flujos de trabajo científicos',
        'Objetos de investigación',
        'Procedencia',
        'Reproducibilidad',
        'Infraestructura de ciencia abierta',
      ],
    ),
  },
  'data-integration': {
    body: bi(
      [
        'Useful information rarely lives in a single system. Databases, sensors, web services and data streams describe overlapping parts of the world using different structures and vocabularies. Combining them requires more than a technical connection: their meaning and the relationships between their concepts must also be aligned.',
        'Our research investigates semantic methods for accessing and integrating heterogeneous data. Mappings connect source structures with shared models, making it possible to query information through a common representation. This includes approaches that transform data into RDF as well as virtual access techniques that interpret queries over the original sources.',
        'The Internet of Things adds scale, diversity and time to this challenge. Sensor observations and connected devices produce changing information that must be interpreted alongside more stable data. Semantic descriptions support the integration of these sources and the development of applications that use their context, rather than treating each system as an isolated island.',
      ],
      [
        'La información útil rara vez reside en un único sistema. Las bases de datos, los sensores, los servicios web y los flujos de datos describen partes de una misma realidad mediante estructuras y vocabularios diferentes. Combinarlos exige algo más que una conexión técnica: también deben alinearse el significado y las relaciones entre sus conceptos.',
        'Nuestra investigación estudia métodos semánticos para acceder a datos heterogéneos e integrarlos. Los mapeos conectan las estructuras originales con modelos compartidos y permiten consultar la información mediante una representación común. Este trabajo incluye tanto la transformación a RDF como el acceso virtual, que interpreta las consultas sobre las fuentes originales.',
        'El Internet de las Cosas añade escala, diversidad y tiempo a este reto. Las observaciones de sensores y los dispositivos conectados generan información cambiante que debe interpretarse junto a datos más estables. Las descripciones semánticas facilitan la integración de esas fuentes y la creación de aplicaciones que aprovechan su contexto, en lugar de tratar cada sistema como una isla.',
      ],
    ),
    objectives: bi(
      [
        'Integrate heterogeneous sources through semantic mappings.',
        'Develop efficient access to relational, streaming and sensor data.',
        'Support interoperability across connected systems and IoT ecosystems.',
      ],
      [
        'Integrar fuentes heterogéneas mediante mapeos semánticos.',
        'Desarrollar acceso eficiente a datos relacionales, flujos y sensores.',
        'Facilitar la interoperabilidad entre sistemas conectados y ecosistemas IoT.',
      ],
    ),
    topics: bi(
      [
        'Ontology-based data access',
        'Semantic mappings',
        'Virtual knowledge graphs',
        'Sensor data and streams',
        'IoT interoperability',
      ],
      [
        'Acceso a datos basado en ontologías',
        'Mapeos semánticos',
        'Grafos de conocimiento virtuales',
        'Datos y flujos de sensores',
        'Interoperabilidad IoT',
      ],
    ),
  },
};
for (const [id, fields] of Object.entries(researchText)) {
  const f = `content/research/${id}.json`,
    e = read(f);
  Object.assign(e, fields);
  const all = readdirSync('content/people/active').map((n) =>
    read('content/people/active/' + n),
  );
  e.personIds = [
    ...new Set([
      ...e.personIds,
      ...all.filter((p) => p.researchAreaIds.includes(id)).map((p) => p.id),
    ]),
  ];
  write(f, e);
}
const projects = [
  [
    'neon',
    'completedprojects/8-neon/index.html',
    'ontology-engineering',
    'Methodologies and tools for the lifecycle of networked ontologies.',
    'Metodologías y herramientas para el ciclo de vida de redes de ontologías.',
    'The NeOn project developed methodological and technological support for semantic applications that use networks of ontologies. Its work considered how models can be built, reused and managed in an open, distributed environment.',
    'El proyecto NeOn desarrolló soporte metodológico y tecnológico para aplicaciones semánticas basadas en redes de ontologías. Abordó la construcción, reutilización y gestión de modelos en entornos abiertos y distribuidos.',
  ],
  [
    'wf4ever',
    'completedprojects/136-wf4ever/index.html',
    'semantic-science',
    'Preserving scientific workflows and the context of research results.',
    'Preservación de flujos de trabajo científicos y del contexto de los resultados de investigación.',
    'Wf4Ever explored the preservation, retrieval and reuse of scientific workflows. It treated workflows and their associated data, methods and descriptions as complex research objects whose relationships need to remain understandable over time.',
    'Wf4Ever estudió la preservación, recuperación y reutilización de flujos de trabajo científicos. Consideró los flujos y sus datos, métodos y descripciones como objetos de investigación complejos cuyas relaciones deben seguir siendo comprensibles a lo largo del tiempo.',
  ],
  [
    'monnet',
    'completedprojects/69-monnet/index.html',
    'natural-language',
    'Multilingual ontologies for access to knowledge across language barriers.',
    'Ontologías multilingües para acceder al conocimiento más allá de las barreras del idioma.',
    'MONNET investigated how ontologies and linguistic information can support integrated access to multilingual knowledge. The project addressed ontology localisation and the connection between conceptual models and the languages used by different communities.',
    'MONNET investigó cómo las ontologías y la información lingüística facilitan el acceso integrado al conocimiento multilingüe. El proyecto abordó la localización de ontologías y la conexión entre los modelos conceptuales y los idiomas de distintas comunidades.',
  ],
  [
    'stars4all',
    'activeprojects/504-stars4all/index.html',
    'semantic-web',
    'Citizen science and collective awareness for the protection of dark skies.',
    'Ciencia ciudadana y conciencia colectiva para proteger los cielos oscuros.',
    'STARS4ALL connected citizens, communities and researchers around the effects of artificial light at night. Its activities encouraged people to understand light pollution and take part in initiatives that preserve the darkness of the night sky.',
    'STARS4ALL conectó a ciudadanía, comunidades e investigadores en torno a los efectos de la iluminación artificial nocturna. Sus actividades promovieron la comprensión de la contaminación lumínica y la participación en iniciativas para preservar la oscuridad del cielo nocturno.',
  ],
  [
    'slidewiki',
    'activeprojects/500-slidewiki/index.html',
    'semantic-web',
    'Open and collaborative creation of structured educational content.',
    'Creación abierta y colaborativa de contenidos educativos estructurados.',
    'SlideWiki applies collaborative authoring to educational material. Slides, diagrams, assessments and course structures can be created, revised and organised by a community, making it easier to share and adapt learning resources.',
    'SlideWiki aplica la creación colaborativa a los materiales educativos. Una comunidad puede crear, revisar y organizar presentaciones, diagramas, evaluaciones y estructuras de cursos para compartir y adaptar recursos de aprendizaje.',
  ],
  [
    'vicinity',
    'activeprojects/505-vicinity/index.html',
    'data-integration',
    'Semantic interoperability between Internet of Things platforms.',
    'Interoperabilidad semántica entre plataformas del Internet de las Cosas.',
    'VICINITY addressed the fragmentation of IoT systems across disciplines, vendors and standards. Its research sought ways to connect isolated ecosystems while supporting the exchange and interpretation of information across their boundaries.',
    'VICINITY abordó la fragmentación de los sistemas IoT entre disciplinas, proveedores y estándares. Estudió formas de conectar ecosistemas aislados y facilitar el intercambio y la interpretación de información entre ellos.',
  ],
  [
    'mobileage',
    'activeprojects/501-mobileage/index.html',
    'semantic-web',
    'Open public data and usable mobile services for older people.',
    'Datos públicos abiertos y servicios móviles usables para personas mayores.',
    'MobileAge explored how mobile applications and open government data can help older people use digital public services. The project connected technological development with inclusion and participation in civic life.',
    'MobileAge estudió cómo las aplicaciones móviles y los datos abiertos de las administraciones ayudan a las personas mayores a utilizar los servicios públicos digitales. El proyecto relacionó el desarrollo tecnológico con la inclusión y la participación ciudadana.',
  ],
  [
    'clarity',
    'activeprojects/502-clarity/index.html',
    'semantic-web',
    'Trust, transparency and efficiency in open digital government.',
    'Confianza, transparencia y eficiencia en el gobierno digital abierto.',
    'CLARITY supported work on open eGovernment in European Union member states. Its focus was on understanding how digital government initiatives can improve trust, transparency and efficiency in public services.',
    'CLARITY apoyó iniciativas de gobierno electrónico abierto en los estados miembros de la Unión Europea. Se centró en comprender cómo estas iniciativas pueden mejorar la confianza, la transparencia y la eficiencia de los servicios públicos.',
  ],
  [
    'oasis',
    'activeprojects/506-oasis/index.html',
    'semantic-web',
    'Opening and reusing public data for urban services.',
    'Apertura y reutilización de datos públicos para servicios urbanos.',
    'CEF-OASIS brought together organisations in Belgium and Spain to work on the opening and reuse of data. OEG participated alongside the Consorcio Regional de Transportes de Madrid, connecting semantic technologies with public information and urban applications.',
    'CEF-OASIS reunió a organizaciones de Bélgica y España para trabajar en la apertura y reutilización de datos. OEG participó junto al Consorcio Regional de Transportes de Madrid, conectando tecnologías semánticas, información pública y aplicaciones urbanas.',
  ],
  [
    'transformingtransport',
    'activeprojects/508-transformingtransport/index.html',
    'data-integration',
    'Big Data methods for mobility, transport and logistics.',
    'Métodos de Big Data para movilidad, transporte y logística.',
    'TransformingTransport investigated the use of Big Data in transport and logistics. It brought together transport, logistics and information technology stakeholders to explore how large and diverse data sources can inform a sector with substantial economic and societal impact.',
    'TransformingTransport investigó la aplicación de Big Data al transporte y la logística. Reunió a actores del transporte, la logística y las tecnologías de la información para explorar el valor de fuentes de datos amplias y diversas en un sector de gran impacto económico y social.',
  ],
  [
    'theybuyforyou',
    'activeprojects/509-TBFY/index.html',
    'semantic-web',
    'Knowledge graphs and analytics for public and private procurement.',
    'Grafos de conocimiento y analítica para contratación pública y privada.',
    'TheyBuyForYou explored decision support for procurement and complex supply chains. Its work connected data and analytics with the needs of buyers, suppliers and organisations that need to interpret business transactions and purchasing information.',
    'TheyBuyForYou estudió el apoyo a la toma de decisiones en contratación y cadenas de suministro complejas. Conectó datos y analítica con las necesidades de compradores, proveedores y organizaciones que deben interpretar transacciones e información de compra.',
  ],
  [
    'hcommonk',
    'activeprojects/510-hcommonk/index.html',
    'natural-language',
    'Text analytics and semantic knowledge for the Spanish language.',
    'Analítica de textos y conocimiento semántico para el español.',
    'HcommonK worked on text analytics services for the exploitation of Spanish DBpedia. The project connected structured knowledge with the analysis of language, building on resources from the Spanish Web of Data.',
    'HcommonK trabajó en servicios de analítica de textos para la explotación de DBpedia en español. Conectó conocimiento estructurado y análisis del lenguaje a partir de recursos de la Web de Datos en español.',
  ],
  [
    'estextanalytics',
    'activeprojects/507-esTextAnalytics/index.html',
    'natural-language',
    'Text analytics services built on Spanish DBpedia.',
    'Servicios de analítica de textos basados en DBpedia en español.',
    'esTextAnalytics investigated services for the commercial use of Spanish DBpedia. Its research linked text processing with open structured knowledge, supported through the Spanish research and innovation programme and European regional development funding.',
    'esTextAnalytics investigó servicios para la explotación comercial de DBpedia en español. Relacionó el procesamiento de textos con conocimiento abierto y estructurado, con apoyo del programa estatal de investigación e innovación y financiación europea de desarrollo regional.',
  ],
  [
    'ready4smartcities',
    'completedprojects/332-ready4smartcities/index.html',
    'data-integration',
    'Semantic interoperability for energy-aware smart cities.',
    'Interoperabilidad semántica para ciudades inteligentes eficientes energéticamente.',
    'READY4SmartCities investigated the adoption of ICT and semantic technologies in energy systems. It focused on awareness and interoperability as foundations for reducing energy consumption and carbon emissions at the level of smart city communities.',
    'READY4SmartCities estudió la adopción de tecnologías TIC y semánticas en sistemas energéticos. Se centró en la concienciación y la interoperabilidad como bases para reducir consumo energético y emisiones en comunidades de ciudades inteligentes.',
  ],
  [
    'lider',
    'completedprojects/336-lider/index.html',
    'natural-language',
    'A Linguistic Linked Data cloud for multilingual content analytics.',
    'Una nube de datos lingüísticos enlazados para analítica de contenidos multilingües.',
    'LIDER investigated the foundations of a Linguistic Linked Data cloud for analysing unstructured multilingual and cross-media content. The project connected reusable language resources with the practical needs of content analytics.',
    'LIDER investigó las bases de una nube de datos lingüísticos enlazados para analizar contenidos no estructurados, multilingües y multimedia. Conectó recursos lingüísticos reutilizables con necesidades prácticas de analítica de contenidos.',
  ],
  [
    'seals',
    'completedprojects/88-seals/index.html',
    'ontology-engineering',
    'An open infrastructure for the evaluation of semantic technologies.',
    'Una infraestructura abierta para evaluar tecnologías semánticas.',
    'SEALS developed an infrastructure for the remote evaluation of semantic technologies. By supporting objective comparisons, the platform aimed to help researchers and developers understand the capabilities and behaviour of different tools.',
    'SEALS desarrolló una infraestructura de evaluación remota de tecnologías semánticas. Mediante comparaciones objetivas, la plataforma buscó ayudar a investigadores y desarrolladores a comprender las capacidades y el comportamiento de distintas herramientas.',
  ],
  [
    'planetdata',
    'completedprojects/58-planetdata/index.html',
    'data-integration',
    'A research community for publishing and making sense of data.',
    'Una comunidad de investigación para publicar datos y comprenderlos.',
    'PlanetData brought together a European research community around the publication and use of data. Its work addressed how organisations can expose information in useful ways and make sense of the increasing volume of available data.',
    'PlanetData reunió a una comunidad europea de investigación en torno a la publicación y utilización de datos. Abordó cómo las organizaciones pueden exponer información de forma útil y comprender un volumen creciente de datos disponibles.',
  ],
  [
    'doctorinventor',
    'completedprojects/329-doctorinventor/index.html',
    'natural-language',
    'Supporting scientific creativity through computational analysis.',
    'Apoyo a la creatividad científica mediante análisis computacional.',
    'Dr Inventor explored how computational technologies can complement human creativity in science. The project considered ways to support the discovery and interpretation of scientific ideas, recognising the challenges researchers face when navigating large bodies of knowledge.',
    'Dr Inventor estudió cómo las tecnologías computacionales pueden complementar la creatividad humana en la ciencia. Consideró formas de apoyar el descubrimiento y la interpretación de ideas científicas ante las dificultades de navegar grandes volúmenes de conocimiento.',
  ],
  [
    'mybigdata',
    'completedprojects/145-mybigdata/index.html',
    'data-integration',
    'Ontology-based integration of heterogeneous scientific data.',
    'Integración basada en ontologías de datos científicos heterogéneos.',
    'myBigData investigated methods and tools for integrating scientific data through ontologies. The platform considered established integration approaches alongside new types of data sources, connecting structured scientific information with a wider data landscape.',
    'myBigData investigó métodos y herramientas para integrar datos científicos mediante ontologías. Su plataforma consideró enfoques de integración consolidados junto a nuevos tipos de fuentes, conectando información científica estructurada con un ecosistema de datos más amplio.',
  ],
];
const allPeople = readdirSync('content/people/active').map((f) =>
  read('content/people/active/' + f),
);
function matchedPeople(text) {
  const n = normalise(text);
  return allPeople
    .filter(
      (p) =>
        n.includes(normalise(p.title.en)) ||
        n.includes(normalise(p.title.en).replace(/ garcia$/, '')),
    )
    .map((p) => p.id);
}
for (const [id, rel, area, en, es, bodyEn, bodyEs] of projects) {
  const source = 'index.php/en/' + rel;
  const d = doc(source);
  const file = `content/projects/${id}.json`;
  const e = existsSync(file)
    ? read(file)
    : {
        ...base(id, d.title, bi(en, es), source),
        status: rel.startsWith('completedprojects/')
          ? 'completed'
          : 'historical',
        photo: null,
      };
  e.description = bi(en, es);
  e.body = bi([bodyEn], [bodyEs]);
  e.researchAreaIds = [area];
  e.personIds = [...new Set([...e.personIds, ...matchedPeople(d.text)])];
  e.source = 'https://oeg.fi.upm.es/' + source;
  e.photo = media(source, d.body.find('img').first().attr('src')) || e.photo;
  e.objectives = bi([en], [es]);
  const external = d.body
    .find('a[href]')
    .map((_, a) => d.$(a).attr('href'))
    .get()
    .find(
      (u) =>
        /^https?:/.test(u) && !/(oeg\.fi|wikipedia|upm\.es|ec\.europa)/.test(u),
    );
  if (external) e.url = external;
  write(file, e);
}
// Academic resources verified in UPM's institutional OEG technology catalogue.
const resources = [
  [
    'widoco',
    'Widoco',
    'ontology-engineering',
    'Automatic documentation for ontologies, making vocabularies easier to publish, navigate and understand.',
    'Documentación automática de ontologías para facilitar la publicación, navegación y comprensión de vocabularios.',
    'https://github.com/dgarijo/Widoco',
    ['dgarijo'],
  ],
  [
    'ontoology',
    'OnToology',
    'ontology-engineering',
    'Continuous integration for ontology development in GitHub repositories, connecting documentation, evaluation and publishing.',
    'Integración continua para desarrollar ontologías en repositorios GitHub, conectando documentación, evaluación y publicación.',
    'https://ontoology.linkeddata.es/',
    [],
  ],
  [
    'themis',
    'Themis',
    'ontology-engineering',
    'Test-based verification of ontologies to support systematic quality assurance.',
    'Verificación de ontologías basada en pruebas para facilitar la garantía de calidad sistemática.',
    'https://themis.linkeddata.es/',
    [],
  ],
  [
    'astrea',
    'Astrea',
    'ontology-engineering',
    'Generation of SHACL shapes to support the validation of RDF data.',
    'Generación de formas SHACL para facilitar la validación de datos RDF.',
    'https://astrea.linkeddata.es/',
    [],
  ],
  [
    'helio',
    'Helio',
    'data-integration',
    'Semantic data integration from heterogeneous sources through a common knowledge representation.',
    'Integración semántica de fuentes heterogéneas mediante una representación común del conocimiento.',
    'https://helio.linkeddata.es/',
    [],
  ],
];
for (const [id, title, area, en, es, url, personIds] of resources) {
  write(`content/resources/${id}.json`, {
    ...base(id, title, bi(en, es), 'index.php/en/downloads/'),
    source: 'https://www.upm.es/recursosidi/map/ontology-engineering-group/',
    researchAreaIds: [area],
    personIds,
    type: 'software',
    url,
    photo: null,
    featured: false,
  });
}
console.log(
  `Enriched ${readdirSync('content/people/active').length} profiles, ${readdirSync('content/projects').length} projects, ${readdirSync('content/resources').length} resources and five research areas.`,
);
// Further academic links and portrait upgrades, verified on UPM / personal pages.
const lastUpdates = {
  rgarcia: {
    photo: '/media/rgarcia-portrait.jpg',
    links: {
      scopus: 'https://www.scopus.com/authid/detail.uri?authorId=13404965900',
    },
  },
  emilioserrano: {
    photo: '/media/emilio-portrait.webp',
    roles: [bi('Full Professor', 'Catedrático de Universidad')],
    links: {
      website: 'https://emilioserrano.faculty.bio/',
      orcid: 'https://orcid.org/0000-0001-7587-0703',
      googleScholar: 'https://scholar.google.com/citations?user=9qhdvD8AAAAJ',
      linkedin: 'https://www.linkedin.com/in/emilio-serrano-70789974/',
      dblp: 'https://dblp.org/pid/96/351.html',
    },
  },
  mperez: {
    links: {
      orcid: 'https://orcid.org/0000-0003-2949-3307',
      dblp: 'https://dblp.org/pid/p/MSPerezHernandez.html',
    },
  },
  vrodriguez: {
    description: bi(
      'Víctor Rodríguez Doncel is an Associate Professor at Universidad Politécnica de Madrid, working in the Ontology Engineering Group. His academic activity connects artificial intelligence with semantic technologies.',
      'Víctor Rodríguez Doncel es profesor titular de la Universidad Politécnica de Madrid e investigador del Ontology Engineering Group. Su actividad académica conecta la inteligencia artificial con las tecnologías semánticas.',
    ),
    links: { website: 'http://www.cosasbuenas.es/blog' },
  },
};
for (const [id, fields] of Object.entries(lastUpdates)) {
  const f = `content/people/active/${id}.json`,
    e = read(f);
  const { links, ...rest } = fields;
  Object.assign(e, rest);
  e.links = { ...e.links, ...links };
  if (fields.description)
    e.biography = bi([fields.description.en], [fields.description.es]);
  write(f, e);
}
for (const id of ['acimmino', 'cbadenes', 'lmvilches', 'pcalleja']) {
  const f = `content/people/active/${id}.json`,
    e = read(f);
  e.roles[0].en = 'Permanent Faculty Member';
  write(f, e);
}

{
  const f = 'content/people/active/dgarijo.json',
    e = read(f);
  e.photoPosition = '67% 35%';
  write(f, e);
}
