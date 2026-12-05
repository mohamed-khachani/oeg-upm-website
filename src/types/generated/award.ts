// Generated file. Do not edit.

export interface Award {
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
  year: number;
}
export interface LocalizedText {
  en: string;
  es: string;
}
