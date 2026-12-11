import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import {
  ArrowLeft,
  Save,
  Check,
  LoaderCircle,
  Eye,
  FilePenLine,
  Info,
  ChevronDown,
  Trash2,
  Archive,
  RotateCcw,
  Code2,
  Image as ImageIcon,
  Users,
  Calendar,
  Link2,
  Settings2,
} from 'lucide-react';
import { api, loadRecord, today } from '../api';
import { groups, label } from '../labels';
import type { Bootstrap, RecordData, Value } from '../types';
import { Field } from '../components/Field';
import { recordRoute } from '../lib/records';
const ArticleEditor = lazy(() =>
  import('../components/ArticleEditor').then((module) => ({
    default: module.ArticleEditor,
  })),
);
import { Modal } from '../components/Modal';
/** Changes to documents are compared independently from their optimistic-lock version. */
const signature = (record: RecordData) =>
  JSON.stringify([record.document, record.bodies, record.deleted]);
/** Arrange complete records into readable editorial sections with automatic local draft saves. */
export function RecordPage({
  initial,
  boot,
  onBack,
  onOpen,
  onNotice,
  onSaved,
  onPreview,
  onGuard,
}: {
  initial: RecordData;
  boot: Bootstrap;
  onBack: () => void;
  onOpen: (path: string) => void;
  onNotice: (text: string) => void;
  onSaved: () => void;
  onPreview: () => void;
  onGuard: (guard: (() => Promise<boolean>) | null) => void;
}) {
  const [record, setRecord] = useState(initial),
    [status, setStatus] = useState(
      initial.version ? 'Guardado' : 'Sin cambios',
    ),
    [writer, setWriter] = useState(false),
    [advanced, setAdvanced] = useState(false),
    [json, setJson] = useState(''),
    [archive, setArchive] = useState(false),
    [departure, setDeparture] = useState(today());
  const current = useRef(record),
    saved = useRef(signature(initial)),
    running = useRef<Promise<boolean> | null>(null),
    alive = useRef(true);
  current.current = record;
  const editable = boot.user.permissions.includes('edit'),
    blog = record.path.includes('/blog/'),
    digest = signature(record);
  const dirty = digest !== saved.current;
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  /** Serialize concurrent saves and keep typing that happens while a save is in flight. */
  async function save(quiet = false): Promise<boolean> {
    if (running.current) await running.current;
    const snapshot = structuredClone(current.current),
      snapshotDigest = signature(snapshot);
    if (snapshotDigest === saved.current) return true;
    if (!editable) return false;
    setStatus('Guardando…');
    const task = (async () => {
      try {
        const result = await api<{ version: number }>('/api/record', snapshot);
        if (alive.current) {
          setRecord((previous) => ({ ...previous, version: result.version }));
          saved.current = snapshotDigest;
          setStatus('Guardado');
          onSaved();
        }
        return true;
      } catch (error) {
        if (alive.current)
          setStatus(
            (error as Error & { status: number }).status === 409
              ? 'Conflicto de edición'
              : 'Hay datos por completar',
          );
        if (!quiet) onNotice((error as Error).message);
        return false;
      } finally {
        running.current = null;
      }
    })();
    running.current = task;
    return task;
  }
  useEffect(() => {
    if (!editable || digest === saved.current) return;
    setStatus('Cambios sin guardar');
    const timer = setTimeout(() => {
      save(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, [digest]);
  useEffect(() => {
    onGuard(async () => {
      if (signature(current.current) === saved.current) return true;
      if (await save()) return true;
      return confirm(
        'El borrador tiene datos incompletos. ¿Salir sin guardar los últimos cambios?',
      );
    });
    return () => onGuard(null);
  }, []);
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      if (signature(current.current) !== saved.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', guard);
    return () => window.removeEventListener('beforeunload', guard);
  }, []);
  /** Update a metadata field and choose a publication date when publishing a draft. */
  function change(key: string, value: Value) {
    setRecord((previous) => {
      const document = { ...previous.document, [key]: value };
      if (key === 'status' && value === 'published' && !document.publishedAt)
        document.publishedAt = today();
      return { ...previous, document };
    });
  }
  /** Save pending edits before leaving, retaining incomplete input unless explicitly discarded. */
  async function back() {
    if (dirty && !(await save())) {
      if (
        !confirm(
          'El borrador tiene datos incompletos. ¿Salir sin guardar los últimos cambios?',
        )
      )
        return;
    }
    onBack();
  }
  /** Stage the archive or restore operation after saving the current record. */
  async function move() {
    if (!(await save())) return;
    try {
      const result = await api<{ path: string }>('/api/move', {
        path: record.path,
        version: current.current.version,
        date: departure,
      });
      setArchive(false);
      onSaved();
      onOpen(result.path);
    } catch (error) {
      onNotice((error as Error).message);
    }
  }
  const title =
    record.document.title?.es ||
    record.document.title?.en ||
    boot.records.find((row) => row.path === record.path)?.title ||
    label(record.path.split('/').at(-1)?.replace('.json', '') || 'Contenido');
  const keys = Object.keys(record.schema.properties || {});
  const assigned = new Set(Object.values(groups).flat());
  const extras = keys.filter(
    (key) =>
      !assigned.has(key) && !['id', 'slug', 'schemaVersion'].includes(key),
  );
  const sections: [string, string, string[], React.ComponentType<any>][] = [
    ['primary', 'Información principal', groups.primary, FilePenLine],
    ['media', 'Imágenes y presentación', groups.media, ImageIcon],
    ['relations', 'Personas y conexiones', groups.relations, Users],
    ['publication', 'Publicación y estado', groups.publication, Calendar],
    ['links', 'Enlaces y referencias', groups.links, Link2],
    ['extra', 'Datos complementarios', extras, Settings2],
  ];
  const controls = (names: string[]) =>
    names
      .filter(
        (name) =>
          record.schema.properties?.[name] &&
          !(name === 'photoPosition' && record.schema.properties?.photo),
      )
      .map((name) => (
        <Field
          key={name}
          name={name}
          schema={record.schema.properties![name]}
          position={
            name === 'photo' ? record.document.photoPosition : undefined
          }
          onPosition={
            name === 'photo' && record.schema.properties?.photoPosition
              ? (value) => change('photoPosition', value)
              : undefined
          }
          value={record.document[name]}
          onChange={(value) => change(name, value)}
          required={record.schema.required?.includes(name)}
          rows={boot.records}
          onNotice={onNotice}
        />
      ));
  return (
    <>
      <header className="record-top">
        <div className="record-title">
          <button className="icon-button" onClick={back} aria-label="Volver">
            <ArrowLeft />
          </button>
          <div>
            <span className="eyebrow">EDICIÓN DE CONTENIDO</span>
            <h1>{title}</h1>
          </div>
        </div>
        <div className="record-actions">
          <span
            className={`save-status ${status === 'Guardado' ? 'saved' : ''}`}
          >
            {status === 'Guardando…' ? (
              <LoaderCircle className="spinning" size={15} />
            ) : (
              <Check size={15} />
            )}{' '}
            {status}
          </span>
          <button
            className="button"
            onClick={() =>
              boot.local_preview.enabled
                ? window.open(
                    boot.local_preview.url + recordRoute(record),
                    '_blank',
                    'noopener',
                  )
                : onPreview()
            }
          >
            <Eye size={16} />
            Ver en la web
          </button>
          <button
            className="button primary"
            onClick={() => save()}
            disabled={!editable || status === 'Guardando…'}
          >
            <Save size={16} />
            Guardar ahora
          </button>
        </div>
      </header>
      {boot.local_preview.enabled && (
        <div className="local-live-banner">
          <span className="live-dot" />
          <div>
            <strong>Vista local en directo</strong>
            <span>
              Los cambios válidos se guardan automáticamente y aparecen en la
              web local, sin push.
            </span>
          </div>
          <a
            href={boot.local_preview.url + recordRoute(record)}
            target="_blank"
            rel="noopener"
          >
            Abrir vista local
          </a>
        </div>
      )}
      {record.deleted && (
        <div className="error-box">
          Este registro se eliminará al enviar los cambios a GitHub.
        </div>
      )}
      <div className="record-layout">
        <main className="record-fields">
          {blog && (
            <section className="article-launch">
              <div className="article-launch-art">
                <FilePenLine size={30} />
              </div>
              <div>
                <span className="eyebrow">EL CONTENIDO DE TU HISTORIA</span>
                <h2>Escribe y revisa tu artículo.</h2>
                <p>
                  Editor visual en pantalla amplia, imágenes con ajustes junto a
                  ellas y vista real del blog.
                </p>
                <div className="article-language-status">
                  <span>
                    Español ·{' '}
                    {record.bodies.es?.trim()
                      ? 'Con contenido'
                      : 'Por escribir'}
                  </span>
                  <span>
                    English ·{' '}
                    {record.bodies.en?.trim() ? 'With content' : 'To write'}
                  </span>
                </div>
              </div>
              <button
                className="button primary"
                onClick={() => setWriter(true)}
              >
                <FilePenLine size={17} />
                Abrir editor
              </button>
            </section>
          )}
          {record.schema.type === 'array' ? (
            <section className="form-section">
              <header>
                <h2>Elementos de la configuración</h2>
              </header>
              <div className="form-section-body">
                <Field
                  name="content"
                  schema={record.schema}
                  value={record.document}
                  onChange={(document) =>
                    setRecord((previous) => ({ ...previous, document }))
                  }
                  rows={boot.records}
                  required
                  onNotice={onNotice}
                />
              </div>
            </section>
          ) : !record.schema.properties ? (
            <section className="form-section">
              <header>
                <h2>Textos de la interfaz</h2>
              </header>
              <div className="form-section-body">
                <Field
                  name="content"
                  schema={record.schema}
                  value={record.document}
                  onChange={(document) =>
                    setRecord((previous) => ({ ...previous, document }))
                  }
                  rows={boot.records}
                  required
                  onNotice={onNotice}
                />
              </div>
            </section>
          ) : (
            sections
              .filter(([, , names]) =>
                names.some((name) => record.schema.properties?.[name]),
              )
              .map(([key, title, names, Icon]) => (
                <section
                  className="form-section"
                  id={'section-' + key}
                  key={key}
                >
                  <header>
                    <span className="section-icon">
                      <Icon size={18} />
                    </span>
                    <div>
                      <h2>{title}</h2>
                      <small>
                        {
                          (
                            {
                              primary:
                                'Lo esencial para presentar este contenido.',
                              media:
                                'Las imágenes y sus ajustes, en un mismo lugar.',
                              relations:
                                'Selecciona nombres del catálogo o añade colaboradores externos.',
                              publication:
                                'Decide cuándo y dónde aparece en la web.',
                              links: 'Sitios oficiales, perfiles y fuentes.',
                              extra:
                                'Otros metadatos disponibles para este registro.',
                            } as Record<string, string>
                          )[key]
                        }
                      </small>
                    </div>
                  </header>
                  <div className="form-section-body">
                    {key === 'extra' ? (
                      <details className="technical-details">
                        <summary>
                          Ver datos complementarios y del catálogo
                        </summary>
                        <div>{controls(names)}</div>
                      </details>
                    ) : (
                      controls(names)
                    )}
                  </div>
                </section>
              ))
          )}
        </main>
        <aside className="record-aside">
          <div className="aside-card">
            <h3>En esta ficha</h3>
            {blog && (
              <button onClick={() => setWriter(true)}>
                <FilePenLine size={16} />
                Contenido del artículo
              </button>
            )}
            {sections
              .filter(([, , names]) =>
                names.some((name) => record.schema.properties?.[name]),
              )
              .map(([key, title, , Icon]) => (
                <a href={'#section-' + key} key={key}>
                  <Icon size={16} />
                  {title}
                </a>
              ))}
          </div>
          <div className="aside-card">
            <h3>Flujo editorial</h3>
            <p>
              Guardar prepara el contenido. Enviar a GitHub crea un commit; el
              despliegue sigue siendo independiente.
            </p>
            <span className="badge blue">Revisión {record.version}</span>
          </div>
          <div className="aside-card record-utilities">
            <h3>Herramientas del registro</h3>
            <button
              onClick={() => {
                setJson(JSON.stringify(record.document, null, 2));
                setAdvanced(true);
              }}
            >
              <Code2 size={16} />
              Datos avanzados (JSON)
            </button>
            {/content\/(people|opportunities)\/(active|archive)\//.test(
              record.path,
            ) && (
              <button onClick={() => setArchive(true)}>
                <Archive size={16} />
                {record.path.includes('/archive/')
                  ? 'Restaurar registro'
                  : 'Archivar registro'}
              </button>
            )}
            {record.version > 0 && (
              <button
                onClick={async () => {
                  if (
                    !confirm(
                      '¿Descartar los cambios guardados de este registro?',
                    )
                  )
                    return;
                  await api(
                    '/api/record',
                    { path: record.path, version: record.version },
                    'DELETE',
                  );
                  saved.current = digest;
                  onSaved();
                  onBack();
                }}
              >
                <RotateCcw size={16} />
                Descartar borrador
              </button>
            )}
            {boot.user.permissions.includes('delete') && (
              <button
                className="danger-text"
                onClick={async () => {
                  if (
                    !confirm(
                      '¿Marcar este registro para eliminarlo al publicar?',
                    )
                  )
                    return;
                  const next = { ...current.current, deleted: true };
                  current.current = next;
                  setRecord(next);
                  await save();
                }}
              >
                <Trash2 size={16} />
                Eliminar registro
              </button>
            )}
            <details>
              <summary>Identificadores técnicos</summary>
              <code>{record.path}</code>
              {['id', 'slug']
                .filter((key) => record.document[key])
                .map((key) => (
                  <p key={key}>
                    <strong>{label(key)}</strong>
                    <br />
                    {record.document[key]}
                  </p>
                ))}
            </details>
          </div>
        </aside>
      </div>
      {writer && (
        <Suspense
          fallback={<div className="toast">Preparando el editor visual…</div>}
        >
          <ArticleEditor
            record={record}
            onChange={(bodies) =>
              setRecord((previous) => ({ ...previous, bodies }))
            }
            onSave={() => save()}
            onClose={() => setWriter(false)}
            onNotice={onNotice}
            localUrl={
              boot.local_preview.enabled ? boot.local_preview.url : undefined
            }
            saveStatus={status}
          />
        </Suspense>
      )}{' '}
      {advanced && (
        <Modal
          title="Datos avanzados del registro"
          wide
          onClose={() => setAdvanced(false)}
        >
          <div className="modal-body">
            <p className="muted">
              Para propiedades especiales que no aparecen en los controles
              habituales. La validación sigue aplicándose al guardar.
            </p>
            <textarea
              className="json-editor"
              value={json}
              onChange={(e) => setJson(e.target.value)}
            />
            <div className="modal-actions">
              <button
                className="button primary"
                onClick={() => {
                  try {
                    const document = JSON.parse(json);
                    setRecord((previous) => ({ ...previous, document }));
                    setAdvanced(false);
                  } catch (error) {
                    onNotice('El JSON no es válido.');
                  }
                }}
              >
                Aplicar datos
              </button>
            </div>
          </div>
        </Modal>
      )}
      {archive && (
        <Modal
          title={
            record.path.includes('/archive/')
              ? 'Restaurar registro'
              : 'Archivar registro'
          }
          onClose={() => setArchive(false)}
        >
          <div className="modal-body">
            <p>
              El movimiento se guardará como un cambio pendiente de publicación.
            </p>
            {record.path.includes('/people/') &&
              !record.path.includes('/archive/') && (
                <label className="field">
                  Fecha de salida
                  <input
                    type="date"
                    value={departure}
                    onChange={(e) => setDeparture(e.target.value)}
                  />
                </label>
              )}
            <div className="modal-actions">
              <button className="button primary" onClick={move}>
                Confirmar movimiento
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
