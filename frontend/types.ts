/** Dynamic scientific records are validated by the website's authoritative JSON schemas. */
export type Value = any;
export interface Schema {
  type?: string | string[];
  properties?: Record<string, Schema>;
  required?: string[];
  items?: Schema;
  additionalProperties?: boolean | Schema;
  enum?: Value[];
  const?: Value;
  default?: Value;
  minItems?: number;
  format?: string;
  description?: string;
  minimum?: number;
  maximum?: number;
}
export interface Row {
  path: string;
  collection: string;
  title: string;
  id: string;
  slug?: string;
  photo?: string;
  status?: string;
  changed: boolean;
  deleted: boolean;
}
export interface RecordData {
  path: string;
  document: Value;
  bodies: Record<string, string>;
  schema: Schema;
  version: number;
  base_hash: string;
  deleted: boolean;
}
export interface Media {
  path: string;
  name: string;
  alt: Record<string, string>;
  pending?: boolean;
  credit?: string;
  source?: string;
  license?: string;
  licenseUrl?: string;
}
export interface Job {
  id: string;
  kind: string;
  state: string;
  result: Value;
  created_at?: string;
  log?: string;
}
export interface Bootstrap {
  user: { id: number; name: string; admin: boolean; permissions: string[] };
  records: Row[];
  collections: { key: string; label: string }[];
  pending_images: Media[];
  branch: string;
  jobs: Job[];
  activity: Value[];
  local_preview: { enabled: boolean; url: string };
}
export interface Segment {
  id: string;
  type: 'markdown' | 'component';
  source: string;
  name?: string;
  props?: Value;
  content?: string;
  changed?: boolean;
}
export interface Article {
  imports: string[];
  segments: Segment[];
}
