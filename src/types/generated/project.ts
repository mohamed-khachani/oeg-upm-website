// Generated file. Do not edit.

export interface Project {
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
  status: "historical" | "active" | "completed";
  photo: string | null;
  objectives?: {
    en: string[];
    es: string[];
  };
  startDate?: string | null;
  endDate?: string | null;
  principalInvestigatorIds?: string[];
  organizationIds?: string[];
  funderIds?: string[];
  fundingProgramme?: string | null;
  fundingId?: string | null;
  results?: {
    en: string[];
    es: string[];
  };
  url?: string | null;
  links?: {
    [k: string]: string | null;
  };
  body?: {
    en: string[];
    es: string[];
  };
}
export interface LocalizedText {
  en: string;
  es: string;
}
