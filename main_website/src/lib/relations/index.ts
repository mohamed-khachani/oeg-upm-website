import { data, files, read, type Entity, type Group } from '../content';
export const byId = new Map(
  Object.values(data)
    .flat()
    .map((e) => [e.id, e]),
);
export const getPersonById = (id: string) =>
  data.people.find((p) => p.id === id);
export function related(entity: Entity, group: Group) {
  return data[group].filter(
    (e) =>
      e.id !== entity.id &&
      (entity.researchAreaIds.includes(e.id) ||
        e.researchAreaIds.includes(entity.id) ||
        entity.personIds.includes(e.id) ||
        entity.contributors?.some((p) => p.personId === e.id) ||
        entity.maintainerIds?.includes(e.id) ||
        e.personIds.includes(entity.id) ||
        entity.projectIds.includes(e.id) ||
        entity.resourceIds?.includes(e.id) ||
        entity.publicationIds?.includes(e.id) ||
        e.projectIds.includes(entity.id) ||
        e.authors?.some((a) => a.personId === entity.id) ||
        e.authorIds?.includes(entity.id) ||
        e.mentionedPersonIds?.includes(entity.id)),
  );
}
export const getPublicationsByPerson = (id: string) =>
  data.publications.filter((e) => e.authors?.some((a) => a.personId === id));
export const getProjectsByPerson = (id: string) =>
  data.projects.filter((e) => e.personIds.includes(id));
export const getResourcesByPerson = (id: string) =>
  data.resources.filter((e) => e.personIds.includes(id));
export const getAuthoredPostsByPerson = (id: string) =>
  data.blog.filter((e) => e.authorIds?.includes(id));
export const getMentionedPostsByPerson = (id: string) =>
  data.blog.filter((e) => e.mentionedPersonIds?.includes(id));
export const getPublicationsByResearchArea = (id: string) =>
  data.publications.filter((e) => e.researchAreaIds.includes(id));
export const getProjectsByResearchArea = (id: string) =>
  data.projects.filter((e) => e.researchAreaIds.includes(id));
export const getMembersByProject = (id: string) => {
  const project = byId.get(id);
  return data.people.filter((e) => project?.personIds.includes(e.id));
};
export const getResourcesByProject = (id: string) =>
  data.resources.filter((e) => e.projectIds.includes(id));
export const getOpportunitiesByResearchArea = (id: string) =>
  data['join-us'].filter((e) => e.researchAreaIds.includes(id));

const archivedNames = new Map(
  files('content/people/archive').map((f) => {
    const e = read<Entity>(f);
    return [e.id, e.title] as const;
  }),
);
export const historicalParticipants = (entity: Entity) =>
  entity.personIds
    .filter((id) => !getPersonById(id) && archivedNames.has(id))
    .map((id) => archivedNames.get(id)!);
