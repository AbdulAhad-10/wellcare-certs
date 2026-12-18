// Options shared by the admin form (client) and the API (server).
// Keep this file free of server-only imports.

export const CERTIFICATE_TYPES = {
  INTERNSHIP: { label: "Internship Certificate", short: "Internship", idCode: "INT" },
  EXPERIENCE: { label: "Experience Certificate", short: "Experience", idCode: "EXP" },
} as const;
export type CertificateTypeKey = keyof typeof CERTIFICATE_TYPES;

export const GENDERS = { MALE: "Male", FEMALE: "Female" } as const;
export type GenderKey = keyof typeof GENDERS;

/** Salutation → implied gender (null = ask). */
export const SALUTATIONS = {
  "Dr.": null,
  "Mr.": "MALE",
  "Ms.": "FEMALE",
  "Mrs.": "FEMALE",
  "Miss": "FEMALE",
} as const satisfies Record<string, GenderKey | null>;
export type Salutation = keyof typeof SALUTATIONS;

export const RELATIONS = {
  "S/o": { label: "S/o — Son of", gender: "MALE" },
  "D/o": { label: "D/o — Daughter of", gender: "FEMALE" },
  "W/o": { label: "W/o — Wife of", gender: "FEMALE" },
} as const satisfies Record<string, { label: string; gender: GenderKey }>;
export type Relation = keyof typeof RELATIONS;

export const EMPLOYMENT_STATUSES = {
  LEFT: { label: "Left / resigned of own accord", needsEndDate: true },
  COMPLETED: { label: "Tenure / contract completed", needsEndDate: true },
  CURRENT: { label: "Currently employed", needsEndDate: false },
  UNSTATED: { label: "Don't state a reason", needsEndDate: true },
} as const;
export type EmploymentStatusKey = keyof typeof EMPLOYMENT_STATUSES;

export const DEFAULT_DESIGNATION = "Physiotherapist";

export const LIMITS = { name: 120, designation: 80 } as const;

export const isKey = <T extends object>(obj: T, key: unknown): key is keyof T =>
  typeof key === "string" && Object.prototype.hasOwnProperty.call(obj, key);
