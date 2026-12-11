import { useState } from 'react';
import { Info, Plus, X, ChevronDown } from 'lucide-react';
import type { Schema, Value, Row } from '../types';
import { defaults } from '../api';
import { label, relations, enumLabels } from '../labels';
import { ImageField } from './ImageField';
import { PersonPicker } from './PersonPicker';
interface Props {
  name: string;
  schema: Schema;
  value: Value;
  onChange: (value: Value) => void;
  rows: Row[];
  required?: boolean;
  onNotice: (text: string) => void;
  depth?: number;
  readOnly?: boolean;
  multiline?: boolean;
  position?: string;
  onPosition?: (position: string) => void;
}
/** Present schema metadata as contextual, labelled controls rather than raw technical inputs. */
export function Field({
  name,
  schema,
  value,
  onChange,
  rows,
  required = false,
  onNotice,
  depth = 0,
  readOnly = false,
  multiline = false,
  position,
  onPosition,
}: Props) {
  const [expanded, setExpanded] = useState(
    value !== undefined && value !== null,
  );
  const type = Array.isArray(schema.type)
    ? schema.type.find((v) => v !== 'null')
    : schema.type;
  const title = label(name);
  const nullable = Array.isArray(schema.type) && schema.type.includes('null');
  if (schema.const !== undefined) return null;
  if (['id', 'slug', 'schemaVersion'].includes(name) && readOnly)
    return (
      <label className="field technical-field">
        <span>
          {title}
          <span title={name}>
            <Info size={13} />
          </span>
        </span>
        <input value={value ?? schema.const ?? ''} readOnly />
        <small>Se conserva para mantener los enlaces y las relaciones.</small>
      </label>
    );
  const header = (
    <div className="field-heading">
      <label>
        {title}
        {required && <span className="required-mark"> *</span>}
      </label>
      <span
        className="field-help"
        title={`${schema.description || title} · Campo técnico: ${name}`}
      >
        <Info size={13} />
      </span>
    </div>
  );
  if (!required && !expanded && (value === undefined || value === null))
    return (
      <button
        type="button"
        className="optional-field"
        onClick={() => {
          onChange(defaults(schema));
          setExpanded(true);
        }}
      >
        <Plus size={15} />
        {title}
        <small>Añadir</small>
      </button>
    );
  const specialImage =
    type === 'object' && schema.properties?.src && schema.properties?.alt;
  let control;
  if ((name === 'photo' && type === 'string') || specialImage)
    control = (
      <ImageField
        object={!!specialImage}
        position={position}
        onPosition={onPosition}
        value={value}
        onChange={onChange}
        onNotice={onNotice}
      />
    );
  else if (
    ['contributors', 'authors'].includes(name) &&
    type === 'array' &&
    schema.items?.properties?.name
  )
    control = (
      <>
        <PersonPicker
          external
          rows={rows.filter(
            (r) =>
              r.collection === 'people' || r.collection === 'people-archive',
          )}
          value={value || []}
          onChange={onChange}
        />
        <small className="field-hint">
          Selecciona un perfil con su foto o escribe un nombre para añadir una
          persona externa, sin enlace.
        </small>
      </>
    );
  else if (relations[name])
    control = (
      <PersonPicker
        rows={rows.filter(
          (r) =>
            r.collection === relations[name] ||
            (relations[name] === 'people' && r.collection === 'people-archive'),
        )}
        value={value}
        onChange={onChange}
        multiple={type === 'array'}
        placeholder={`Buscar ${title.toLowerCase()}…`}
      />
    );
  else if (
    name === 'category' &&
    (!value || ['technical', 'event', 'news'].includes(value))
  )
    control = (
      <select
        value={value || 'news'}
        onChange={(e) => onChange(e.target.value)}
        aria-label={title}
      >
        <option value="news">Noticia</option>
        <option value="technical">Ideas y métodos</option>
        <option value="event">Evento</option>
      </select>
    );
  else if (schema.enum)
    control = (
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        aria-label={title}
        disabled={readOnly}
      >
        {schema.enum.map((option) => (
          <option value={option} key={String(option)}>
            {enumLabels[option] || label(String(option))}
          </option>
        ))}
      </select>
    );
  else if (type === 'object') {
    const properties = { ...schema.properties };
    for (const key of Object.keys(value || {}))
      if (!properties[key])
        properties[key] =
          typeof schema.additionalProperties === 'object'
            ? schema.additionalProperties
            : { type: typeof value[key] };
    const localized = !!properties.en && !!properties.es;
    control = (
      <div className={localized ? 'localized field-localized' : 'field-object'}>
        {Object.entries(properties).map(([key, child]) => (
          <Field
            key={key}
            name={key}
            schema={child}
            value={value?.[key]}
            onChange={(next) => onChange({ ...value, [key]: next })}
            rows={rows}
            required={schema.required?.includes(key)}
            onNotice={onNotice}
            depth={depth + 1}
            multiline={
              multiline ||
              [
                'description',
                'abstract',
                'biography',
                'text',
                'summary',
              ].includes(name)
            }
          />
        ))}
        {schema.additionalProperties && (
          <button
            type="button"
            className="button small"
            onClick={() => {
              const key = prompt(
                name === 'links'
                  ? 'Nombre del perfil (LinkedIn, GitHub, Google Scholar…)'
                  : 'Nombre de la nueva propiedad',
              );
              if (
                key &&
                !['__proto__', 'constructor', 'prototype'].includes(key) &&
                !Object.hasOwn(value || {}, key)
              ) {
                const normalized =
                  name === 'links'
                    ? key.toLowerCase().replace(/\s+/g, '-')
                    : key;
                onChange({
                  ...value,
                  [normalized]: defaults(
                    typeof schema.additionalProperties === 'object'
                      ? schema.additionalProperties
                      : { type: 'string' },
                  ),
                });
              }
            }}
          >
            <Plus size={14} />
            {name === 'links' ? 'Añadir perfil o enlace' : 'Añadir propiedad'}
          </button>
        )}
      </div>
    );
  } else if (type === 'array')
    control = (
      <div className="repeatable-list">
        {(value || []).map((entry: Value, i: number) => (
          <div className="repeatable-item" key={i}>
            <div className="repeatable-heading">
              <strong>
                {schema.items?.type === 'object'
                  ? `${title} ${i + 1}`
                  : `${i + 1}`}
              </strong>
              <button
                className="icon-button"
                type="button"
                aria-label="Quitar elemento"
                onClick={() =>
                  onChange(
                    value.filter((_: Value, index: number) => index !== i),
                  )
                }
              >
                <X size={15} />
              </button>
            </div>
            <Field
              name={
                schema.items?.type === 'object'
                  ? 'details'
                  : name === 'en' || name === 'es'
                    ? 'text'
                    : 'item'
              }
              schema={schema.items || { type: 'string' }}
              value={entry}
              onChange={(next) =>
                onChange(
                  value.map((v: Value, index: number) =>
                    index === i ? next : v,
                  ),
                )
              }
              rows={rows}
              required
              onNotice={onNotice}
              depth={depth + 1}
            />
          </div>
        ))}
        <button
          type="button"
          className="button small"
          onClick={() =>
            onChange([
              ...(value || []),
              defaults(schema.items || { type: 'string' }),
            ])
          }
        >
          <Plus size={14} />
          Añadir {title.toLowerCase()}
        </button>
      </div>
    );
  else if (type === 'boolean')
    control = (
      <label className="switch-label">
        <input
          type="checkbox"
          checked={!!value}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>{value ? 'Activado' : 'Desactivado'}</span>
      </label>
    );
  else if (
    multiline ||
    [
      'description',
      'biography',
      'abstract',
      'text',
      'caption',
      'summary',
    ].includes(name) ||
    (typeof value === 'string' && value.length > 150)
  )
    control = (
      <textarea
        value={value ?? ''}
        rows={4}
        onChange={(e) => onChange(e.target.value)}
        aria-label={title}
      />
    );
  else
    control = (
      <input
        type={
          schema.format === 'date'
            ? 'date'
            : schema.format === 'email'
              ? 'email'
              : schema.format === 'uri'
                ? 'url'
                : ['number', 'integer'].includes(type || '')
                  ? 'number'
                  : 'text'
        }
        value={value ?? ''}
        readOnly={readOnly}
        onChange={(e) =>
          onChange(
            e.target.value === '' && nullable
              ? null
              : ['number', 'integer'].includes(type || '')
                ? Number(e.target.value)
                : e.target.value,
          )
        }
        aria-label={title}
      />
    );
  return (
    <div className={`field ${depth ? 'nested-field' : ''}`}>
      {header}
      {control}
      {!required && expanded && (
        <button
          type="button"
          className="remove-optional"
          onClick={() => {
            onChange(nullable ? null : undefined);
            setExpanded(false);
          }}
        >
          Quitar este dato opcional
        </button>
      )}
    </div>
  );
}
