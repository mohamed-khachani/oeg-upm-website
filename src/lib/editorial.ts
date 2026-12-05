import { existsSync } from 'node:fs';
import { read, type Lang } from './content';
export interface EditorialImage {
  src: string;
  alt: { en: string; es: string };
  credit: string;
  source: string;
  license: string;
  licenseUrl?: string;
  position?: string;
}
export const media = existsSync('content/config/media.json')
  ? read<{
      home?: EditorialImage;
      about?: EditorialImage;
      research?: Record<string, EditorialImage>;
      blog?: Record<string, EditorialImage>;
      gallery?: EditorialImage[];
    }>('content/config/media.json')
  : {};
export const researchImage = (id: string) => media.research?.[id];
export const blogImage = (slug: string, photo?: string | null) =>
  media.blog?.[slug] ||
  (photo
    ? {
        src: photo,
        alt: { en: '', es: '' },
        credit: 'OEG · UPM',
        source: '',
        license: '',
      }
    : undefined);
export const imageAlt = (image: EditorialImage | undefined, lang: Lang) =>
  image?.alt[lang] || '';
