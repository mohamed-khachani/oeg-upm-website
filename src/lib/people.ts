import { files, read, type Entity } from './content';
export const organizations = files('content/organizations').map((file) =>
  read<Entity>(file),
);
export const membershipLabels = {
  current: { en: 'Current members', es: 'Miembros actuales' },
  former: { en: 'Former members / Alumni', es: 'Antiguos miembros / Alumni' },
  collaborator: { en: 'Collaborators', es: 'Colaboradores' },
};
