// Generated file. Do not edit.

export interface Publication {
  schemaVersion: 1;
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  source: string;
  researchAreaIds: string[];
  personIds: string[];
  projectIds: string[];
  featured: boolean;
  /**
   * @minItems 1
   */
  authors: [
    {
      name: string;
      personId: string | null;
    },
    ...{
      name: string;
      personId: string | null;
    }[]
  ];
  year: number;
  venue: string;
  doi: string | null;
  type: "article" | "book" | "conference" | "preprint" | "thesis";
  openAccess: boolean;
  bibtex: string;
  abstract?: {
    en: string;
    es: string;
  };
  publicationDate?: string | null;
  publisher?: string | null;
  volume?: string | null;
  issue?: string | null;
  pages?: string | null;
  resourceIds?: string[];
  keywords?: {
    en: string[];
    es: string[];
  };
  links?: {
    [k: string]: string | null;
  };
}
export interface LocalizedText {
  en: string;
  es: string;
}
