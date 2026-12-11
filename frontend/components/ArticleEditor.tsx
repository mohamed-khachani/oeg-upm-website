import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import {
  ArrowUp,
  ArrowDown,
  ImagePlus,
  Plus,
  Trash2,
  Code2,
  Eye,
  PanelLeft,
  MapPin,
  Workflow,
  MessageSquare,
  FileCode2,
  Check,
  Save,
} from 'lucide-react';
import type { Article, Segment, RecordData, Value, Media } from '../types';
import { api, imageUrl, loadRecord } from '../api';
import { Modal } from './Modal';
import { RichText } from './RichText';
const LazySourceEditor = lazy(() =>
  import('./SourceEditor').then((module) => ({ default: module.SourceEditor })),
);
/** Download the precise source editor only when a code view is actually opened. */
function SourceEditor(props: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Suspense
      fallback={<div className="loading">Preparando la vista de código…</div>}
    >
      <LazySourceEditor {...props} />
    </Suspense>
  );
}

import { ImageField } from './ImageField';
import { MediaLibrary } from './MediaLibrary';
import { serializeArticle, resolveMedia } from '../lib/article';
/** Provide a focused, full-size visual writing space with contextual blocks and the real-site preview. */
export function ArticleEditor({
  record,
  onChange,
  onSave,
  onClose,
  onNotice,
  localUrl,
  saveStatus,
}: {
  record: RecordData;
  onChange: (bodies: Record<string, string>) => void;
  onSave: () => Promise<boolean>;
  onClose: () => void;
  onNotice: (text: string) => void;
  localUrl?: string;
  saveStatus: string;
}) {
  const [lang, setLang] = useState('es'),
    [mode, setMode] = useState<'visual' | 'source'>('visual'),
    [article, setArticle] = useState<Article | null>(null),
    [error, setError] = useState(''),
    [media, setMedia] = useState<Value>({}),
    [picker, setPicker] = useState(false),
    [preview, setPreview] = useState(true),
    [frameVersion, setFrameVersion] = useState(0);
  const bodies = useRef(record.bodies);
  bodies.current = record.bodies;
  /** Parse source on entry/language changes, without serializing an untouched document. */
  async function parse(source: string) {
    setError('');
    try {
      const result = await api<Article>('/api/article/parse', { source });
      setArticle(result);
    } catch (e) {
      setError((e as Error).message);
      setMode('source');
    }
  }
  useEffect(() => {
    parse(bodies.current[lang] || '');
  }, [lang, mode === 'visual']);
  useEffect(() => {
    loadRecord('content/config/media.json')
      .then((r) => setMedia(r.document))
      .catch(() => {});
  }, []);
  /** Save a block document while preserving untouched MDX segments. */
  function commit(next: Article) {
    setArticle(next);
    onChange({ ...bodies.current, [lang]: serializeArticle(next) });
  }
  /** Update only the selected block and mark it for literal serialization. */
  function change(id: string, patch: Partial<Segment>) {
    if (article)
      commit({
        ...article,
        segments: article.segments.map((segment) =>
          segment.id === id ? { ...segment, ...patch, changed: true } : segment,
        ),
      });
  }
  /** Append an approved text or Astro component block to the article. */
  function add(name: string, props: Value = {}, content = '') {
    const segment: Segment = {
      id: crypto.randomUUID(),
      type: name === 'markdown' ? 'markdown' : 'component',
      name,
      source: '',
      props,
      content,
      changed: true,
    };
    commit({
      imports: article?.imports || [],
      segments: [...(article?.segments || []), segment],
    });
  }
  /** Insert the chosen asset with its own credits and language-specific caption. */
  function imageSelected(image: Media) {
    add('ArticleImage', {
      image: {
        src: image.path,
        alt: image.alt,
        credit: image.credit || '',
        source: image.source || '',
        license: image.license || '',
        licenseUrl: image.licenseUrl || '',
        position: 'center',
      },
      caption: image.alt[lang] || '',
      lang,
    });
    setPicker(false);
  }
  /** Reorder article blocks without rewriting their source content. */
  function move(id: string, direction: number) {
    if (!article) return;
    const list = [...article.segments],
      index = list.findIndex((s) => s.id === id),
      target = index + direction;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    commit({ ...article, segments: list });
  }
  const route = `/${lang}/blog/${record.document.slug}/`;
  return (
    <Modal title="Editor del artículo" wide onClose={onClose}>
      <div className="writer-heading">
        <div className="writer-languages">
          <button
            className={lang === 'es' ? 'active' : ''}
            onClick={() => setLang('es')}
          >
            Español
          </button>
          <button
            className={lang === 'en' ? 'active' : ''}
            onClick={() => setLang('en')}
          >
            English
          </button>
        </div>
        <div className="writer-tools">
          <button
            className="button small"
            onClick={() => setMode(mode === 'visual' ? 'source' : 'visual')}
          >
            <Code2 size={15} />
            {mode === 'visual' ? 'Código MDX' : 'Editor visual'}
          </button>
          <label className="button small">
            Importar archivo
            <input
              type="file"
              accept=".md,.mdx"
              hidden
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (file) {
                  if (file.size > 2_000_000) {
                    onNotice('El archivo no puede superar 2 MB.');
                    return;
                  }
                  const text = await file.text();
                  onChange({ ...bodies.current, [lang]: text });
                  parse(text);
                }
              }}
            />
          </label>
          <button className="button small" onClick={() => setPreview(!preview)}>
            <Eye size={15} />
            {preview ? 'Ocultar vista previa' : 'Mostrar vista previa'}
          </button>
        </div>
      </div>
      <div className={`writer-layout ${preview ? '' : 'without-preview'}`}>
        <div className="writer-document">
          <div className="writing-title">
            <span className="eyebrow">
              {lang === 'es' ? 'VERSIÓN EN ESPAÑOL' : 'ENGLISH VERSION'}
            </span>
            <h2>{record.document.title?.[lang] || 'Tu próxima historia'}</h2>
            <p>
              Escribe con formato. Las imágenes y sus ajustes se editan juntos.
            </p>
          </div>
          {error && <div className="error-box">{error}</div>}
          {mode === 'source' ? (
            <SourceEditor
              key={lang}
              value={record.bodies[lang] || ''}
              onChange={(value) =>
                onChange({ ...bodies.current, [lang]: value })
              }
            />
          ) : !article ? (
            <div className="loading">Preparando el documento…</div>
          ) : (
            article.segments.map((segment, index) => (
              <section
                className={`editor-block ${segment.type === 'component' ? 'component-block' : ''}`}
                key={segment.id}
              >
                <div className="block-actions">
                  <button
                    title="Subir bloque"
                    disabled={!index}
                    onClick={() => move(segment.id, -1)}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    title="Bajar bloque"
                    disabled={index === article.segments.length - 1}
                    onClick={() => move(segment.id, 1)}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    title="Quitar bloque"
                    onClick={() =>
                      commit({
                        ...article,
                        segments: article.segments.filter(
                          (s) => s.id !== segment.id,
                        ),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {segment.type === 'markdown' ? (
                  <RichText
                    key={segment.id + lang}
                    value={segment.source}
                    onChange={(source) => change(segment.id, { source })}
                  />
                ) : (
                  <ComponentEditor
                    segment={segment}
                    media={media}
                    lang={lang}
                    onChange={(patch) => change(segment.id, patch)}
                    onNotice={onNotice}
                  />
                )}
              </section>
            ))
          )}
          {mode === 'visual' && article && (
            <div className="insert-blocks">
              <span>Añadir al artículo</span>
              <button onClick={() => add('markdown')}>
                <Plus size={16} />
                Texto
              </button>
              <button onClick={() => setPicker(true)}>
                <ImagePlus size={16} />
                Imagen
              </button>
              <button
                onClick={() =>
                  add(
                    'Callout',
                    {
                      title:
                        lang === 'es'
                          ? 'Una idea para recordar'
                          : 'A useful idea',
                    },
                    lang === 'es'
                      ? 'Escribe aquí tu mensaje.'
                      : 'Write your message here.',
                  )
                }
              >
                <MessageSquare size={16} />
                Aviso
              </button>
              <button
                onClick={() =>
                  add('PipelineDiagram', {
                    title: 'Del dato al conocimiento',
                    caption: '',
                    stages: [
                      { title: 'Datos', detail: 'El punto de partida' },
                      { title: 'Modelo', detail: 'El significado' },
                      { title: 'Conocimiento', detail: 'El resultado' },
                    ],
                  })
                }
              >
                <Workflow size={16} />
                Diagrama
              </button>
              <button
                onClick={() =>
                  add('GoogleMap', {
                    title: 'OEG · CESVIMA',
                    query: '40.404347,-3.834653',
                    caption: 'Campus de Montegancedo',
                    lang,
                  })
                }
              >
                <MapPin size={16} />
                Mapa
              </button>
              <button
                onClick={() =>
                  add('GitHubCode', {
                    repository: '',
                    file: '',
                    commit: '',
                    code: '',
                    attribution: '',
                    licenseName: '',
                    licenseFile: 'LICENSE',
                    language: 'python',
                    lang,
                  })
                }
              >
                <FileCode2 size={16} />
                GitHub
              </button>
            </div>
          )}
        </div>
        {preview && (
          <aside className="writer-preview">
            <div className="writer-preview-header">
              <div>
                <strong>Así se ve en la web</strong>
                <small>
                  {localUrl
                    ? 'Vista local · se actualiza al guardar'
                    : 'Compila una vista previa desde la ficha del artículo'}
                </small>
              </div>
              <button
                className="icon-button"
                onClick={async () => {
                  if (await onSave()) setFrameVersion((v) => v + 1);
                }}
                title="Guardar y actualizar vista previa"
              >
                <Eye size={17} />
              </button>
            </div>
            {localUrl ? (
              <iframe
                key={frameVersion}
                src={localUrl + route}
                title="Vista real del artículo en Astro"
              />
            ) : (
              <div className="empty">
                <Eye />
                <p>
                  Abre el proyecto con <code>./dev.sh</code> para ver los
                  cambios locales automáticamente.
                </p>
              </div>
            )}
          </aside>
        )}
      </div>
      <footer className="writer-footer">
        <span className={saveStatus === 'Guardado' ? 'saved' : ''}>
          <Check size={15} />
          {saveStatus} · Markdown / MDX
        </span>
        <button
          className="button primary"
          onClick={async () => {
            await onSave();
          }}
        >
          <Save size={16} />
          Guardar ahora
        </button>
      </footer>
      {picker && (
        <Modal
          title="Añadir imagen al artículo"
          wide
          onClose={() => setPicker(false)}
        >
          <div className="modal-body">
            <MediaLibrary onSelect={imageSelected} onNotice={onNotice} />
          </div>
        </Modal>
      )}
    </Modal>
  );
}
/** Render each approved component as contextual fields, keeping its raw fallback available. */
function ComponentEditor({
  segment,
  media,
  lang,
  onChange,
  onNotice,
}: {
  segment: Segment;
  media: Value;
  lang: string;
  onChange: (patch: Partial<Segment>) => void;
  onNotice: (text: string) => void;
}) {
  const props = segment.props || {};
  /** Update one literal property in the component currently being edited. */
  function set(key: string, value: Value) {
    onChange({ props: { ...props, [key]: value } });
  }
  const names: Record<string, string> = {
    ArticleImage: 'Imagen del artículo',
    GoogleMap: 'Mapa de Google Maps',
    PipelineDiagram: 'Diagrama del proceso',
    GraphDiagram: 'Grafo de conocimiento',
    Callout: 'Mensaje destacado',
    GitHubCode: 'Código de GitHub',
  };
  return (
    <div className="contextual-block">
      <div className="component-heading">
        <strong>{names[segment.name || ''] || segment.name}</strong>
        <small>Componente de la web</small>
      </div>
      {segment.name === 'ArticleImage' ? (
        <>
          <ImageField
            object
            value={resolveMedia(props.image, media)}
            onChange={(image) => set('image', image)}
            onNotice={onNotice}
          />
          <label className="field">
            Pie de esta imagen
            <input
              value={props.caption || ''}
              onChange={(e) => set('caption', e.target.value)}
            />
          </label>
        </>
      ) : segment.name === 'Callout' ? (
        <>
          <label className="field">
            Título del aviso
            <input
              value={props.title || ''}
              onChange={(e) => set('title', e.target.value)}
            />
          </label>
          <RichText
            compact
            value={segment.content || ''}
            onChange={(content) => onChange({ content })}
          />
        </>
      ) : segment.name === 'GoogleMap' ? (
        <>
          <div className="map-editor-visual">
            <MapPin size={30} />
            <span>Google Maps</span>
            <strong>{props.title || 'Ubicación'}</strong>
          </div>
          <div className="localized">
            <label className="field">
              Nombre del lugar
              <input
                value={props.title || ''}
                onChange={(e) => set('title', e.target.value)}
              />
            </label>
            <label className="field">
              Dirección o coordenadas
              <input
                value={props.query || ''}
                onChange={(e) => set('query', e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            Pie del mapa
            <input
              value={props.caption || ''}
              onChange={(e) => set('caption', e.target.value)}
            />
          </label>
        </>
      ) : segment.name === 'PipelineDiagram' ? (
        <>
          <label className="field">
            Título del diagrama
            <input
              value={props.title || ''}
              onChange={(e) => set('title', e.target.value)}
            />
          </label>
          <div className="diagram-stages">
            {(props.stages || []).map((stage: Value, index: number) => (
              <div key={index}>
                <span>{index + 1}</span>
                <input
                  aria-label="Nombre del paso"
                  value={stage.title || ''}
                  onChange={(e) =>
                    set(
                      'stages',
                      props.stages.map((s: Value, i: number) =>
                        i === index ? { ...s, title: e.target.value } : s,
                      ),
                    )
                  }
                />
                <textarea
                  aria-label="Descripción del paso"
                  value={stage.detail || ''}
                  onChange={(e) =>
                    set(
                      'stages',
                      props.stages.map((s: Value, i: number) =>
                        i === index ? { ...s, detail: e.target.value } : s,
                      ),
                    )
                  }
                />
                <button
                  className="text-button"
                  onClick={() =>
                    set(
                      'stages',
                      props.stages.filter((_: Value, i: number) => i !== index),
                    )
                  }
                >
                  Quitar paso
                </button>
              </div>
            ))}
          </div>
          <button
            className="button small"
            onClick={() =>
              set('stages', [
                ...(props.stages || []),
                { title: '', detail: '' },
              ])
            }
          >
            <Plus size={14} />
            Añadir paso
          </button>
          <label className="field">
            Pie del diagrama
            <input
              value={props.caption || ''}
              onChange={(e) => set('caption', e.target.value)}
            />
          </label>
        </>
      ) : segment.name === 'GitHubCode' ? (
        <>
          <div className="localized">
            {[
              ['repository', 'Repositorio (organización/nombre)'],
              ['file', 'Archivo en el repositorio'],
              ['commit', 'Commit completo (40 caracteres)'],
              ['attribution', 'Autoría del código'],
              ['licenseName', 'Licencia'],
              ['licenseFile', 'Archivo de licencia'],
            ].map(([key, title]) => (
              <label className="field" key={key}>
                {title}
                <input
                  value={typeof props[key] === 'string' ? props[key] : ''}
                  onChange={(e) => set(key, e.target.value)}
                />
              </label>
            ))}
          </div>
          <label className="field">
            Código
            {props.code?.$expression ? (
              <small>
                Se conserva el archivo original: {props.code.$expression}.
                Puedes sustituirlo por código escrito aquí.
              </small>
            ) : null}
            <textarea
              className="code-input"
              rows={8}
              value={typeof props.code === 'string' ? props.code : ''}
              onChange={(e) => set('code', e.target.value)}
            />
          </label>
        </>
      ) : (
        <>
          <p className="muted">
            Este bloque conserva su código original. Puedes editarlo sin
            modificar los demás bloques.
          </p>
          <SourceEditor
            value={segment.source}
            onChange={(source) => onChange({ source, changed: false })}
          />
        </>
      )}
      {segment.name !== 'ArticleImage' && segment.name !== 'Callout' && (
        <small className="field-hint">
          El diseño definitivo se muestra en la vista real de Astro.
        </small>
      )}
    </div>
  );
}
