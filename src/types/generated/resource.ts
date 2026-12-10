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
  type: "dataset" | "software" | "ontology" | "api" | "tool" | "website";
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
  catalogRepository?: string;
  catalogCommit?: string;
  catalogUpdatedAt?: string;
  catalogName?: string;
  programmingLanguages?: string[];
  repositoryOwner?: string;
  repositoryStars?: number;
  repositoryReleases?: number;
  repositoryUpdatedAt?: string | null;
  repositoryStatus?: string | null;
  keywords?: string[];
  categories?: ("datasets" | "software" | "tools" | "ontologies")[];
  contributors?: {
    name: string;
    personId?: string | null;
    url?: string | null;
    orcid?: string | null;
  }[];
  releaseDate?: string | null;
  publishedAt?: string | null;
  year?: number | null;
  doi?: string | null;
  zenodoUrl?: string | null;
  officialWebsiteUrl?: string | null;
  externalUrl?: string | null;
}
export interface LocalizedText {
  en: string;
  es: string;
}
