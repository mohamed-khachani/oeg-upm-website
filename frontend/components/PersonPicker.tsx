import { useState, useRef, useEffect, useId } from 'react';
import { Search, UserRound, X, Plus, Check } from 'lucide-react';
import { imageUrl } from '../api';
import type { Row, Value } from '../types';
/** Select collaborators by name and portrait, or add an external person without inventing a profile. */
export function PersonPicker({
  rows,
  value,
  onChange,
  external = false,
  multiple = true,
  placeholder = 'Buscar por nombre…',
}: {
  rows: Row[];
  value: Value;
  onChange: (value: Value) => void;
  external?: boolean;
  multiple?: boolean;
  placeholder?: string;
}) {
  const [query, setQuery] = useState(''),
    [open, setOpen] = useState(false),
    [highlight, setHighlight] = useState(0);
  const optionsId = useId();
  const root = useRef<HTMLDivElement>(null);
  const selected: Value[] = external
    ? value || []
    : multiple
      ? value || []
      : value
        ? [value]
        : [];
  const ids = selected.map((p) => (external ? p.personId : p));
  const results = rows
    .filter(
      (r) =>
        !r.deleted &&
        !ids.includes(r.id) &&
        r.title
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLocaleLowerCase()
          .includes(
            query
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .toLocaleLowerCase(),
          ),
    )
    .slice(0, 9);
  useEffect(() => {
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  /** Persist the actual schema representation while keeping IDs out of the visible selection flow. */
  function add(row?: Row) {
    const entry = external
      ? row
        ? { name: row.title, personId: row.id }
        : { name: query.trim() }
      : row!.id;
    onChange(multiple ? [...selected, entry] : entry);
    setQuery('');
    setOpen(false);
  }
  return (
    <div className="person-picker" ref={root}>
      <div className="person-selection">
        {selected.map((person, i) => {
          const row = rows.find(
            (r) => r.id === (external ? person.personId : person),
          );
          const name = external
            ? person.name || row?.title
            : row?.title || String(person);
          return (
            <div className="person-token" key={i}>
              {row?.photo ? (
                <img src={imageUrl(row.photo)} alt="" />
              ) : (
                <span className="mini-avatar">
                  <UserRound size={16} />
                </span>
              )}
              <span>
                <strong>{name}</strong>
                <small>
                  {row
                    ? row.collection.includes('people')
                      ? 'Perfil del equipo'
                      : 'Contenido relacionado'
                    : 'Colaboración externa · sin enlace'}
                </small>
              </span>
              <button
                type="button"
                className="icon-button"
                aria-label={`Quitar a ${name}`}
                onClick={() =>
                  onChange(
                    multiple
                      ? selected.filter((_, index) => index !== i)
                      : null,
                  )
                }
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="picker-search">
        <Search size={16} />
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setHighlight(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setOpen(false);
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setOpen(true);
              setHighlight((i) => Math.min(i + 1, results.length - 1));
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setHighlight((i) => Math.max(0, i - 1));
            }
            if (event.key === 'Enter') {
              event.preventDefault();
              if (results[highlight]) add(results[highlight]);
              else if (external && query.trim()) add();
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={optionsId}
          aria-activedescendant={
            open && results[highlight] ? `${optionsId}-${highlight}` : undefined
          }
        />
      </div>
      {open && (
        <div className="person-options" role="listbox" id={optionsId}>
          {results.map((row, index) => (
            <button
              id={`${optionsId}-${index}`}
              className={index === highlight ? 'highlighted' : ''}
              type="button"
              role="option"
              aria-selected={index === highlight}
              key={row.path}
              onClick={() => add(row)}
            >
              {row.photo ? (
                <img src={imageUrl(row.photo)} alt="" />
              ) : (
                <span className="mini-avatar">{row.title.slice(0, 1)}</span>
              )}
              <span>
                <strong>{row.title}</strong>
                <small>
                  {row.collection.includes('people')
                    ? 'Equipo de OEG'
                    : 'Contenido relacionado'}
                </small>
              </span>
              <Check size={15} />
            </button>
          ))}
          {external &&
            query.trim() &&
            !rows.some(
              (r) =>
                r.title.toLocaleLowerCase() ===
                query.trim().toLocaleLowerCase(),
            ) && (
              <button
                type="button"
                className="external-choice"
                onClick={() => add()}
              >
                <Plus size={18} />
                <span>
                  <strong>Añadir «{query.trim()}»</strong>
                  <small>Colaborador externo, sin crear perfil ni enlace</small>
                </span>
              </button>
            )}
          {!results.length && !query.trim() && (
            <p>No hay más perfiles disponibles.</p>
          )}
          {!results.length && query.trim() && !external && (
            <p>No se han encontrado coincidencias.</p>
          )}
        </div>
      )}
    </div>
  );
}
