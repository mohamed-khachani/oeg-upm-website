// Generated file. Do not edit.

export interface Research {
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
  tags: string[];
  objectives?: {
    en: string[];
    es: string[];
  };
  topics?: {
    en: string[];
    es: string[];
  };
  leadIds?: string[];
}
export interface LocalizedText {
  en: string;
  es: string;
}
