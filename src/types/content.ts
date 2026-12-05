// Generated from JSON Schema. Run npm run types after changing schemas.
import type {Research} from './generated/research';
import type {Person} from './generated/person';
import type {Project} from './generated/project';
import type {Publication} from './generated/publication';
import type {Resource} from './generated/resource';
import type {BlogPost} from './generated/blog-post';
import type {Opportunity} from './generated/opportunity';
import type {Organization} from './generated/organization';
import type {Award} from './generated/award';
type AnyEntity = Research | Person | Project | Publication | Resource | BlogPost | Opportunity | Organization | Award;
type KeysOfUnion<T> = T extends T ? keyof T : never;
type OptionalUnion<T> = { [K in KeysOfUnion<T>]?: T extends Partial<Record<K,infer V>> ? V : never };
export type Entity = Pick<Research,'schemaVersion'|'id'|'slug'|'title'|'description'|'source'|'researchAreaIds'|'personIds'|'projectIds'|'featured'> & OptionalUnion<AnyEntity>;
