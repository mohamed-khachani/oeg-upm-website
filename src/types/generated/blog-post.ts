// Generated file. Do not edit.

export interface BlogPost {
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
  category: string;
  status: "draft" | "published";
  publishedAt: string | null;
  sourceDate: string | null;
  authorIds: string[];
  mentionedPersonIds: string[];
  photo: string | null;
  updatedAt?: string | null;
  publicationIds?: string[];
  resourceIds?: string[];
  tags?: {
    en: string[];
    es: string[];
  };
  eventDate?: string | null;
  referenceYear?: number | null;
}
export interface LocalizedText {
  en: string;
  es: string;
}
