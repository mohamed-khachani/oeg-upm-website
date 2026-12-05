// Generated file. Do not edit.

export interface Opportunity {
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
  type: string;
  status: "open" | "closed";
  publishedAt: string;
  applicationDeadline: string | null;
  contactEmail: string | null;
  applicationUrl: string | null;
  requirements?: {
    en: string[];
    es: string[];
  };
  responsibilities?: {
    en: string[];
    es: string[];
  };
  benefits?: {
    en: string[];
    es: string[];
  };
  location?: string | null;
  workMode?: "onsite" | "remote" | "hybrid";
  employmentType?: string | null;
  startDate?: string | null;
  durationMonths?: number | null;
  contactPersonIds?: string[];
}
export interface LocalizedText {
  en: string;
  es: string;
}
