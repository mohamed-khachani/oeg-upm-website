import { useEffect, useState } from 'react';
import { Upload, Search, ImagePlus, Copy, Check } from 'lucide-react';
import { api, imageUrl } from '../api';
import type { Media } from '../types';
import { Modal } from './Modal';
/** Browse real assets and upload sanitized images with bilingual descriptions. */
export function MediaLibrary({
  onSelect,
  onNotice,
}: {
  onSelect?: (image: Media) => void;
  onNotice: (text: string) => void;
}) {
  const [images, setImages] = useState<Media[]>([]),
    [query, setQuery] = useState(''),
    [page, setPage] = useState(0),
    [upload, setUpload] = useState(false),
    [busy, setBusy] = useState(false),
    [selected, setSelected] = useState<Media | null>(null);
  /** Refresh the authenticated media catalog after browsing or an upload. */
  async function refresh() {
    const result = await api<{ images: Media[] }>('/api/media');
    setImages(result.images);
  }
  useEffect(() => {
    refresh().catch((e) => onNotice(e.message));
  }, []);
  const matches = images.filter((i) =>
    (i.name + ' ' + i.path + ' ' + (i.alt.es || ''))
      .toLocaleLowerCase()
      .includes(query.toLocaleLowerCase()),
  );
  /** Send actual file bytes through Django's checked upload endpoint. */
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      const image = await api<Media>(
        '/api/media',
        new FormData(event.currentTarget),
      );
      await refresh();
      setUpload(false);
      if (onSelect) onSelect(image);
      else onNotice('Imagen subida y optimizada.');
    } catch (error) {
      onNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="media-browser">
      <div className="media-toolbar">
        <label className="search">
          <Search size={18} />
          <input
            placeholder="Buscar por nombre o descripción…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <button
          type="button"
          className="button primary"
          onClick={() => setUpload(true)}
        >
          <Upload size={17} />
          Subir imagen
        </button>
      </div>
      <div className="media-grid">
        {matches.slice(page * 36, (page + 1) * 36).map((image) => (
          <button
            type="button"
            className="media-card"
            key={image.path}
            onClick={() => (onSelect ? onSelect(image) : setSelected(image))}
          >
            <img
              src={imageUrl(image.path)}
              loading="lazy"
              alt={image.alt.es || image.name}
            />
            <div>
              <strong>{image.name}</strong>
              <small>
                {image.pending ? 'Pendiente de enviar' : 'Biblioteca de la web'}
              </small>
            </div>
          </button>
        ))}
      </div>
      {!matches.length && (
        <div className="empty">
          <ImagePlus />
          <h3>No hay imágenes con esa búsqueda</h3>
        </div>
      )}
      <div className="pagination">
        <span>{matches.length} imágenes</span>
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
            disabled={(page + 1) * 36 >= matches.length}
            onClick={() => setPage(page + 1)}
          >
            Siguiente
          </button>
        </div>
      </div>
      {upload && (
        <Modal title="Subir una imagen" onClose={() => setUpload(false)}>
          <form className="modal-body" onSubmit={submit}>
            <p className="muted">
              Hasta 10 MB. Se optimiza a WebP y se eliminan los metadatos
              privados.
            </p>
            <label className="upload-drop">
              <ImagePlus size={28} />
              <strong>Selecciona un archivo</strong>
              <input
                type="file"
                name="image"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                required
              />
            </label>
            <label className="field">
              Descripción · Español
              <input
                name="alt_es"
                required
                placeholder="Describe lo que muestra la imagen"
              />
            </label>
            <label className="field">
              Description · English
              <input
                name="alt_en"
                required
                placeholder="Describe what the image shows"
              />
            </label>
            <div className="modal-actions">
              <button className="button primary" disabled={busy}>
                <Upload size={16} />
                {busy ? 'Subiendo…' : 'Subir imagen'}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {selected && (
        <Modal title="Detalles de la imagen" onClose={() => setSelected(null)}>
          <div className="modal-body">
            <img
              className="media-detail"
              src={imageUrl(selected.path)}
              alt={selected.alt.es || selected.name}
            />
            <p>{selected.alt.es || selected.name}</p>
            <label className="field">
              Referencia del archivo
              <input value={selected.path} readOnly />
            </label>
            <button
              className="button"
              onClick={() => {
                navigator.clipboard
                  .writeText(selected.path)
                  .then(() => onNotice('Referencia copiada.'));
              }}
            >
              <Copy size={16} />
              Copiar referencia
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
