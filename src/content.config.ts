import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { validateFile } from './lib/validation';
const entities = defineCollection({
  loader: glob({
    pattern: [
      'research/*.json',
      'people/active/*.json',
      'projects/*.json',
      'publications/*.json',
      'resources/*.json',
      'blog/*/metadata.json',
      'opportunities/active/*.json',
      'organizations/*.json',
    ],
    base: './content',
    generateId: ({ data, entry }) => {
      validateFile('content/' + entry);
      return String(data.id);
    },
  }),
});
export const collections = { entities };
