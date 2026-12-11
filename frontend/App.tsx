import { useCallback, useEffect, useState, useRef } from 'react';
import {
  LayoutDashboard,
  Layers,
  Image,
  Users,
  FolderKanban,
  BookOpen,
  Network,
  Code2,
  Briefcase,
  Award,
  PanelsTopLeft,
  Settings2,
  Languages,
  Clock,
  Plus,
  Search,
  ExternalLink,
  LogOut,
  Menu,
  X,
  GitBranch,
  Eye,
  FilePenLine,
  Check,
  LoaderCircle,
  ArrowLeft,
} from 'lucide-react';
import { api, csrf, defaults, imageUrl, loadRecord, slugify } from './api';
import { enumLabels } from './labels';
import type { Bootstrap, RecordData, Row, Job, Value } from './types';
import { Modal } from './components/Modal';
import { MediaLibrary } from './components/MediaLibrary';
import { RecordPage } from './views/RecordPage';
import { TeamPage } from './views/TeamPage';
const icons: Record<string, React.ComponentType<any>> = {
  home: LayoutDashboard,
  changes: Layers,
  media: Image,
  people: Users,
  blog: FilePenLine,
  projects: FolderKanban,
  publications: BookOpen,
  research: Network,
  resources: Code2,
  opportunities: Briefcase,
  organizations: Users,
  awards: Award,
  pages: PanelsTopLeft,
  config: Settings2,
  translations: Languages,
  'people-archive': Users,
  'opportunities-archive': Briefcase,
};
/** React owns navigation, forms and editor state; Django serves only session and data APIs. */
export default function App() {
  const guard = useRef<(() => Promise<boolean>) | null>(null);
  const [boot, setBoot] = useState<Bootstrap | null>(null),
    [view, setView] = useState('home'),
    [record, setRecord] = useState<RecordData | null>(null),
    [notice, setNotice] = useState(''),
    [login, setLogin] = useState(false),
    [loading, setLoading] = useState(true),
    [mobile, setMobile] = useState(false),
    [create, setCreate] = useState(false),
    [createCollection, setCreateCollection] = useState('blog'),
    [publish, setPublish] = useState(false),
    [job, setJob] = useState<Job | null>(null);
  const notify = useCallback((text: string) => setNotice(text), []);
  const refresh = useCallback(async () => {
    try {
      setBoot(await api<Bootstrap>('/api/bootstrap'));
      setLogin(false);
    } catch (error) {
      if ((error as Error & { status: number }).status === 401) setLogin(true);
      else notify((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  /** Load the complete authoritative record instead of building a partial object from a table row. */
  async function open(path: string) {
    if (guard.current && !(await guard.current())) return;
    try {
      setRecord(await loadRecord(path));
      setMobile(false);
    } catch (error) {
      notify((error as Error).message);
    }
  }
  /** Guard pending edits before switching views and refreshing shared catalog state. */
  async function navigate(next: string) {
    if (guard.current && !(await guard.current())) return;
    setRecord(null);
    setView(next);
    setMobile(false);
    refresh();
  }
  /** Queue an explicit private preview or a reviewed Git publication. */
  async function startJob(kind: 'preview' | 'publish') {
    try {
      const result = await api<Job>('/api/jobs', { kind });
      setPublish(false);
      setJob({ ...result, kind });
    } catch (error) {
      notify((error as Error).message);
    }
  }
  useEffect(() => {
    if (!job || !['queued', 'running'].includes(job.state)) return;
    let stopped = false;
    const timer = setTimeout(async () => {
      try {
        const next = await api<Job>('/api/jobs?id=' + job.id);
        if (!stopped) {
          setJob(next);
          if (next.state === 'succeeded') refresh();
        }
      } catch (error) {
        notify((error as Error).message);
      }
    }, 1400);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [job?.id, job?.state, job?.log]);
  /** Create a schema-backed draft from a human title and a stable URL slug. */
  async function submitNew(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!boot) return;
    const form = new FormData(event.currentTarget),
      name = String(form.get('name')).trim(),
      id = slugify(String(form.get('slug') || name));
    if (!id) {
      notify('Escribe un nombre válido para crear su dirección.');
      return;
    }
    try {
      const item = await api<RecordData>(
        '/api/new?collection=' +
          createCollection +
          '&id=' +
          encodeURIComponent(id),
      );
      const document = defaults(item.schema);
      for (const [key, value] of Object.entries(item.document))
        if (item.schema.properties?.[key]) document[key] = value;
      if (item.schema.properties?.title)
        document.title = { es: name, en: String(form.get('english') || name) };
      setRecord({ ...item, document });
      setCreate(false);
    } catch (error) {
      notify((error as Error).message);
    }
  }
  if (loading)
    return (
      <div className="boot-loading">
        <span className="brand-mark">O</span>
        <h1>OEG Studio</h1>
        <p>Preparando tu espacio editorial…</p>
      </div>
    );
  if (login) return <Login onSuccess={refresh} />;
  if (!boot)
    return (
      <div className="empty">
        <p>{notice || 'No se pudo cargar el portal.'}</p>
        <button className="button" onClick={refresh}>
          Reintentar
        </button>
      </div>
    );
  const collection = (key: string) =>
    boot.collections.find((c) => c.key === key)?.label || key;
  const changed = boot.records.filter((r) => r.changed),
    count = changed.length + boot.pending_images.length;
  const nav = (key: string, title: string, Icon: React.ComponentType<any>) => (
    <button
      className={`nav-item ${view === key && !record ? 'active' : ''}`}
      key={key}
      onClick={() => navigate(key)}
    >
      <Icon size={18} />
      {title}
      {key === 'changes' && <span className="count">{count}</span>}
    </button>
  );
  return (
    <>
      <aside className={`sidebar ${mobile ? 'open' : ''}`}>
        <a
          href="#home"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            navigate('home');
          }}
        >
          <span className="brand-mark">O</span>
          <span>
            OEG <b>Studio</b>
            <small>ESPACIO EDITORIAL</small>
          </span>
        </a>
        <nav aria-label="Administración">
          <div className="nav-label">ESPACIO DE TRABAJO</div>
          {nav('home', 'Resumen', LayoutDashboard)}
          {nav('changes', 'Cambios pendientes', Layers)}
          {nav('media', 'Biblioteca multimedia', Image)}
          <div className="nav-label">CONTENIDO DE LA WEB</div>
          {boot.collections.map((c) =>
            nav(c.key, c.label, icons[c.key] || FilePenLine),
          )}
          <div className="nav-label">ADMINISTRACIÓN</div>
          {nav('activity', 'Actividad y publicaciones', Clock)}
          {boot.user.admin && nav('team', 'Equipo y roles', Users)}
        </nav>
        <div className="sidebar-bottom">
          <a
            className="site-link"
            href={
              boot.local_preview.enabled
                ? boot.local_preview.url
                : 'https://oeg.webs.mohamedkhachani.com'
            }
            target="_blank"
            rel="noopener"
          >
            {boot.local_preview.enabled ? 'Ver web local' : 'Ver sitio web'}
            <ExternalLink size={16} />
          </a>
          <div className="account">
            <span className="avatar">{boot.user.name[0]}</span>
            <div>
              <strong>{boot.user.name}</strong>
              <small>
                {boot.local_preview.enabled
                  ? 'Desarrollo local'
                  : 'Espacio de OEG'}
              </small>
            </div>
            <button
              className="icon-button"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              onClick={async () => {
                await fetch('/logout/', {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'X-CSRFToken': csrf() },
                });
                setBoot(null);
                setLogin(true);
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      {mobile && (
        <button
          className="mobile-shade"
          aria-label="Cerrar navegación"
          onClick={() => setMobile(false)}
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobile(true)}
            aria-label="Abrir navegación"
          >
            <Menu />
          </button>
          <div className="breadcrumbs">
            Espacio de trabajo <span>/</span>
            <strong>
              {record
                ? 'Edición de contenido'
                : view === 'home'
                  ? 'Resumen'
                  : view === 'changes'
                    ? 'Cambios pendientes'
                    : view === 'media'
                      ? 'Biblioteca multimedia'
                      : view === 'activity'
                        ? 'Actividad'
                        : view === 'team'
                          ? 'Equipo y roles'
                          : collection(view)}
            </strong>
          </div>
          {boot.local_preview.enabled && (
            <span className="local-indicator">
              <span className="live-dot" />
              Local · sin push
            </span>
          )}
          <button
            className="button primary"
            onClick={() => {
              setCreateCollection(
                boot.collections.some((c) => c.key === view) &&
                  !['config', 'translations'].includes(view)
                  ? view
                  : 'blog',
              );
              setCreate(true);
            }}
            disabled={!boot.user.permissions.includes('edit')}
          >
            <Plus size={17} />
            Crear contenido
          </button>
        </header>
        <main id="main">
          {record ? (
            <RecordPage
              key={record.path}
              initial={record}
              boot={boot}
              onBack={() => navigate(view)}
              onOpen={open}
              onNotice={notify}
              onSaved={refresh}
              onPreview={() => startJob('preview')}
              onGuard={(callback) => {
                guard.current = callback;
              }}
            />
          ) : view === 'home' ? (
            <Home
              boot={boot}
              onOpen={open}
              onView={navigate}
              onNew={(key) => {
                setCreateCollection(key);
                setCreate(true);
              }}
            />
          ) : view === 'media' ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">LAS IMÁGENES DE OEG</span>
                  <h1>Biblioteca multimedia</h1>
                  <p>
                    Encuentra una imagen, revisa sus datos o sube una nueva.
                  </p>
                </div>
              </div>
              <MediaLibrary onNotice={notify} />
            </>
          ) : view === 'team' ? (
            <TeamPage onNotice={notify} />
          ) : view === 'activity' ? (
            <Activity boot={boot} onJob={setJob} />
          ) : (
            <Catalog
              boot={boot}
              collection={view}
              onOpen={open}
              onPublish={() => setPublish(true)}
              onPreview={() => startJob('preview')}
              onNew={() => {
                setCreateCollection(view);
                setCreate(true);
              }}
            />
          )}
        </main>
      </div>
      {notice && (
        <div className="toast" role="status">
          {notice}
          <button
            className="icon-button"
            aria-label="Cerrar aviso"
            onClick={() => setNotice('')}
          >
            <X size={15} />
          </button>
        </div>
      )}
      {create && (
        <Modal title="Crear contenido" onClose={() => setCreate(false)}>
          <form className="modal-body" onSubmit={submitNew}>
            <p className="muted">
              Empieza por el nombre. El resto de los datos se organiza en la
              ficha.
            </p>
            <label className="field">
              Tipo de contenido
              <select
                value={createCollection}
                onChange={(e) => setCreateCollection(e.target.value)}
              >
                {boot.collections
                  .filter((c) => !['config', 'translations'].includes(c.key))
                  .map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
              </select>
            </label>
            <label className="field">
              Nombre o título · Español
              <input name="name" required autoFocus />
            </label>
            <label className="field">
              Name or title · English
              <input
                name="english"
                placeholder="Puedes completarlo en la ficha"
              />
            </label>
            <details>
              <summary>Personalizar la dirección (opcional)</summary>
              <label className="field">
                Dirección de la página
                <input
                  name="slug"
                  placeholder="Se genera a partir del nombre"
                />
              </label>
            </details>
            <div className="modal-actions">
              <button className="button primary">
                <Plus size={16} />
                Crear borrador
              </button>
            </div>
          </form>
        </Modal>
      )}
      {publish && (
        <Modal
          title="Enviar cambios a GitHub"
          onClose={() => setPublish(false)}
        >
          <div className="modal-body">
            <p>
              Se validarán y compilarán{' '}
              <strong>
                {changed.length} registros y {boot.pending_images.length}{' '}
                imágenes
              </strong>{' '}
              antes de crear un commit.
            </p>
            <div className="notice">
              <GitBranch size={19} />
              <div>
                Rama de destino: <strong>{boot.branch}</strong>
                <br />
                El guardado local ya muestra tus cambios en desarrollo. Enviar a
                GitHub sigue siendo una operación independiente.
              </div>
            </div>
            <div className="publish-items">
              {changed.map((r) => (
                <div key={r.path}>
                  <strong>{r.title}</strong>
                  <small>
                    {collection(r.collection)} ·{' '}
                    {r.deleted ? 'Se eliminará' : 'Actualización'}
                  </small>
                </div>
              ))}
              {boot.pending_images.map((i) => (
                <div key={i.path}>
                  <strong>{i.name}</strong>
                  <small>Imagen nueva</small>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button className="button" onClick={() => setPublish(false)}>
                Seguir revisando
              </button>
              <button
                className="button primary"
                disabled={!count}
                onClick={() => startJob('publish')}
              >
                <GitBranch size={16} />
                Validar y enviar
              </button>
            </div>
          </div>
        </Modal>
      )}
      {job && (
        <Modal
          title={
            job.kind === 'publish' ? 'Envío a GitHub' : 'Vista previa de Astro'
          }
          onClose={() => setJob(null)}
        >
          <div className="modal-body">
            {['queued', 'running'].includes(job.state) ? (
              <div className="job-progress">
                <LoaderCircle className="spinning" />
                <span>Validando contenido y compilando Astro…</span>
              </div>
            ) : job.state === 'failed' ? (
              <div className="error-box">{job.result.error}</div>
            ) : (
              <div className="notice">
                <Check />
                Operación completada.
              </div>
            )}
            {job.state === 'succeeded' && job.result.url && (
              <a
                className="button primary"
                href={job.result.url}
                target="_blank"
                rel="noopener"
              >
                <Eye size={16} />
                Abrir vista previa real
              </a>
            )}
            <details open={job.state === 'failed'}>
              <summary>Detalles de la operación</summary>
              <pre className="log">{job.log || 'Preparando operación…'}</pre>
            </details>
          </div>
        </Modal>
      )}
    </>
  );
}
/** Present live content counts and useful next steps instead of sample dashboard data. */
function Home({
  boot,
  onOpen,
  onView,
  onNew,
}: {
  boot: Bootstrap;
  onOpen: (path: string) => void;
  onView: (view: string) => void;
  onNew: (kind: string) => void;
}) {
  const records = boot.records.filter((r) => !r.deleted),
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
  const stats = [
    [
      'Personas',
      records.filter((r) => r.collection === 'people').length,
      'Perfiles del directorio',
      Users,
    ],
    [
      'Artículos',
      records.filter((r) => r.collection === 'blog').length,
      `${drafts.length} borradores por revisar`,
      FilePenLine,
    ],
    [
      'Proyectos',
      records.filter((r) => r.collection === 'projects').length,
      'Investigación y colaboración',
      FolderKanban,
    ],
    [
      'Cambios pendientes',
      changes.length + boot.pending_images.length,
      'Guardados en el espacio editorial',
      Layers,
    ],
  ] as const;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">TU ESPACIO EDITORIAL</span>
          <h1>Hola, {boot.user.name.split(' ')[0]}.</h1>
          <p>
            Las personas, los proyectos y las ideas de OEG, en un solo lugar.
          </p>
        </div>
        <span className="section-summary">
          <Clock size={16} />
          {new Date().toLocaleDateString('es-ES', { dateStyle: 'long' })}
        </span>
      </div>
      <section className="welcome">
        <div>
          <span className="eyebrow">INVESTIGACIÓN QUE SE COMPARTE</span>
          <h2>Tu próxima historia merece un buen espacio.</h2>
          <p>
            Escribe con formato, da contexto a las imágenes y comprueba el
            resultado real antes de publicarlo.
          </p>
          <button className="button primary" onClick={() => onNew('blog')}>
            <FilePenLine size={17} />
            Escribir un artículo
          </button>
        </div>
        <div className="welcome-icon">
          <Network size={55} />
        </div>
      </section>
      <div className="stats">
        {stats.map(([name, value, note, Icon]) => (
          <div className="stat" key={name}>
            <div className="stat-top">
              {name}
              <Icon />
            </div>
            <strong>{value}</strong>
            <small>{note}</small>
          </div>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>En tu mesa de edición</h2>
            <button className="text-button" onClick={() => onView('changes')}>
              Ver cambios pendientes
            </button>
          </div>
          {recent.map((row) => (
            <div className="content-row" key={row.path}>
              {row.photo ? (
                <img className="row-image" src={imageUrl(row.photo)} alt="" />
              ) : (
                <span className="row-image">
                  <FilePenLine />
                </span>
              )}
              <div className="row-info">
                <button
                  className="link-button row-title"
                  onClick={() => onOpen(row.path)}
                >
                  {row.title}
                </button>
                <div className="row-subtitle">
                  {
                    boot.collections.find((c) => c.key === row.collection)
                      ?.label
                  }
                </div>
              </div>
              <Badge row={row} />
              <button
                className="icon-button"
                title={'Editar ' + row.title}
                onClick={() => onOpen(row.path)}
              >
                <FilePenLine size={17} />
              </button>
            </div>
          ))}
        </section>
        <div>
          <section className="panel">
            <div className="panel-header">
              <h2>¿Qué quieres crear?</h2>
            </div>
            <div className="panel-body">
              {[
                [
                  'blog',
                  'Nuevo artículo',
                  'Una noticia, una idea o un resultado.',
                  FilePenLine,
                ],
                [
                  'people',
                  'Añadir una persona',
                  'Su trayectoria y su investigación.',
                  Users,
                ],
                [
                  'projects',
                  'Nuevo proyecto',
                  'Un espacio para la próxima colaboración.',
                  FolderKanban,
                ],
              ].map(([key, title, description, Icon]: Value) => (
                <button
                  className="quick-action"
                  key={key}
                  onClick={() => onNew(key)}
                >
                  <span>
                    <Icon size={19} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                </button>
              ))}
            </div>
          </section>
          <div className="notice">
            <Eye size={20} />
            <div>
              <strong>
                {boot.local_preview.enabled
                  ? 'Tus cambios se ven en local'
                  : 'Un flujo editorial claro'}
              </strong>
              <br />
              {boot.local_preview.enabled
                ? 'Los borradores válidos se reflejan automáticamente en la web de desarrollo.'
                : 'Guarda, revisa la vista real y envía a GitHub cuando esté listo.'}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
/** Distinguish staged changes, draft articles and public metadata states. */
function Badge({ row }: { row: Row }) {
  return (
    <span
      className={
        'badge ' +
        (row.deleted
          ? 'red'
          : row.changed || row.status === 'draft'
            ? 'amber'
            : row.status === 'published'
              ? 'green'
              : '')
      }
    >
      {row.deleted
        ? 'Se eliminará'
        : row.changed
          ? 'Pendiente de envío'
          : row.status === 'draft'
            ? 'Borrador'
            : row.status === 'published'
              ? 'Publicado'
              : 'En el catálogo'}
    </span>
  );
}
/** Offer a paginated, searchable catalog with human names and portrait thumbnails. */
function Catalog({
  boot,
  collection,
  onOpen,
  onPublish,
  onPreview,
  onNew,
}: {
  boot: Bootstrap;
  collection: string;
  onOpen: (path: string) => void;
  onPublish: () => void;
  onPreview: () => void;
  onNew: () => void;
}) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all'),
    [page, setPage] = useState(0);
  useEffect(() => {
    setQuery('');
    setFilter('all');
    setPage(0);
  }, [collection]);
  const pending = collection === 'changes',
    all = boot.records.filter((r) =>
      pending ? r.changed : r.collection === collection,
    ),
    rows = all
      .filter(
        (r) =>
          r.title.toLocaleLowerCase().includes(query.toLocaleLowerCase()) ||
          r.id.toLowerCase().includes(query.toLowerCase()),
      )
      .filter(
        (r) =>
          filter === 'all' ||
          (filter === 'changed' ? r.changed : r.status === filter),
      ),
    title = pending
      ? 'Cambios pendientes'
      : boot.collections.find((c) => c.key === collection)?.label;
  const count =
    boot.records.filter((r) => r.changed).length + boot.pending_images.length;
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {pending ? 'REVISAR Y PUBLICAR' : 'CONTENIDO DE LA WEB'}
          </span>
          <h1>{title}</h1>
          <p>
            {pending
              ? 'Borradores guardados e imágenes preparadas para el próximo envío.'
              : 'Nombres claros, relaciones conectadas y toda la información de cada registro.'}
          </p>
        </div>
        <div className="heading-actions">
          {pending ? (
            <>
              <button className="button" onClick={onPreview}>
                <Eye size={16} />
                Vista previa compilada
              </button>
              <button
                className="button primary"
                disabled={!count || !boot.user.permissions.includes('publish')}
                onClick={onPublish}
              >
                <GitBranch size={16} />
                Enviar a GitHub
              </button>
            </>
          ) : (
            !['config', 'translations'].includes(collection) && (
              <button className="button primary" onClick={onNew}>
                <Plus size={16} />
                Crear registro
              </button>
            )
          )}
        </div>
      </div>
      {pending && (
        <div className="notice">
          <GitBranch size={18} />
          <div>
            Destino: <strong>{boot.branch}</strong>. Los cambios locales no
            necesitan push para verse en desarrollo. El envío crea un commit; no
            configura CI/CD.
          </div>
        </div>
      )}
      <div className="toolbar">
        <label className="search">
          <Search size={18} />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
            placeholder="Buscar por nombre o título…"
          />
        </label>
        <select
          aria-label="Estado editorial"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        >
          <option value="all">Todos los estados</option>
          <option value="changed">Con cambios pendientes</option>
          {collection === 'blog' && (
            <>
              <option value="draft">Borradores</option>
              <option value="published">Publicados</option>
            </>
          )}
        </select>
        <span className="list-count">{rows.length} registros</span>
      </div>
      {pending && boot.pending_images.length > 0 && (
        <div className="notice">
          <Image size={18} />
          <div>
            <strong>{boot.pending_images.length} imágenes nuevas</strong>
            <br />
            {boot.pending_images.map((i) => i.name).join(' · ')}
          </div>
        </div>
      )}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Contenido</th>
              <th>Tipo</th>
              <th>Estado editorial</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.slice(page * 20, (page + 1) * 20).map((row) => {
              const Icon = icons[row.collection] || FilePenLine;
              return (
                <tr key={row.path}>
                  <td>
                    <div className="entity-cell">
                      {row.photo ? (
                        <img
                          className="row-image"
                          src={imageUrl(row.photo)}
                          alt=""
                        />
                      ) : (
                        <span className="row-image">
                          <Icon size={19} />
                        </span>
                      )}
                      <button
                        className="link-button"
                        title={`Identificador interno: ${row.id}`}
                        onClick={() => onOpen(row.path)}
                      >
                        {row.title}
                      </button>
                    </div>
                  </td>
                  <td className="muted">
                    {
                      boot.collections.find((c) => c.key === row.collection)
                        ?.label
                    }
                  </td>
                  <td>
                    <Badge row={row} />
                  </td>
                  <td>
                    <button
                      className="button small"
                      onClick={() => onOpen(row.path)}
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && (
          <div className="empty">
            <Search />
            <h3>No hay resultados</h3>
            <p>Prueba otra búsqueda o crea un nuevo contenido.</p>
          </div>
        )}
      </div>
      <div className="pagination">
        <span>
          {rows.length
            ? `${page * 20 + 1}–${Math.min((page + 1) * 20, rows.length)} de ${rows.length}`
            : 'Sin registros'}
        </span>
        <div>
          <button
            className="button small"
            disabled={!page}
            onClick={() => setPage(page - 1)}
          >
            Anterior
          </button>
          <button
            className="button small"
            disabled={(page + 1) * 20 >= rows.length}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </button>
        </div>
      </div>
    </>
  );
}
/** Expose actor-attributed edits and durable background build outcomes. */
function Activity({
  boot,
  onJob,
}: {
  boot: Bootstrap;
  onJob: (job: Job) => void;
}) {
  const actions: Record<string, string> = {
    save: 'Guardó un borrador',
    upload: 'Subió una imagen',
    publish: 'Envió cambios a GitHub',
    preview: 'Compiló una vista previa',
    delete: 'Marcó una eliminación',
    discard: 'Descartó un borrador',
    archive: 'Archivó un registro',
    restore: 'Restauró un registro',
    account: 'Actualizó una cuenta',
    role: 'Actualizó un rol',
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">TRAZABILIDAD EDITORIAL</span>
          <h1>Actividad y publicaciones</h1>
          <p>Quién cambió qué, y qué operaciones han terminado.</p>
        </div>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Actividad del equipo</h2>
          </div>
          <div className="panel-body">
            {boot.activity.map((activity, index) => (
              <div className="activity-item" key={index}>
                <span className="avatar">
                  {(activity.actor__username || 'O')[0].toUpperCase()}
                </span>
                <div>
                  <p>
                    <strong>{activity.actor__username || 'Sistema'}</strong> ·{' '}
                    {actions[activity.action] || activity.action}
                  </p>
                  <p className="muted">
                    {boot.records.find((r) => r.path === activity.target)
                      ?.title || activity.target}
                  </p>
                  <small>
                    {new Date(activity.created_at).toLocaleString('es-ES', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <div className="panel-header">
            <h2>Compilaciones y envíos</h2>
          </div>
          <div className="panel-body">
            {boot.jobs.map((job) => (
              <div className="activity-item" key={job.id}>
                <div style={{ flex: 1 }}>
                  <strong>
                    {job.kind === 'preview' ? 'Vista previa' : 'Envío a GitHub'}
                  </strong>
                  <small style={{ display: 'block' }}>
                    {job.created_at &&
                      new Date(job.created_at).toLocaleString('es-ES', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                  </small>
                </div>
                <button
                  className="button small"
                  onClick={async () =>
                    onJob(await api<Job>('/api/jobs?id=' + job.id))
                  }
                >
                  {
                    (
                      {
                        queued: 'En cola',
                        running: 'En curso',
                        succeeded: 'Completado',
                        failed: 'Error',
                      } as Record<string, string>
                    )[job.state]
                  }
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
/** Render sign-in in React while Django retains password checks, throttling and CSRF. */
function Login({ onSuccess }: { onSuccess: () => void }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  /** Sign in through Django with CSRF checks and present authentication errors. */
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/login/', new FormData(event.currentTarget));
      onSuccess();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <div className="login-art">
        <div className="brand">
          <span className="brand-mark">O</span>
          <span>
            OEG <b>Studio</b>
          </span>
        </div>
        <div className="login-copy">
          <span className="eyebrow">ONTOLOGY ENGINEERING GROUP · UPM</span>
          <h1>
            Las buenas ideas
            <br />
            merecen un
            <br />
            buen espacio.
          </h1>
          <p>
            Las personas, la investigación y las historias que conectan a OEG.
          </p>
        </div>
        <div className="orbit orbit-a" />
        <span className="art-caption">Conectar. Investigar. Compartir.</span>
      </div>
      <main className="login-form">
        <div className="login-card">
          <span className="eyebrow">ESPACIO EDITORIAL</span>
          <h2>Bienvenido a OEG Studio</h2>
          <p>Inicia sesión con tu cuenta del equipo.</p>
          <form onSubmit={submit}>
            <label>
              Usuario
              <input
                name="username"
                autoComplete="username"
                required
                autoFocus
              />
            </label>
            <label>
              Contraseña
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            {error && (
              <p className="error-box" role="alert">
                {error}
              </p>
            )}
            <button className="button primary" disabled={busy}>
              {busy ? 'Entrando…' : 'Entrar al espacio'}
            </button>
          </form>
          <p className="muted">
            ¿Necesitas acceso? Contacta con la persona que administra el
            espacio.
          </p>
        </div>
      </main>
    </div>
  );
}
