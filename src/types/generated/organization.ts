// Generated file. Do not edit.

export interface Organization {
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
  url: string;
  photo: string | null;
}
export interface LocalizedText {
  en: string;
  es: string;
}
