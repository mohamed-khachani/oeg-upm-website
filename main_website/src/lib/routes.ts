import { data, type Group } from './content';
export const languages = ['en', 'es'] as const;
export const languagePaths = () =>
  languages.map((lang) => ({ params: { lang } }));
export const entityPaths = (group: Group) =>
  languages.flatMap((lang) =>
    data[group].map((entity) => ({
      params: { lang, slug: entity.slug },
      props: { entity },
    })),
  );
