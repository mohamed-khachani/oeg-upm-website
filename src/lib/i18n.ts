import en from '../../content/translations/en.json';
import es from '../../content/translations/es.json';
import type { Lang } from './content';
export const ui = (lang: Lang, key: keyof typeof en) =>
  (lang === 'es' ? es : en)[key];
