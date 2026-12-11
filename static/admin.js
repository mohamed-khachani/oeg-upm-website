/* OEG Studio: schema-driven forms, editorial workflow and private Astro previews. */
'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const state = {
  boot: null,
  view: 'home',
  collection: '',
  query: '',
  filter: 'all',
  page: 1,
  record: null,
  tab: 'fields',
  lang: 'es',
  dirty: false,
  editor: null,
  job: null,
};
const paths = {
  layout: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  layers: 'm12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  image: 'M3 3h18v18H3z M3 16l5-5 5 5 3-3 5 5 M8 7h.01',
  users:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h6',
  folder: 'M3 5h6l2 2h10v13H3z',
  book: 'M4 3h7l1 2 1-2h7v17h-7l-1 1-1-1H4z M12 5v16',
  network:
    'M12 3v6 M12 15v6 M3 12h6 M15 12h6 M9 9l-5-5 M15 15l5 5 M9 15l-5 5 M15 9l5-5 M9 9h6v6H9z',
  code: 'm8 6-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18',
  globe:
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3c5 5 5 13 0 18-5-5-5-13 0-18',
  award: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M8 12l-2 9 6-3 6 3-2-9',
  settings:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
  plus: 'M12 5v14 M5 12h14',
  close: 'M6 6l12 12 M6 18 18 6',
  external: 'M14 3h7v7 M10 14 21 3 M10 3H3v18h18v-7',
  logout: 'M9 3H3v18h6 M9 12h12 M17 8l4 4-4 4',
  menu: 'M3 6h18 M3 12h18 M3 18h18',
  search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M16 16l6 6',
  check: 'm4 12 5 5 11-11',
  edit: 'm16 3 5 5-12 12-6 1 1-6z M14 5l5 5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  upload: 'M12 16V3 M7 8l5-5 5 5 M3 16v5h18v-5',
  git: 'M6 3v12c0 3 3 4 6 4h6 M18 7v12 M3 3h6v6H3z M15 4h6v6h-6z',
  back: 'm14 5-7 7 7 7',
  info: 'M12 11v6 M12 7h.01 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
  save: 'M3 3h15l3 3v15H3z M7 3v6h9V3 M7 21v-8h10v8',
  language:
    'M2 5h12 M8 3v2 M5 5c0 5 3 8 7 10 M11 5c0 5-3 8-7 10 M14 21l4-12 4 12 M15 17h6',
  briefcase: 'M3 7h18v14H3z M8 7V3h8v4 M3 12h18 M10 12v3h4v-3',
};
/** Escape content before inserting it into HTML templates. */
function esc(value) {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        c
      ],
  );
}
/** Render one consistent inline icon without third-party network requests. */
function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.file}"/></svg>`;
}
/** Hydrate icon placeholders in server and client templates. */
function icons() {
  $$('[data-icon]').forEach((el) => {
    if (el.tagName === 'BUTTON')
      el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
    else el.innerHTML = icon(el.dataset.icon);
    el.removeAttribute('data-icon');
  });
}
/** Call a CSRF-protected private endpoint and surface actionable server errors. */
async function api(url, data, method = 'POST') {
  const options = {
    credentials: 'same-origin',
    headers: { 'X-CSRFToken': $('meta[name=csrf-token]').content },
  };
  if (data !== undefined) {
    options.method = method;
    if (data instanceof FormData) options.body = data;
    else {
      options.body = JSON.stringify(data);
      options.headers['Content-Type'] = 'application/json';
    }
  }
  const response = await fetch(url, options);
  if (response.status === 401) {
    location.href = '/login/';
    throw Error('La sesión ha caducado.');
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw Error('El servidor no pudo completar la operación.');
  }
  if (!response.ok)
    throw Error(result.error || 'No se pudo completar la operación.');
  return result;
}
/** Announce successful operations and errors accessibly. */
function toast(message, error = false) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.toggle('error', error);
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), error ? 10000 : 4500);
}
/** Refresh catalog and activity without losing the open draft in the editor. */
async function refresh() {
  state.boot = await api('/api/bootstrap');
  $('#changes-count').textContent = state.boot.records.filter(
    (r) => r.changed,
  ).length;
  $$('.admin-only').forEach((e) => (e.hidden = !state.boot.user.admin));
}
/** Resolve readable collection names and matching pictograms. */
function collection(key) {
  return state.boot.collections.find((c) => c.key === key)?.label || key;
}
/** Assign a recognizable icon to each collection. */
function collectionIcon(key) {
  return (
    {
      people: 'users',
      blog: 'file',
      projects: 'folder',
      publications: 'book',
      research: 'network',
      resources: 'code',
      opportunities: 'briefcase',
      organizations: 'globe',
      awards: 'award',
      pages: 'layout',
      config: 'settings',
      translations: 'language',
      'people-archive': 'users',
      'opportunities-archive': 'briefcase',
    }[key] || 'file'
  );
}
/** Format dates using the editor's Spanish locale, excluding unnecessary seconds. */
function when(value) {
  return new Date(value).toLocaleString('es-ES', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}
/** Render a content status while distinguishing staged deletions and modifications. */
function badge(row) {
  if (row.deleted) return '<span class="badge red">Se eliminará</span>';
  if (row.changed) return '<span class="badge amber">Cambios pendientes</span>';
  if (row.status === 'draft')
    return '<span class="badge amber">Borrador</span>';
  if (row.status === 'published')
    return '<span class="badge green">Publicado</span>';
  return '<span class="badge">En el catálogo</span>';
}
/** Generate authenticated image URLs for existing assets and newly staged uploads. */
function imageUrl(path) {
  return '/api/media/file?path=' + encodeURIComponent(path);
}
/** Show a photo when one exists, otherwise a quiet collection icon. */
function thumbnail(row) {
  return row.photo
    ? `<img class="row-image" src="${esc(imageUrl(row.photo))}" alt="" loading="lazy">`
    : `<span class="row-image">${icon(collectionIcon(row.collection))}</span>`;
}
/** Open an accessible modal and retain focus for keyboard users. */
function modal(title, html) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = html;
  $('#modal').showModal();
  icons();
}
/** Guard navigation when the editor contains unsaved text. */
function canLeave() {
  return (
    !state.dirty ||
    confirm('Tienes cambios sin guardar. ¿Quieres salir sin guardarlos?')
  );
}
/** Navigate between catalog, overview, media, publishing and account screens. */
async function navigate(view, key = '', force = false) {
  if (!force && !canLeave()) return;
  state.editor?.destroy();
  state.editor = null;
  state.dirty = false;
  state.record = null;
  state.view = view;
  state.collection = key;
  state.page = 1;
  state.query = '';
  state.filter = 'all';
  $('#sidebar').classList.remove('open');
  $('#mobile-shade').hidden = true;
  $$('.nav-item').forEach((el) =>
    el.classList.toggle(
      'active',
      el.dataset.view === view &&
        (!el.dataset.collection || el.dataset.collection === key),
    ),
  );
  $('#breadcrumb').textContent =
    view === 'collection'
      ? collection(key)
      : {
          home: 'Resumen',
          changes: 'Cambios pendientes',
          media: 'Biblioteca multimedia',
          activity: 'Actividad y publicaciones',
          users: 'Equipo y roles',
        }[view];
  try {
    await refresh();
    await render();
  } catch (e) {
    toast(e.message, true);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}
/** Render the current screen using its corresponding content-focused view. */
async function render() {
  if (state.view === 'home') renderHome();
  else if (state.view === 'collection' || state.view === 'changes')
    renderList();
  else if (state.view === 'media') await renderMedia();
  else if (state.view === 'activity') renderActivity();
  else if (state.view === 'users') await renderUsers();
  icons();
}
/** Render a reusable card row linked to its complete record editor. */
function contentRow(row) {
  return `<div class="content-row">${thumbnail(row)}<div class="row-info"><button class="link-button row-title" data-open="${esc(row.path)}">${esc(row.title)}</button><div class="row-subtitle">${esc(collection(row.collection))} · ${esc(row.id)}</div></div>${badge(row)}<button class="icon-button" data-open="${esc(row.path)}" aria-label="Editar ${esc(row.title)}">${icon('edit')}</button></div>`;
}
/** Build the overview around drafts, quick editorial actions and genuine content totals. */
function renderHome() {
  const records = state.boot.records.filter((r) => !r.deleted),
    changes = records.filter((r) => r.changed),
    drafts = records.filter(
      (r) => r.collection === 'blog' && r.status === 'draft',
    );
  const recent = [
    ...changes,
    ...drafts.filter((r) => !r.changed),
    ...records.filter(
      (r) => r.collection === 'blog' && !r.changed && r.status !== 'draft',
    ),
  ].slice(0, 5);
  const stat = (label, value, note, name) =>
    `<div class="stat"><div class="stat-top">${label}${icon(name)}</div><strong>${value}</strong><small>${note}</small></div>`;
  $('#main').innerHTML =
    `<div class="page-heading"><div><span class="eyebrow">TU ESPACIO EDITORIAL</span><h1>Hola, ${esc(state.boot.user.name.split(' ')[0])}.</h1><p>Todo lo que conecta a OEG, en un solo lugar.</p></div><div class="section-summary">${icon('clock')}${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</div></div><section class="welcome"><div><span class="eyebrow">INVESTIGACIÓN QUE SE COMPARTE</span><h2>La próxima historia de OEG empieza aquí.</h2><p>Da visibilidad a un proyecto, presenta a alguien del equipo o convierte un borrador en una nueva publicación.</p><button class="button primary" data-new="blog">${icon('plus')} Escribir un artículo</button></div><div class="welcome-icon">${icon('network')}</div></section><div class="stats">${stat('Personas', records.filter((r) => r.collection === 'people').length, 'Perfiles del directorio', 'users')}${stat('Artículos', records.filter((r) => r.collection === 'blog').length, `${drafts.length} borradores por revisar`, 'file')}${stat('Proyectos', records.filter((r) => r.collection === 'projects').length, 'Investigación y colaboración', 'folder')}${stat('Cambios pendientes', changes.length + state.boot.pending_images.length, 'Guardados en el espacio editorial', 'layers')}</div><div class="dashboard-grid"><section class="panel"><div class="panel-header"><h2>En tu mesa de edición</h2><button class="text-button" data-view="changes">Ver todos los cambios</button></div>${recent.length ? recent.map(contentRow).join('') : '<div class="empty">Todo al día. Crea el próximo contenido de OEG.</div>'}</section><div class="dashboard-secondary"><section class="panel"><div class="panel-header"><h2>¿Qué quieres crear?</h2></div><div class="panel-body">${[
      [
        'blog',
        'file',
        'Nuevo artículo',
        'Una noticia, una idea o un resultado.',
      ],
      [
        'people',
        'users',
        'Añadir una persona',
        'Su trayectoria y su investigación.',
      ],
      [
        'projects',
        'folder',
        'Nuevo proyecto',
        'Un espacio para la próxima colaboración.',
      ],
    ]
      .map(
        ([key, i, t, d]) =>
          `<button class="quick-action" data-new="${key}"><span>${icon(i)}</span><span><strong>${t}</strong><small>${d}</small></span></button>`,
      )
      .join(
        '',
      )}</div></section><section class="panel"><div class="panel-header"><h2>Un flujo, sin sorpresas</h2></div><div class="panel-body"><p class="muted" style="font-size:.84rem">Guarda un borrador, comprueba la vista previa real y envía los cambios a GitHub cuando estén listos.</p><button class="button" data-view="changes">${icon('git')} Revisar publicación</button></div></section></div></div>`;
}
/** Filter catalog rows by collection, search and editorial state before pagination. */
function filteredRows() {
  return state.boot.records
    .filter((r) =>
      state.view === 'changes' ? r.changed : r.collection === state.collection,
    )
    .filter((r) =>
      `${r.title} ${r.id}`.toLowerCase().includes(state.query.toLowerCase()),
    )
    .filter(
      (r) =>
        state.filter === 'all' ||
        (state.filter === 'changed'
          ? r.changed
          : state.filter === 'deleted'
            ? r.deleted
            : r.status === state.filter),
    );
}
/** Render searchable, paginated collection tables including generated blog drafts. */
function renderList() {
  const isChanges = state.view === 'changes',
    title = isChanges ? 'Cambios pendientes' : collection(state.collection),
    rows = filteredRows(),
    size = 20,
    pages = Math.max(1, Math.ceil(rows.length / size));
  state.page = Math.min(state.page, pages);
  const displayed = rows.slice((state.page - 1) * size, state.page * size);
  const list = `<div class="table-wrap"><table><thead><tr><th>Contenido</th><th>${isChanges ? 'Colección' : 'Identificador'}</th><th>Estado editorial</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>${displayed.map((row) => `<tr><td><div class="entity-cell">${thumbnail(row)}<div><button class="link-button" data-open="${esc(row.path)}">${esc(row.title)}</button>${row.status === 'draft' ? '<div class="row-subtitle">Pendiente de revisión editorial</div>' : ''}</div></div></td><td class="muted">${esc(isChanges ? collection(row.collection) : row.id)}</td><td>${badge(row)}</td><td><button class="button small" data-open="${esc(row.path)}">Editar</button></td></tr>`).join('')}</tbody></table>${!rows.length ? `<div class="empty">${icon('search')}<h3>${isChanges ? 'No hay cambios en registros' : 'No hay resultados'}</h3><p>${isChanges ? 'Los cambios que guardes aparecerán aquí.' : 'Prueba otra búsqueda o crea un nuevo registro.'}</p></div>` : ''}</div>`;
  $('#main').innerHTML =
    `<div class="page-heading"><div><span class="eyebrow">${isChanges ? 'REVISAR Y PUBLICAR' : 'CONTENIDO DE LA WEB'}</span><h1>${esc(title)}</h1><p>${isChanges ? 'Estos borradores todavía no se han enviado a GitHub.' : 'Edita registros existentes o crea nuevos, conservando sus relaciones y metadatos.'}</p></div><div class="heading-actions">${isChanges ? `<button class="button" data-preview>${icon('eye')} Vista previa real</button><button class="button primary" data-publish ${!state.boot.records.some((r) => r.changed) && !state.boot.pending_images.length ? 'disabled' : ''}>${icon('git')} Enviar a GitHub</button>` : !['config', 'translations'].includes(state.collection) ? `<button class="button primary" data-new="${esc(state.collection)}">${icon('plus')} Crear registro</button>` : ''}</div></div>${isChanges ? `<div class="notice">${icon('info')}<div>Los cambios se validan y se guardan en la rama <strong>${esc(state.boot.branch)}</strong>. Este paso no despliega la web ni crea un pipeline de CI/CD.</div></div>` : ''}<div class="toolbar"><label class="search">${icon('search')}<input id="list-search" type="search" placeholder="Buscar por título o identificador…" value="${esc(state.query)}" aria-label="Buscar contenido"></label><select id="list-filter" aria-label="Estado editorial"><option value="all">Todos los estados</option><option value="changed">Con cambios pendientes</option>${!isChanges && state.collection === 'blog' ? '<option value="draft">Borradores</option><option value="published">Publicados</option>' : ''}<option value="deleted">Se eliminarán</option></select><span class="list-count">${rows.length} registros</span></div>${isChanges && state.boot.pending_images.length ? `<div class="notice">${icon('image')}<div><strong>${state.boot.pending_images.length} imágenes nuevas</strong> también se enviarán a GitHub.<br>${state.boot.pending_images.map((i) => esc(i.name)).join(' · ')}</div></div>` : ''}${list}<div class="pagination"><span>${rows.length ? `${(state.page - 1) * size + 1}–${Math.min(state.page * size, rows.length)} de ${rows.length}` : '0 registros'}</span><div><button class="button small" data-page="${state.page - 1}" ${state.page <= 1 ? 'disabled' : ''}>Anterior</button><span style="padding:8px">${state.page} / ${pages}</span><button class="button small" data-page="${state.page + 1}" ${state.page >= pages ? 'disabled' : ''}>Siguiente</button></div></div>`;
  $('#list-filter').value = state.filter;
  $('#list-search').oninput = (e) => {
    const cursor = e.target.selectionStart;
    state.query = e.target.value;
    state.page = 1;
    renderList();
    $('#list-search').focus();
    $('#list-search').setSelectionRange(cursor, cursor);
  };
  $('#list-filter').onchange = (e) => {
    state.filter = e.target.value;
    state.page = 1;
    renderList();
  };
}
const labels = {
  schemaVersion: 'Versión del esquema',
  id: 'Identificador',
  slug: 'URL del contenido',
  title: 'Título / nombre',
  description: 'Descripción',
  source: 'Fuente de referencia',
  featured: 'Destacado',
  roles: 'Cargos',
  photo: 'Imagen principal',
  affiliationId: 'Institución',
  snapshot: 'Perfil importado',
  membershipStatus: 'Vinculación con OEG',
  firstName: 'Nombre',
  lastName: 'Apellidos',
  email: 'Correo electrónico',
  office: 'Despacho',
  startDate: 'Fecha de inicio',
  endDate: 'Fecha de fin',
  researchInterests: 'Intereses de investigación',
  institution: 'Institución',
  website: 'Sitio web',
  links: 'Enlaces',
  status: 'Estado',
  category: 'Categoría',
  publishedAt: 'Fecha de publicación',
  sourceDate: 'Fecha de la fuente',
  updatedAt: 'Última actualización',
  authorIds: 'Autores',
  personIds: 'Personas relacionadas',
  researchAreaIds: 'Áreas de investigación',
  projectIds: 'Proyectos relacionados',
  publicationIds: 'Publicaciones relacionadas',
  resourceIds: 'Recursos relacionados',
  mentionedPersonIds: 'Personas mencionadas',
  tags: 'Etiquetas',
  abstract: 'Resumen / abstract',
  authors: 'Autores',
  contributors: 'Colaboradores',
  doi: 'DOI',
  license: 'Licencia',
  repository: 'Repositorio',
  zenodo: 'Zenodo',
  version: 'Versión',
  keywords: 'Palabras clave',
  name: 'Nombre',
  url: 'URL',
  en: 'English',
  es: 'Español',
  eventDate: 'Fecha del evento',
  referenceYear: 'Año de referencia',
  content: 'Contenido',
  type: 'Tipo',
  text: 'Texto',
  photoAlt: 'Texto alternativo',
  image: 'Imagen',
  gallery: 'Galería',
  pillars: 'Pilares',
  description_en: 'Descripción en inglés',
  description_es: 'Descripción en español',
};
const relationCollections = {
  personIds: 'people',
  authorIds: 'people',
  mentionedPersonIds: 'people',
  personId: 'people',
  projectIds: 'projects',
  publicationIds: 'publications',
  resourceIds: 'resources',
  researchAreaIds: 'research',
  affiliationId: 'organizations',
};
/** Build valid empty values recursively from the website's existing JSON schemas. */
function defaultValue(schema) {
  if ('const' in schema) return schema.const;
  if ('default' in schema) return structuredClone(schema.default);
  if (schema.enum) return schema.enum[0];
  const type = Array.isArray(schema.type)
    ? schema.type.find((t) => t !== 'null')
    : schema.type;
  if (type === 'object') {
    const out = {};
    for (const key of schema.required || [])
      out[key] = defaultValue(schema.properties?.[key] || { type: 'string' });
    return out;
  }
  if (type === 'array')
    return schema.minItems
      ? Array.from({ length: schema.minItems }, () =>
          defaultValue(schema.items || {}),
        )
      : [];
  if (type === 'boolean') return false;
  if (type === 'number' || type === 'integer') return schema.minimum || 0;
  return '';
}
/** Traverse a nested document path without flattening or losing unknown fields. */
function getAt(path) {
  return path.reduce((value, key) => value?.[key], state.record.document);
}
/** Mutate one form value and mark the draft as unsaved. */
function setAt(path, value) {
  if (!path.length) state.record.document = value;
  else {
    let obj = state.record.document;
    for (const key of path.slice(0, -1)) {
      if (obj[key] === undefined || obj[key] === null) obj[key] = {};
      obj = obj[key];
    }
    obj[path.at(-1)] = value;
  }
  markDirty();
}
/** Keep save controls and unsaved-change indicators synchronized. */
function markDirty() {
  state.dirty = true;
  const el = $('#save-status');
  if (el) el.textContent = 'Cambios sin guardar';
}
/** Render a schema field with localized text, enums, repeatable objects and relations. */
function field(schema, path, required = false) {
  const key = path.at(-1) || 'Configuración',
    value = getAt(path),
    name = labels[key] || key,
    type = Array.isArray(schema.type)
      ? schema.type.find((t) => t !== 'null')
      : schema.type;
  const container = document.createElement('div');
  container.className = 'field';
  const header = document.createElement('div');
  header.className = 'field-name';
  header.innerHTML = `<span>${esc(name)} ${required ? '<span class="required-star">*</span>' : ''}</span>`;
  container.append(header);
  if (
    !required &&
    (value === undefined || value === null) &&
    !('const' in schema)
  ) {
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'optional-toggle';
    add.textContent = '+ Añadir ' + name.toLowerCase();
    add.onclick = () => {
      setAt(path, defaultValue(schema));
      renderEditorFields();
    };
    container.append(add);
    return container;
  }
  if (!required && path.length) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'text-button';
    remove.textContent = 'Quitar';
    remove.onclick = () => {
      setAt(path, null);
      if (!Array.isArray(schema.type) || !schema.type.includes('null')) {
        let obj = state.record.document;
        path.slice(0, -1).forEach((k) => (obj = obj[k]));
        delete obj[path.at(-1)];
      }
      renderEditorFields();
    };
    header.append(remove);
  }
  if ('const' in schema) {
    const info = document.createElement('small');
    info.textContent = value ?? schema.const;
    container.append(info);
    return container;
  }
  if (type === 'object') {
    const group = document.createElement('div');
    group.className =
      schema.properties?.en && schema.properties?.es
        ? 'localized'
        : 'object-group';
    const props = { ...schema.properties };
    for (const k of Object.keys(value || {})) {
      if (!props[k])
        props[k] =
          typeof schema.additionalProperties === 'object'
            ? schema.additionalProperties
            : {
                type: typeof value[k] === 'object' ? 'object' : typeof value[k],
              };
    }
    for (const [k, s] of Object.entries(props)) {
      group.append(field(s, [...path, k], schema.required?.includes(k)));
    }
    if (schema.additionalProperties && schema.additionalProperties !== false) {
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'button small';
      add.textContent = 'Añadir propiedad';
      add.onclick = () => {
        const name = prompt('Nombre de la propiedad');
        if (
          name &&
          name !== '__proto__' &&
          name !== 'constructor' &&
          name !== 'prototype' &&
          !Object.hasOwn(value || {}, name)
        ) {
          setAt(
            [...path, name],
            defaultValue(
              typeof schema.additionalProperties === 'object'
                ? schema.additionalProperties
                : { type: 'string' },
            ),
          );
          renderEditorFields();
        }
      };
      group.append(add);
    }
    container.append(group);
    return container;
  }
  if (type === 'array') {
    const values = Array.isArray(value) ? value : [],
      target = relationCollections[key];
    if (target) {
      const selected = document.createElement('div');
      selected.className = 'relation-chips';
      for (const id of values) {
        const row = state.boot.records.find(
          (r) => r.id === id && r.collection === target,
        );
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'button small';
        chip.style.margin = '0 6px 6px 0';
        chip.textContent = (row?.title || id) + ' ×';
        chip.onclick = () => {
          setAt(
            path,
            values.filter((v) => v !== id),
          );
          renderEditorFields();
        };
        selected.append(chip);
      }
      container.append(selected);
      const search = document.createElement('input');
      search.placeholder = 'Buscar y seleccionar…';
      search.setAttribute('list', 'relations-' + path.join('-'));
      const list = document.createElement('datalist');
      list.id = 'relations-' + path.join('-');
      state.boot.records
        .filter(
          (r) =>
            r.collection === target && !r.deleted && !values.includes(r.id),
        )
        .forEach((r) => {
          const option = document.createElement('option');
          option.value = r.id;
          option.textContent = r.title;
          list.append(option);
        });
      search.onchange = () => {
        if (
          state.boot.records.some(
            (r) => r.collection === target && r.id === search.value,
          ) &&
          !values.includes(search.value)
        ) {
          setAt(path, [...values, search.value]);
          renderEditorFields();
        }
      };
      container.append(search, list);
      return container;
    }
    values.forEach((v, i) => {
      const row = document.createElement('div');
      row.className = 'array-item';
      const body = document.createElement('div');
      body.append(
        field(schema.items || { type: 'string' }, [...path, i], true),
      );
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button';
      remove.innerHTML = icon('close');
      remove.setAttribute('aria-label', 'Eliminar elemento');
      remove.onclick = () => {
        setAt(
          path,
          values.filter((_, index) => index !== i),
        );
        renderEditorFields();
      };
      row.append(body, remove);
      container.append(row);
    });
    const add = document.createElement('button');
    add.type = 'button';
    add.className = 'button small';
    add.textContent = '+ Añadir elemento';
    add.onclick = () => {
      setAt(path, [
        ...values,
        defaultValue(schema.items || { type: 'string' }),
      ]);
      renderEditorFields();
    };
    container.append(add);
    return container;
  }
  let input;
  if (schema.enum) {
    input = document.createElement('select');
    schema.enum.forEach((v) => {
      const option = document.createElement('option');
      option.value = v;
      option.textContent =
        {
          draft: 'Borrador',
          published: 'Publicado',
          current: 'Miembro actual',
          former: 'Antiguo miembro',
          collaborator: 'Colaborador',
          active: 'Activo',
          completed: 'Finalizado',
          open: 'Abierta',
          closed: 'Cerrada',
        }[v] || v;
      input.append(option);
    });
    input.value = value ?? schema.enum[0];
  } else if (type === 'boolean') {
    input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!value;
  } else if (type === 'number' || type === 'integer') {
    input = document.createElement('input');
    input.type = 'number';
    if (schema.minimum !== undefined) input.min = schema.minimum;
    if (schema.maximum !== undefined) input.max = schema.maximum;
    input.value = value ?? '';
  } else {
    input = document.createElement(
      ['description', 'abstract', 'text', 'bio'].some((k) =>
        path.includes(k),
      ) ||
        (typeof value === 'string' && value.length > 150)
        ? 'textarea'
        : 'input',
    );
    if (input.tagName === 'TEXTAREA') input.rows = 4;
    else
      input.type =
        schema.format === 'date'
          ? 'date'
          : schema.format === 'email'
            ? 'email'
            : schema.format === 'uri'
              ? 'url'
              : 'text';
    input.value = value ?? '';
  }
  input.setAttribute(
    'aria-label',
    path.length > 1 && ['en', 'es'].includes(key)
      ? (labels[path.at(-2)] || path.at(-2)) + ' · ' + name
      : name,
  );
  input.oninput = () => {
    let v =
      type === 'boolean'
        ? input.checked
        : type === 'number' || type === 'integer'
          ? Number(input.value)
          : input.value;
    setAt(path, v);
  };
  input.onchange = () => {
    if (
      key === 'status' &&
      input.value === 'published' &&
      !state.record.document.publishedAt
    ) {
      state.record.document.publishedAt = new Date().toISOString().slice(0, 10);
      renderEditorFields();
    }
  };
  if (
    path.length === 1 &&
    ['id', 'slug'].includes(key) &&
    state.record.version === 0 &&
    state.record.existing
  )
    input.readOnly = true;
  if (path.length === 1 && ['id', 'slug'].includes(key)) {
    input.readOnly = true;
    const note = document.createElement('small');
    note.textContent =
      'Identificador estable para conservar enlaces y relaciones.';
    container.append(note);
  }
  if (['photo', 'image', 'src'].includes(key) && type === 'string') {
    const wrap = document.createElement('div');
    wrap.className = 'field-preview';
    if (value) {
      const img = document.createElement('img');
      img.src = imageUrl(value);
      img.alt = '';
      wrap.append(img);
    }
    wrap.append(input);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button small';
    button.textContent = 'Elegir imagen';
    button.onclick = () =>
      mediaPicker((image) => {
        setAt(path, image.path);
        renderEditorFields();
      });
    wrap.append(button);
    container.append(wrap);
  } else container.append(input);
  if (relationCollections[key] && type === 'string') {
    const dl = document.createElement('datalist');
    dl.id = 'relation-' + path.join('-');
    state.boot.records
      .filter((r) => r.collection === relationCollections[key])
      .forEach((r) => {
        const o = document.createElement('option');
        o.value = r.id;
        o.textContent = r.title;
        dl.append(o);
      });
    input.setAttribute('list', dl.id);
    container.append(dl);
  }
  return container;
}
/** Open an existing record with an immutable baseline for conflict detection. */
async function openRecord(path) {
  if (!canLeave()) return;
  try {
    state.editor?.destroy();
    state.editor = null;
    state.record = await api('/api/record?path=' + encodeURIComponent(path));
    state.record.existing = true;
    state.dirty = false;
    state.tab = 'fields';
    renderEditor();
  } catch (e) {
    toast(e.message, true);
  }
}
/** Build the full bilingual editor shell and revision-aware action controls. */
function renderEditor() {
  const r = state.record,
    blog = r.path.includes('/blog/'),
    doc = r.document,
    title =
      doc.title?.es || doc.title?.en || doc.id || r.path.split('/').at(-1);
  $('#breadcrumb').textContent = 'Edición de contenido';
  $('#main').innerHTML =
    `<div class="editor-top"><div class="editor-title"><button class="icon-button" data-back aria-label="Volver al catálogo">${icon('back')}</button><div><h1>${esc(title)}</h1><small id="save-status">${r.version ? 'Borrador guardado · revisión ' + r.version : 'Sin cambios pendientes'}</small></div></div><div class="heading-actions"><button class="button" data-preview>${icon('eye')} Vista previa real</button><button class="button primary" id="save-record">${icon('save')} Guardar borrador</button></div></div>${r.deleted ? '<div class="error-box">Este registro está marcado para eliminarse al publicar. Puedes descartar el cambio.</div>' : ''}<div class="tabs"><button class="tab ${state.tab === 'fields' ? 'active' : ''}" data-tab="fields">Información y metadatos</button>${blog ? `<button class="tab ${state.tab === 'body' ? 'active' : ''}" data-tab="body">Contenido del artículo</button>` : ''}<button class="tab ${state.tab === 'json' ? 'active' : ''}" data-tab="json">Datos completos</button><button class="tab ${state.tab === 'preview' ? 'active' : ''}" data-tab="preview">Vista previa</button></div><div id="editor-content"></div>`;
  if (state.tab === 'fields') renderEditorFields();
  else if (state.tab === 'body') renderBody();
  else if (state.tab === 'json') renderJSON();
  else renderPreview();
  $('#save-record').onclick = () => saveRecord();
}
/** Render all schema properties, keeping supplementary fields in collapsible groups. */
function renderEditorFields() {
  const r = state.record;
  $('#editor-content').innerHTML =
    `<div class="editor-grid"><div class="editor-form panel"><div class="panel-header"><h2>Información del contenido</h2><span class="muted" style="font-size:.75rem">* Campos obligatorios</span></div><div class="panel-body" id="fields"></div></div><aside class="editor-sidebar"><section class="panel"><div class="panel-header"><h2>Flujo editorial</h2></div><div class="panel-body"><span class="badge ${state.dirty ? 'amber' : 'blue'}">Borrador de trabajo</span><p style="margin-top:15px">Guardar no cambia la web pública. Comprueba el resultado con Astro antes de enviar los cambios a GitHub.</p><button class="button" data-preview style="width:100%">${icon('eye')} Comprobar resultado</button></div></section><section class="panel"><div class="panel-header"><h2>Este registro</h2></div><div class="panel-body"><p style="overflow-wrap:anywhere">${esc(r.path)}</p>${r.version ? '<button class="button small" id="discard-draft">Descartar cambios</button>' : ''}${/content\/(people|opportunities)\/(active|archive)\//.test(r.path) ? '<button class="button small" id="move-record" style="margin-top:10px">' + (r.path.includes('/archive/') ? 'Restaurar registro' : 'Archivar registro') + '</button>' : ''}<button class="button small danger" id="delete-record" style="margin-top:10px">${icon('trash')} Eliminar registro</button></div></section></aside></div>`;
  const schema = r.schema;
  if (schema.type === 'array') $('#fields').append(field(schema, [], true));
  else {
    const props = { ...schema.properties };
    for (const key of Object.keys(r.document || {})) {
      if (!props[key])
        props[key] =
          typeof schema.additionalProperties === 'object'
            ? schema.additionalProperties
            : { type: typeof r.document[key] };
    }
    for (const [key, s] of Object.entries(props))
      $('#fields').append(field(s, [key], schema.required?.includes(key)));
  }
  $('#discard-draft')?.addEventListener('click', async () => {
    if (!confirm('¿Descartar todos los cambios guardados de este registro?'))
      return;
    try {
      await api('/api/record', { path: r.path, version: r.version }, 'DELETE');
      state.dirty = false;
      await navigate(state.view, state.collection, true);
      toast('Borrador descartado.');
    } catch (e) {
      toast(e.message, true);
    }
  });
  $('#move-record')?.addEventListener('click', () => moveDialog());
  $('#delete-record').onclick = async () => {
    if (
      !confirm(
        '¿Marcar este registro para eliminarlo? La validación impedirá publicar si hay referencias que queden rotas.',
      )
    )
      return;
    r.deleted = true;
    markDirty();
    await saveRecord();
    renderEditor();
  };
}
/** Return today's calendar date in the same time zone used by the dashboard server. */
function todayMadrid() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day']
    .map((key) => parts.find((part) => part.type === key).value)
    .join('-');
}
/** Archive or restore a record as a reviewed pair of content changes. */
function moveDialog() {
  const r = state.record,
    archived = r.path.includes('/archive/'),
    person = r.path.includes('/people/');
  modal(
    archived ? 'Restaurar registro' : 'Archivar registro',
    `<p>Se guardará un cambio de ubicación del registro. El resultado se enviará a GitHub al publicar.</p>${!archived && person ? `<label class="field">Fecha de salida<input type="date" id="archive-date" value="${todayMadrid()}" required></label>` : ''}<div class="modal-actions"><button class="button primary" id="confirm-move">${archived ? 'Restaurar' : 'Archivar'}</button></div>`,
  );
  $('#confirm-move').onclick = async () => {
    try {
      if (state.dirty && !(await saveRecord())) return;
      const result = await api('/api/move', {
        path: r.path,
        version: r.version,
        date: $('#archive-date')?.value,
      });
      state.dirty = false;
      $('#modal').close();
      await refresh();
      await openRecord(result.path);
      toast('Movimiento guardado como borrador.');
    } catch (e) {
      toast(e.message, true);
    }
  };
}
/** Initialize CodeMirror with formatting commands, upload insertion and file import. */
function renderBody() {
  $('#editor-content').innerHTML =
    `<div class="panel"><div class="panel-header"><div class="lang-switch"><button data-lang="es" class="${state.lang === 'es' ? 'active' : ''}">Español</button><button data-lang="en" class="${state.lang === 'en' ? 'active' : ''}">English</button></div><label class="button small">Importar .md / .mdx<input type="file" id="import-body" accept=".md,.mdx,text/markdown" hidden></label></div><div class="editor-tools">${[
      ['bold', 'Negrita'],
      ['italic', 'Cursiva'],
      ['heading', 'Título'],
      ['link', 'Enlace'],
      ['image', 'Imagen'],
      ['code', 'Código'],
      ['list', 'Lista'],
      ['quote', 'Cita'],
      ['callout', 'Aviso'],
      ['diagram', 'Diagrama'],
      ['github', 'Código de GitHub'],
      ['map', 'Mapa'],
    ]
      .map(
        ([key, label]) =>
          `<button data-insert="${key}" type="button">${label}</button>`,
      )
      .join(
        '',
      )}</div><div id="markdown-editor"></div><div class="body-footer"><span>Markdown / MDX · Los mismos componentes que la web</span><span id="word-count"></span></div></div><div class="notice">${icon('info')}<div>La pestaña «Vista previa» compila el artículo con Astro: tipografía, imágenes, código y componentes reales. No utiliza un renderizador aproximado.</div></div>`;
  if (!window.OEGEditor) {
    $('#markdown-editor').innerHTML =
      '<div class="error-box">No se ha compilado el editor. Ejecuta npm run admin:assets.</div>';
    return;
  }
  state.editor = window.OEGEditor(
    $('#markdown-editor'),
    state.record.bodies[state.lang] || '',
    (value) => {
      state.record.bodies[state.lang] = value;
      markDirty();
      wordCount(value);
    },
  );
  wordCount(state.record.bodies[state.lang] || '');
  $('#import-body').onchange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast('El archivo no puede superar 2 MB.', true);
        return;
      }
      const text = await file.text();
      state.record.bodies[state.lang] = text;
      state.editor.setValue(text);
      markDirty();
    }
  };
}
/** Update the live word count and estimated reading time. */
function wordCount(value) {
  const count = value.trim() ? value.trim().split(/\s+/).length : 0;
  $('#word-count').textContent =
    `${count} palabras · ${Math.max(1, Math.ceil(count / 210))} min de lectura`;
}
/** Insert editorial formatting or reusable approved Astro components. */
function insert(kind) {
  const snippets = {
    bold: ['**', '**', 'texto destacado'],
    italic: ['*', '*', 'texto'],
    heading: ['\n## ', '\n', 'Título de sección'],
    link: ['[', '](https://example.org)', 'texto del enlace'],
    code: ['\n```python\n', '\n```\n', 'print("Hello, OEG")'],
    list: ['\n- ', '\n', 'Elemento de la lista'],
    quote: ['\n> ', '\n', 'Una idea que merece destacarse.'],
  };
  if (kind === 'image') {
    mediaPicker((image) =>
      state.editor.insert(
        `\n![${(image.alt?.[state.lang] || image.name).replace(/[\[\]]/g, '')}](${image.path})\n`,
      ),
    );
    return;
  }
  if (kind === 'github') {
    githubDialog();
    return;
  }
  if (['callout', 'map', 'diagram'].includes(kind)) {
    const component = {
      map: 'GoogleMap',
      callout: 'Callout',
      diagram: 'PipelineDiagram',
    }[kind];
    const snippet =
      kind === 'diagram'
        ? '\n<PipelineDiagram title="Del dato al conocimiento" caption="Describe los pasos de tu proceso." stages={[{title: "Datos", detail: "El punto de partida"}, {title: "Modelo", detail: "El significado"}, {title: "Conocimiento", detail: "El resultado"}]} />\n'
        : kind === 'map'
          ? `\n<GoogleMap title="OEG · CESVIMA" query="40.404347,-3.834653" caption="Campus de Montegancedo" lang="${state.lang}" />\n`
          : '\n<Callout title="Una idea para recordar">\nEscribe aquí tu mensaje.\n</Callout>\n';
    insertComponent(component, snippet);
    return;
  }
  const [before, after, fallback] = snippets[kind] || ['', '', ''];
  state.editor.wrap(before, after, fallback);
}
/** Register an approved Astro component and append its editable block after the article. */
function insertComponent(component, snippet) {
  let body = state.editor.getValue();
  const declaration = `import ${component} from '../../../src/components/article/${component}.astro';`;
  if (!body.includes(`import ${component} `))
    body = declaration + '\n\n' + body;
  state.editor.setValue(body + '\n\n' + snippet);
}
/** Collect complete, pinned GitHub code attribution rather than inserting a broken placeholder. */
function githubDialog() {
  modal(
    'Insertar código de GitHub',
    `<form id="github-form"><p class="muted">El código se guarda en el artículo para que su vista previa no dependa de peticiones externas. Indica el commit exacto y conserva la atribución.</p><label class="field">Repositorio<input name="repository" placeholder="oeg-upm/nombre-del-repositorio" required pattern="[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+"></label><label class="field">Ruta del archivo<input name="file" placeholder="examples/example.py" required></label><label class="field">Commit (SHA completo)<input name="commit" minlength="40" maxlength="40" pattern="[a-f0-9]{40}" required></label><label class="field">Autoría y licencia<input name="attribution" required></label><label class="field">Licencia del código<input name="licenseName" placeholder="MIT, Apache-2.0…" required></label><label class="field">Archivo de licencia<input name="licenseFile" value="LICENSE" required></label><label class="field">Lenguaje<select name="language"><option value="python">Python</option><option value="javascript">JavaScript</option><option value="typescript">TypeScript</option><option value="json">JSON</option><option value="bash">Bash</option><option value="text">Texto</option></select></label><label class="field">Código<textarea name="code" required rows="8" spellcheck="false" style="font-family:monospace"></textarea></label><div class="modal-actions"><button class="button primary" type="submit">Insertar bloque</button></div></form>`,
  );
  $('#github-form').onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.lang = state.lang;
    const props = Object.entries(data)
      .map(([key, value]) => `${key}={${JSON.stringify(value)}}`)
      .join(' ');
    insertComponent('GitHubCode', `\n<GitHubCode ${props} />\n`);
    $('#modal').close();
  };
}
/** Offer a complete JSON view for advanced fields without silently changing their shape. */
function renderJSON() {
  $('#editor-content').innerHTML =
    `<div class="notice">${icon('info')}<div>Todos los datos del registro están disponibles aquí. La validación comprueba el esquema y las referencias antes de publicar.</div></div><label class="field">Datos JSON<textarea id="json-editor" class="source-editor" spellcheck="false"></textarea></label><button class="button" id="apply-json">Aplicar al formulario</button>`;
  $('#json-editor').value = JSON.stringify(state.record.document, null, 2);
  $('#json-editor').oninput = () => markDirty();
  $('#apply-json').onclick = () => {
    try {
      state.record.document = JSON.parse($('#json-editor').value);
      markDirty();
      toast('Datos aplicados al formulario. Guarda para validar.');
    } catch (e) {
      toast('JSON inválido: ' + e.message, true);
    }
  };
}
/** Persist the current revision, retaining input on schema or concurrency errors. */
async function saveRecord() {
  if (!state.record) return true;
  try {
    if (state.tab === 'json' && $('#json-editor'))
      state.record.document = JSON.parse($('#json-editor').value);
    const button = $('#save-record');
    if (button) button.disabled = true;
    const result = await api('/api/record', state.record);
    state.record.version = result.version;
    state.dirty = false;
    $('#save-status').textContent =
      'Borrador guardado · revisión ' + result.version;
    await refresh();
    toast('Borrador guardado. La web pública sigue igual.');
    return true;
  } catch (e) {
    toast(e.message, true);
    return false;
  } finally {
    if ($('#save-record')) $('#save-record').disabled = false;
  }
}
/** Create new content with schema-required defaults and a stable identifier. */
function createDialog(preferred = 'blog') {
  if (!canLeave()) return;
  modal(
    'Crear contenido',
    `<p class="muted">Elige qué quieres crear. Los datos se guardarán primero como borrador.</p><label class="field">Colección<select id="new-collection">${state.boot.collections
      .filter((c) => !['config', 'translations'].includes(c.key))
      .map((c) => `<option value="${c.key}">${esc(c.label)}</option>`)
      .join(
        '',
      )}</select></label><label class="field">Identificador / URL<input id="new-id" placeholder="nuevo-proyecto-oeg" pattern="[A-Za-z0-9][A-Za-z0-9-]*"><small>Letras, números y guiones. Se conservará para no romper enlaces.</small></label><div class="modal-actions"><button class="button primary" id="create-record">Crear borrador</button></div>`,
  );
  $('#new-collection').value = preferred;
  $('#create-record').onclick = async () => {
    try {
      const key = $('#new-collection').value,
        id = $('#new-id').value.trim(),
        r = await api(
          '/api/new?collection=' + key + '&id=' + encodeURIComponent(id),
        );
      state.editor?.destroy();
      state.editor = null;
      const defaults = defaultValue(r.schema);
      if (typeof defaults === 'object' && !Array.isArray(defaults)) {
        for (const [k, v] of Object.entries(r.document)) {
          if (r.schema.properties?.[k]) defaults[k] = v;
        }
        r.document = defaults;
      }
      state.record = r;
      state.tab = 'fields';
      state.dirty = true;
      $('#modal').close();
      renderEditor();
    } catch (e) {
      toast(e.message, true);
    }
  };
}
/** Derive the public detail URL for a private build, falling back to the home page. */
function previewRoute() {
  if (!state.record) return 'es/';
  const r = state.record,
    slug = r.document.slug,
    key =
      state.boot.records.find((row) => row.path === r.path)?.collection ||
      r.path.split('/')[1];
  const groups = { opportunities: 'join-us', pages: '' };
  if (
    slug &&
    !key.includes('archive') &&
    !['config', 'translations', 'organizations', 'awards'].includes(key)
  )
    return `${state.lang}/${groups[key] ?? key}/${slug}/`;
  return `${state.lang}/`;
}
/** Start a private real-site build after saving any open unsaved record. */
async function preview() {
  if (state.record && state.dirty && !(await saveRecord())) return;
  try {
    const job = await api('/api/jobs', { kind: 'preview' });
    state.job = job;
    if (state.record) {
      state.editor?.destroy();
      state.editor = null;
      state.tab = 'preview';
      renderEditor();
    } else showJobDialog(job);
    pollJob(job.id);
  } catch (e) {
    toast(e.message, true);
  }
}
/** Present a preview build state or its resulting responsive iframe. */
function renderPreview() {
  const job = state.job;
  if (job?.state === 'succeeded') {
    showPreview(job);
    return;
  }
  $('#editor-content').innerHTML =
    `<div class="panel"><div class="panel-body"><h2>La web real, antes de publicar</h2><p class="muted">Astro compila los borradores con los mismos componentes, estilos y recursos que la web pública.</p>${job && ['queued', 'running'].includes(job.state) ? '<div class="job-progress"><span class="spinner"></span> Preparando la vista previa real…</div>' : '<button class="button primary" data-preview>Compilar vista previa</button>'}<div id="job-output"></div></div></div>`;
}
/** Embed the actual Astro output and provide desktop, tablet and phone widths. */
function showPreview(job) {
  const prefix = job.result.url.replace(/es\/$/, '');
  $('#editor-content').innerHTML =
    `<div class="preview-toolbar"><div class="heading-actions"><button class="button small" data-width="100%">Escritorio</button><button class="button small" data-width="768px">Tablet</button><button class="button small" data-width="390px">Móvil</button></div><div class="heading-actions"><button class="button small" data-preview>Actualizar</button><a class="button small" href="${esc(prefix + previewRoute())}" target="_blank" rel="noopener">Abrir vista previa</a></div></div><div class="preview-stage"><iframe id="preview-frame" title="Vista previa real de la web" src="${esc(prefix + previewRoute())}"></iframe></div>`;
}
/** Show long-running build progress without blocking the rest of the interface. */
function showJobDialog(job) {
  modal(
    job.kind === 'publish'
      ? 'Enviando cambios a GitHub'
      : 'Vista previa de la web',
    `<div id="job-output"><div class="job-progress"><span class="spinner"></span>Preparando la operación…</div></div>`,
  );
}
/** Poll a durable job and surface retained validation/build logs on failure. */
async function pollJob(id) {
  try {
    const job = await api('/api/jobs?id=' + id);
    state.job = job;
    const output = $('#job-output');
    if (output) {
      output.innerHTML = `${job.state === 'failed' ? `<p class="error-box">${esc(job.result.error)}</p>` : ['queued', 'running'].includes(job.state) ? '<div class="job-progress"><span class="spinner"></span>Validando contenido y compilando Astro…</div>' : `<div class="notice">${icon('check')} ${job.kind === 'publish' ? 'Cambios enviados a GitHub. La publicación del sitio depende de su despliegue.' : 'Vista previa lista.'}</div>`}<details ${job.state === 'failed' ? 'open' : ''}><summary>Detalles de la operación</summary><pre class="log">${esc(job.log)}</pre></details>${job.state === 'succeeded' && job.kind === 'preview' ? `<a class="button primary" href="${esc(job.result.url)}" target="_blank" rel="noopener">Abrir vista previa</a>` : ''}`;
    }
    if (['queued', 'running'].includes(job.state)) {
      setTimeout(() => pollJob(id), 2200);
      return;
    }
    if (job.state === 'succeeded') {
      await refresh();
      if (job.kind === 'preview' && state.record && state.tab === 'preview')
        showPreview(job);
      if (job.kind === 'publish') {
        if (!state.record && state.view === 'changes') renderList();
        toast('Cambios enviados a GitHub.');
      }
    } else
      toast('No se pudo completar la operación. Revisa los detalles.', true);
  } catch (e) {
    toast(e.message, true);
  }
}
/** Require a concrete review step before sending the frozen set of drafts to GitHub. */
function publishDialog() {
  const changes = state.boot.records.filter((r) => r.changed);
  modal(
    'Enviar cambios a GitHub',
    `<p>Se validarán y compilarán <strong>${changes.length} registros y ${state.boot.pending_images.length} imágenes</strong> antes de crear un commit.</p><div class="notice">${icon('git')}<div>Destino: <strong>${esc(state.boot.branch)}</strong><br>No se despliega la web ni se crea un pipeline de CI/CD.</div></div><div style="max-height:240px;overflow:auto">${changes.map((r) => `<div class="content-row" style="padding:12px 0"><div class="row-info"><div class="row-title">${esc(r.title)}</div><small class="muted">${esc(collection(r.collection))}</small></div>${badge(r)}</div>`).join('')}</div><div class="modal-actions"><button class="button" id="cancel-publish">Seguir revisando</button><button class="button primary" id="confirm-publish">${icon('git')} Validar y enviar</button></div>`,
  );
  $('#cancel-publish').onclick = () => $('#modal').close();
  $('#confirm-publish').onclick = async () => {
    try {
      const job = await api('/api/jobs', { kind: 'publish' });
      showJobDialog(job);
      pollJob(job.id);
    } catch (e) {
      toast(e.message, true);
    }
  };
}
/** Render reusable image cards without interpreting filenames as markup. */
function mediaCards(images) {
  return images
    .map(
      (image) =>
        `<button class="media-card" data-image="${esc(image.path)}"><img src="${esc(imageUrl(image.path))}" alt="${esc(image.alt?.es || image.name)}" loading="lazy"><div><strong>${esc(image.name)}</strong><small>${image.pending ? 'Pendiente de envío' : 'En la biblioteca'}</small></div></button>`,
    )
    .join('');
}
/** Provide bilingual alternative text and safe file upload controls. */
function uploadForm() {
  return `<form id="upload-form" class="upload-zone"><h3>Subir una imagen</h3><p>JPG, PNG, WebP, GIF o AVIF · Hasta 10 MB. Se optimiza a WebP y se eliminan los metadatos privados.</p><div class="upload-fields"><input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" required aria-label="Archivo de imagen"><label class="field">Texto alternativo · Español<input name="alt_es" required></label><label class="field">Texto alternativo · English<input name="alt_en" required></label></div><button class="button primary" type="submit">${icon('upload')} Subir a la biblioteca</button></form>`;
}
/** Bind upload behavior in either the full library or the image picker. */
function bindUpload(after) {
  $('#upload-form').onsubmit = async (e) => {
    e.preventDefault();
    const button = $('button[type=submit]', e.target);
    button.disabled = true;
    try {
      const image = await api('/api/media', new FormData(e.target));
      toast('Imagen optimizada y subida.');
      await after(image);
    } catch (error) {
      toast(error.message, true);
    } finally {
      button.disabled = false;
    }
  };
}
/** Browse all existing images with search and bounded pages, plus new upload support. */
async function renderMedia() {
  const { images } = await api('/api/media');
  $('#main').innerHTML =
    `<div class="page-heading"><div><span class="eyebrow">RECURSOS VISUALES</span><h1>Biblioteca multimedia</h1><p>Las imágenes de la web y las que el equipo prepara para sus próximas historias.</p></div><span class="badge">${images.length} imágenes</span></div>${uploadForm()}<label class="search" style="margin-bottom:22px">${icon('search')}<input id="media-search" type="search" placeholder="Buscar imágenes por nombre…" aria-label="Buscar imágenes"></label><div class="media-grid" id="media-grid"></div><div class="pagination" id="media-pagination"></div>`;
  let page = 0,
    query = '';
  const draw = () => {
    const rows = images.filter((i) =>
      (i.name + ' ' + i.path).toLowerCase().includes(query.toLowerCase()),
    );
    $('#media-grid').innerHTML = mediaCards(
      rows.slice(page * 48, (page + 1) * 48),
    );
    $('#media-pagination').innerHTML =
      `<span>${rows.length} imágenes</span><div><button class="button small" id="media-prev" ${!page ? 'disabled' : ''}>Anterior</button><button class="button small" id="media-next" ${(page + 1) * 48 >= rows.length ? 'disabled' : ''}>Siguiente</button></div>`;
    $('#media-prev').onclick = () => {
      page--;
      draw();
    };
    $('#media-next').onclick = () => {
      page++;
      draw();
    };
    $$('[data-image]', $('#media-grid')).forEach(
      (el) =>
        (el.onclick = () =>
          imageDetails(images.find((i) => i.path === el.dataset.image))),
    );
  };
  draw();
  $('#media-search').oninput = (e) => {
    query = e.target.value;
    page = 0;
    draw();
  };
  bindUpload(() => renderMedia());
}
/** Display image metadata and copy its stable public reference. */
function imageDetails(image) {
  modal(
    'Imagen de la biblioteca',
    `<img src="${esc(imageUrl(image.path))}" alt="${esc(image.alt?.es || image.name)}" style="width:100%;max-height:360px;object-fit:contain;background:#f4f6fa;border-radius:8px"><label class="field" style="margin-top:20px">Ruta pública<input id="image-path" readonly value="${esc(image.path)}"></label><p class="muted">${esc(image.alt?.es || 'Imagen existente en los recursos de la web.')}</p><button class="button primary" id="copy-image">Copiar referencia</button>`,
  );
  $('#copy-image').onclick = async () => {
    try {
      await navigator.clipboard.writeText(image.path);
      toast('Referencia copiada.');
    } catch {
      $('#image-path').select();
      toast('Selecciona y copia la referencia.');
    }
  };
}
/** Select an existing or newly uploaded image for a field or Markdown insertion. */
async function mediaPicker(callback) {
  try {
    const { images } = await api('/api/media');
    modal(
      'Elegir imagen',
      `${uploadForm()}<label class="field">Buscar en la biblioteca<input id="picker-search" type="search" placeholder="Nombre o carpeta…"></label><div class="media-grid" id="picker-grid"></div><p class="muted" style="font-size:.75rem;margin-top:15px">Se muestran hasta 60 resultados. Busca para encontrar más imágenes.</p>`,
    );
    const draw = (query) => {
      $('#picker-grid').innerHTML = mediaCards(
        images
          .filter((i) =>
            (i.name + ' ' + i.path).toLowerCase().includes(query.toLowerCase()),
          )
          .slice(0, 60),
      );
      $$('[data-image]', $('#picker-grid')).forEach(
        (el) =>
          (el.onclick = () => {
            callback(images.find((i) => i.path === el.dataset.image));
            $('#modal').close();
          }),
      );
    };
    draw('');
    $('#picker-search').oninput = (e) => draw(e.target.value);
    bindUpload((image) => {
      callback(image);
      $('#modal').close();
    });
  } catch (e) {
    toast(e.message, true);
  }
}
/** Render publication history and a chronological, actor-attributed audit trail. */
function renderActivity() {
  const actions = {
    save: 'Guardó un borrador',
    delete: 'Marcó una eliminación',
    discard: 'Descartó un borrador',
    upload: 'Subió una imagen',
    publish: 'Publicó cambios en GitHub',
    preview: 'Generó una vista previa',
    account: 'Actualizó una cuenta',
    role: 'Actualizó un rol',
  };
  $('#main').innerHTML =
    `<div class="page-heading"><div><span class="eyebrow">TRAZABILIDAD EDITORIAL</span><h1>Actividad y publicaciones</h1><p>Un registro compartido de los cambios y las operaciones del equipo.</p></div></div><div class="dashboard-grid"><section class="panel"><div class="panel-header"><h2>Actividad reciente</h2></div><div class="panel-body">${state.boot.activity.length ? state.boot.activity.map((a) => `<div class="activity-item"><span class="avatar">${esc((a.actor__username || 'O')[0].toUpperCase())}</span><div><p><strong>${esc(a.actor__username || 'Sistema')}</strong> · ${esc(actions[a.action] || a.action)}</p><p class="muted">${esc(a.target)}</p><small>${when(a.created_at)}</small></div></div>`).join('') : '<p class="muted">Todavía no hay actividad editorial.</p>'}</div></section><section class="panel"><div class="panel-header"><h2>Compilaciones y envíos</h2></div><div class="panel-body">${state.boot.jobs.map((j) => `<div class="activity-item"><div style="flex:1"><p><strong>${j.kind === 'publish' ? 'Envío a GitHub' : 'Vista previa'}</strong></p><small>${when(j.created_at)}</small></div><button class="button small" data-job="${j.id}">${esc({ succeeded: 'Completado', failed: 'Error', queued: 'En cola', running: 'En curso' }[j.state])}</button></div>`).join('') || '<p class="muted">Las compilaciones aparecerán aquí.</p>'}</div></section></div>`;
}
/** Render invited accounts and editable reusable role capabilities. */
async function renderUsers() {
  const data = await api('/api/users');
  state.team = data;
  $('#main').innerHTML =
    `<div class="page-heading"><div><span class="eyebrow">PERSONAS QUE EDITAN</span><h1>Equipo y roles</h1><p>${data.users.length} de 100 cuentas. Todos los roles tienen acceso completo al contenido por defecto.</p></div><button class="button primary" id="new-user">${icon('plus')} Añadir cuenta</button></div><div class="table-wrap"><table><thead><tr><th>Persona</th><th>Rol</th><th>Acceso</th><th></th></tr></thead><tbody>${data.users.map((u) => `<tr><td><strong>${esc(u.first_name || u.username)}</strong><div class="row-subtitle">${esc(u.email || u.username)}</div></td><td>${esc(data.roles.find((r) => r.id === u.membership__role_id)?.name || 'Editor')}</td><td><span class="badge ${u.is_active ? 'green' : 'red'}">${u.is_active ? 'Activo' : 'Desactivado'}${u.is_superuser ? ' · Administrador' : ''}</span></td><td><button class="button small" data-user="${u.id}">Editar</button></td></tr>`).join('')}</tbody></table></div><div class="page-heading" style="margin-top:35px"><div><h2>Roles de contenido</h2><p>Restringe capacidades solo cuando lo necesites. La administración de cuentas requiere privilegios de administrador.</p></div><button class="button" id="new-role">Nuevo rol</button></div><div class="stats" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">${data.roles.map((r) => `<section class="role-card" style="background:white"><h3>${esc(r.name)}</h3><p class="muted" style="font-size:.8rem">${r.permissions.map((p) => ({ edit: 'Editar', delete: 'Eliminar', upload: 'Subir imágenes', publish: 'Publicar' })[p]).join(' · ') || 'Solo lectura'}</p><button class="button small" data-role="${r.id}">Editar permisos</button></section>`).join('')}</div>`;
  $('#new-user').onclick = () => userDialog();
  $('#new-role').onclick = () => roleDialog();
}
/** Create or update an invited account, with no public registration endpoint. */
function userDialog(id) {
  const user = state.team.users.find((u) => u.id === id);
  modal(
    user ? 'Editar cuenta' : 'Añadir cuenta',
    `<form id="user-form"><label class="field">Usuario<input name="username" required value="${esc(user?.username || '')}" ${user ? 'readonly' : ''}></label><label class="field">Nombre<input name="name" value="${esc(user?.first_name || '')}"></label><label class="field">Correo electrónico<input name="email" type="email" value="${esc(user?.email || '')}"></label><label class="field">${user ? 'Nueva contraseña (opcional)' : 'Contraseña inicial'}<input name="password" type="password" autocomplete="new-password" ${user ? '' : 'required'} minlength="8"></label><label class="field">Rol<select name="role">${state.team.roles.map((r) => `<option value="${r.id}" ${r.id === user?.membership__role_id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label><label class="check-label"><input name="active" type="checkbox" ${!user || user.is_active ? 'checked' : ''}>Cuenta activa</label><label class="check-label" style="margin-top:14px"><input name="admin" type="checkbox" ${user?.is_superuser ? 'checked' : ''}>Administrar también cuentas y roles</label><div class="modal-actions"><button class="button primary" type="submit">Guardar cuenta</button></div></form>`,
  );
  $('#user-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api('/api/users', {
        id: user?.id,
        username: f.get('username'),
        name: f.get('name'),
        email: f.get('email'),
        password: f.get('password'),
        role: Number(f.get('role')),
        is_active: f.has('active'),
        is_superuser: f.has('admin'),
      });
      $('#modal').close();
      await renderUsers();
      toast('Cuenta actualizada.');
    } catch (error) {
      toast(error.message, true);
    }
  };
}
/** Edit a named role while keeping every capability opt-out rather than opt-in. */
function roleDialog(id) {
  const role = state.team.roles.find((r) => r.id === id),
    capabilities = {
      edit: 'Crear y editar contenido',
      delete: 'Eliminar contenido',
      upload: 'Subir imágenes',
      publish: 'Enviar cambios a GitHub',
    };
  modal(
    role ? 'Editar rol' : 'Crear rol',
    `<form id="role-form"><label class="field">Nombre del rol<input name="name" value="${esc(role?.name || '')}" required></label><div class="permissions">${Object.entries(
      capabilities,
    )
      .map(
        ([key, label]) =>
          `<label class="check-label"><input type="checkbox" name="${key}" ${!role || role.permissions.includes(key) ? 'checked' : ''}>${label}</label>`,
      )
      .join(
        '',
      )}</div><div class="modal-actions"><button class="button primary" type="submit">Guardar rol</button></div></form>`,
  );
  $('#role-form').onsubmit = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await api('/api/roles', {
        id: role?.id,
        name: f.get('name'),
        permissions: Object.keys(capabilities).filter((k) => f.has(k)),
      });
      $('#modal').close();
      await renderUsers();
      toast('Rol actualizado.');
    } catch (error) {
      toast(error.message, true);
    }
  };
}
/* Delegate stable actions so rerendered forms and collection lists keep working. */
document.addEventListener('click', async (e) => {
  const el = e.target.closest('button,a');
  if (!el) return;
  try {
    if (el.dataset.view) {
      e.preventDefault();
      await navigate(el.dataset.view, el.dataset.collection || '');
    } else if (el.dataset.open) await openRecord(el.dataset.open);
    else if (el.hasAttribute('data-new')) createDialog(el.dataset.new);
    else if (el.dataset.page) {
      state.page = Number(el.dataset.page);
      renderList();
    } else if (el.dataset.tab) {
      if (state.tab === 'json' && $('#json-editor')) {
        try {
          state.record.document = JSON.parse($('#json-editor').value);
        } catch {
          toast('Corrige el JSON antes de cambiar de pestaña.', true);
          return;
        }
      }
      state.editor?.destroy();
      state.editor = null;
      state.tab = el.dataset.tab;
      renderEditor();
    } else if (el.dataset.lang) {
      state.editor?.destroy();
      state.lang = el.dataset.lang;
      renderBody();
    } else if (el.dataset.insert) insert(el.dataset.insert);
    else if (el.hasAttribute('data-preview')) await preview();
    else if (el.hasAttribute('data-publish')) publishDialog();
    else if (el.dataset.width)
      $('#preview-frame').style.width = el.dataset.width;
    else if (el.hasAttribute('data-back'))
      await navigate(state.view, state.collection);
    else if (el.dataset.job) {
      const job = state.boot.jobs.find((j) => j.id === el.dataset.job);
      showJobDialog(job);
      pollJob(job.id);
    } else if (el.dataset.user) userDialog(Number(el.dataset.user));
    else if (el.dataset.role) roleDialog(Number(el.dataset.role));
  } catch (error) {
    toast(error.message, true);
  }
});
$('#global-new').onclick = () => createDialog();
$('#modal-close').onclick = () => $('#modal').close();
$('#mobile-menu').onclick = () => {
  $('#sidebar').classList.toggle('open');
  $('#mobile-shade').hidden = !$('#sidebar').classList.contains('open');
};
$('#mobile-shade').onclick = () => {
  $('#sidebar').classList.remove('open');
  $('#mobile-shade').hidden = true;
};
window.addEventListener('beforeunload', (event) => {
  if (state.dirty) {
    event.preventDefault();
    event.returnValue = '';
  }
});
/* Initialize from the real catalog; no sample records or fabricated activity. */
(async () => {
  try {
    await refresh();
    $('#collection-nav').innerHTML = state.boot.collections
      .map(
        (c) =>
          `<button class="nav-item" data-view="collection" data-collection="${c.key}">${icon(collectionIcon(c.key))}${esc(c.label)}</button>`,
      )
      .join('');
    renderHome();
    icons();
    const pending = state.boot.jobs.find((j) =>
      ['queued', 'running'].includes(j.state),
    );
    if (pending) {
      state.job = pending;
      pollJob(pending.id);
    }
  } catch (error) {
    $('#main').innerHTML = `<p class="error-box">${esc(error.message)}</p>`;
  }
})();
