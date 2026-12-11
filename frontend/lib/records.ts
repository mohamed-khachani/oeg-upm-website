import type { RecordData } from '../types';
/** Build a local detail link using the same stable slugs as the public website. */
export function recordRoute(record: RecordData) {
  const collection = record.path.split('/')[1];
  if (record.document.slug && !record.path.includes('/archive/'))
    return `/es/${collection === 'opportunities' ? 'join-us' : collection}/${record.document.slug}/`;
  if (collection === 'pages')
    return `/es/${record.document.id === 'home' ? '' : record.document.id + '/'}`;
  return '/es/';
}
