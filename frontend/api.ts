import type { RecordData, Schema, Value } from './types';
/** Read the current CSRF cookie, including the rotation after a successful login. */
export function csrf() {
  return decodeURIComponent(
    document.cookie
      .split('; ')
      .find((v) => v.startsWith('csrftoken='))
      ?.split('=')
      .slice(1)
      .join('=') ||
      document.querySelector<HTMLMetaElement>('meta[name=csrf-token]')
        ?.content ||
      '',
  );
}
/** Use same-origin sessions for every mutation; no Git credentials enter the browser. */
export async function api<T = any>(
  url: string,
  body?: unknown,
  method = 'POST',
): Promise<T> {
  const response = await fetch(url, {
    credentials: 'same-origin',
    method: body === undefined ? 'GET' : method,
    headers:
      body instanceof FormData
        ? { 'X-CSRFToken': csrf(), 'X-Requested-With': 'XMLHttpRequest' }
        : {
            'X-CSRFToken': csrf(),
            'X-Requested-With': 'XMLHttpRequest',
            ...(body !== undefined
              ? { 'Content-Type': 'application/json' }
              : {}),
          },
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok)
    throw Object.assign(
      new Error(result.error || 'No se pudo completar la operación.'),
      { status: response.status },
    );
  return result;
}
/** Load a record with its schema and current optimistic-lock revision. */
export const loadRecord = (path: string) =>
  api<RecordData>('/api/record?path=' + encodeURIComponent(path));
/** Keep image requests authenticated for both imported files and pending uploads. */
export const imageUrl = (path: string) =>
  '/api/media/file?path=' + encodeURIComponent(path);
/** Derive new stable URLs without displaying technical identifiers as the main UI. */
export const slugify = (title: string) =>
  title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
/** Generate schema-required defaults while preserving nullable optional fields. */
export function defaults(schema: Schema): Value {
  if (schema.const !== undefined) return schema.const;
  if (schema.default !== undefined) return structuredClone(schema.default);
  if (schema.enum) return schema.enum[0];
  const type = Array.isArray(schema.type)
    ? schema.type.find((v) => v !== 'null')
    : schema.type;
  if (type === 'object')
    return Object.fromEntries(
      (schema.required || []).map((k) => [
        k,
        defaults(schema.properties?.[k] || { type: 'string' }),
      ]),
    );
  if (type === 'array')
    return Array.from({ length: schema.minItems || 0 }, () =>
      defaults(schema.items || { type: 'string' }),
    );
  if (type === 'boolean') return false;
  if (type === 'integer' || type === 'number') return schema.minimum || 0;
  return Array.isArray(schema.type) && schema.type.includes('null') ? null : '';
}
/** Match the server's Europe/Madrid calendar day instead of the browser's UTC date. */
export function today() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Madrid',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return ['year', 'month', 'day']
    .map((k) => parts.find((p) => p.type === k)!.value)
    .join('-');
}
