// Generated file. Do not edit.

export interface Person {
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
  /**
   * @minItems 1
   */
  roles: [
    {
      en: string;
      es: string;
    },
    ...{
      en: string;
      es: string;
    }[]
  ];
  photo: string | null;
  affiliationId: string;
  snapshot: boolean;
  endDate?: string | null;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  office?: string | null;
  startDate?: string | null;
  researchInterests?: {
    en: string[];
    es: string[];
  };
  links?: {
    [k: string]: string | null;
  };
  directoryGroup?: "leadership" | "faculty" | "researchers" | "doctoral" | "engineering" | "support";
  biography?: {
    en: string[];
    es: string[];
  };
  photoPosition?: string;
  membershipStatus?: "current" | "former" | "collaborator";
}
export interface LocalizedText {
  en: string;
  es: string;
}
