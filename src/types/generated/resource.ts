// Generated file. Do not edit.

export interface Resource {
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
  type: "dataset" | "software" | "ontology" | "api" | "tool";
  url: string;
  photo: string | null;
  maintainerIds?: string[];
  license?: string | null;
  version?: string | null;
  status?: "active" | "maintained" | "archived" | "unknown";
  documentationUrl?: string | null;
  repositoryUrl?: string | null;
  downloadUrl?: string | null;
  publicationIds?: string[];
}
export interface LocalizedText {
  en: string;
  es: string;
}
