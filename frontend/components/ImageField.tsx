import { useState } from 'react';
import {
  ImagePlus,
  Image as ImageIcon,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import { imageUrl } from '../api';
import type { Media, Value } from '../types';
import { Modal } from './Modal';
import { MediaLibrary } from './MediaLibrary';
/** Keep image selection, descriptions and crop controls beside the image they affect. */
export function ImageField({
  value,
  onChange,
  onNotice,
  object = false,
  position,
  onPosition,
}: {
  value: Value;
  onChange: (value: Value) => void;
  onNotice: (text: string) => void;
  object?: boolean;
  position?: string;
  onPosition?: (position: string) => void;
}) {
  const [picker, setPicker] = useState(false);
  const source = object ? value?.src : value;
  /** Use the selected image metadata instead of retaining attribution from another image. */
  function choose(image: Media) {
    onChange(
      object
        ? {
            ...value,
            src: image.path,
            alt: { en: image.alt.en || '', es: image.alt.es || '' },
            credit: image.credit || '',
            source: image.source || '',
            license: image.license || '',
            licenseUrl: image.licenseUrl || '',
            position: value?.position || 'center',
          }
        : image.path,
    );
    setPicker(false);
  }
  return (
    <div className="image-workbench">
      <div
        className="image-stage"
        style={{
          backgroundImage: source ? `url("${imageUrl(source)}")` : undefined,
          backgroundPosition: object
            ? value?.position || 'center'
            : position || 'center',
        }}
      >
        {!source && (
          <span>
            <ImageIcon size={34} />
            <strong>Elige una imagen para este contenido</strong>
            <small>La imagen y sus ajustes permanecen juntos.</small>
          </span>
        )}
        <div className="image-actions">
          <button
            type="button"
            className="button small"
            onClick={() => setPicker(true)}
          >
            <ImagePlus size={16} />
            {source ? 'Cambiar imagen' : 'Elegir imagen'}
          </button>
          {source && (
            <button
              type="button"
              className="button small danger"
              onClick={() => onChange(object ? { ...value, src: '' } : null)}
              aria-label="Quitar imagen"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      </div>
      {!object && source && onPosition && (
        <div className="simple-photo-settings">
          <label className="field">
            Encuadre de la fotografía
            <select
              value={position || 'center center'}
              onChange={(event) => onPosition(event.target.value)}
            >
              {position &&
                ![
                  'center center',
                  '50% 25%',
                  'center top',
                  'center bottom',
                  'left center',
                  'right center',
                ].includes(position) && (
                  <option value={position}>Encuadre personalizado</option>
                )}
              <option value="center center">Centrado</option>
              <option value="50% 25%">Rostro · parte superior</option>
              <option value="center top">Parte superior</option>
              <option value="center bottom">Parte inferior</option>
              <option value="left center">Lado izquierdo</option>
              <option value="right center">Lado derecho</option>
            </select>
          </label>
        </div>
      )}
      {object && source && (
        <div className="image-settings">
          <h4>
            <SlidersHorizontal size={16} /> Ajustes de esta imagen
          </h4>
          <label className="field">
            Encuadre
            <select
              value={value.position || 'center'}
              onChange={(event) =>
                onChange({ ...value, position: event.target.value })
              }
            >
              <option value="center">Centrado</option>
              <option value="top">Parte superior</option>
              <option value="bottom">Parte inferior</option>
              <option value="left">Lado izquierdo</option>
              <option value="right">Lado derecho</option>
            </select>
          </label>
          <div className="localized">
            <label className="field">
              Descripción · Español
              <input
                value={value.alt?.es || ''}
                onChange={(e) =>
                  onChange({
                    ...value,
                    alt: { ...value.alt, es: e.target.value },
                  })
                }
              />
            </label>
            <label className="field">
              Description · English
              <input
                value={value.alt?.en || ''}
                onChange={(e) =>
                  onChange({
                    ...value,
                    alt: { ...value.alt, en: e.target.value },
                  })
                }
              />
            </label>
          </div>
          <div className="localized">
            <label className="field">
              Crédito
              <input
                value={value.credit || ''}
                onChange={(e) => onChange({ ...value, credit: e.target.value })}
              />
            </label>
            <label className="field">
              Licencia
              <input
                value={value.license || ''}
                onChange={(e) =>
                  onChange({ ...value, license: e.target.value })
                }
              />
            </label>
          </div>
          <details>
            <summary>Fuente y licencia de la imagen</summary>
            <label className="field">
              Fuente original
              <input
                value={value.source || ''}
                onChange={(e) => onChange({ ...value, source: e.target.value })}
              />
            </label>
            <label className="field">
              Enlace a la licencia
              <input
                value={value.licenseUrl || ''}
                onChange={(e) =>
                  onChange({ ...value, licenseUrl: e.target.value })
                }
              />
            </label>
          </details>
        </div>
      )}
      {picker && (
        <Modal title="Seleccionar imagen" wide onClose={() => setPicker(false)}>
          <div className="modal-body">
            <MediaLibrary onSelect={choose} onNotice={onNotice} />
          </div>
        </Modal>
      )}
    </div>
  );
}
