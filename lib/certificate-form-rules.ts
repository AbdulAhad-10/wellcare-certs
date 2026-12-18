// Field-level checks for the certificate form. Client-safe (no server imports).
// Errors block submission; warnings only ask the admin to double-check.
import { LIMITS, type CertificateTypeKey, type EmploymentStatusKey, EMPLOYMENT_STATUSES } from "@/lib/certificate-options";

export type FieldKey = "fullName" | "gender" | "guardianName" | "designation" | "startDate" | "endDate";
export const FIELD_ORDER: FieldKey[] = ["fullName", "gender", "guardianName", "designation", "startDate", "endDate"];

/** Letters (any script), spaces, and . ' - between them. */
export const NAME_PATTERN = /^\p{L}[\p{L} .'-]*$/u;
export const DESIGNATION_PATTERN = /^\p{L}[\p{L}\d &().,'/-]*$/u;
const SALUTATION_PREFIX = /^(dr|mr|mrs|ms|miss|prof|sir|madam)\b\.?\s*/i;
const RELATION_PREFIX = /^(s\s*\/\s*o|d\s*\/\s*o|w\s*\/\s*o|son of|daughter of|wife of)\b/i;
export const EARLIEST_DATE = "1980-01-01";

export type FormInput = {
  type: CertificateTypeKey;
  fullName: string;
  gender: string;
  guardianName: string;
  designation: string;
  employmentStatus: EmploymentStatusKey;
  startDate: string; // YYYY-MM-DD or ""
  endDate: string;
};

/** Shared by client and server: returns an error message or null. */
export function checkPersonName(value: string, label: string): string | null {
  const v = value.trim();
  if (!v) return `${label} is required.`;
  if (v.length > LIMITS.name) return `${label} must be ${LIMITS.name} characters or fewer.`;
  if (!NAME_PATTERN.test(v)) return `${label} can only contain letters, spaces, and . ' -`;
  if ((v.match(/\p{L}/gu) ?? []).length < 2) return `${label} looks too short.`;
  return null;
}

/** Today's date (local) as YYYY-MM-DD. */
export const todayISO = () => new Date().toLocaleDateString("en-CA");

function addMonths(iso: string, months: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function checkCertificateForm(v: FormInput, today = todayISO()) {
  const errors: Partial<Record<FieldKey, string>> = {};
  const warnings: string[] = [];
  const isExperience = v.type === "EXPERIENCE";
  const needsEndDate = !isExperience || EMPLOYMENT_STATUSES[v.employmentStatus].needsEndDate;

  // Names
  const nameError = checkPersonName(v.fullName, "Full name");
  if (nameError) errors.fullName = nameError;
  else if (SALUTATION_PREFIX.test(v.fullName.trim()))
    errors.fullName = "Don't type the salutation here — pick it from the Salutation dropdown.";

  const guardianError = checkPersonName(v.guardianName, "This name");
  if (guardianError) errors.guardianName = guardianError;
  else if (RELATION_PREFIX.test(v.guardianName.trim()))
    errors.guardianName = "Enter only the name — S/o, D/o or W/o is added automatically.";

  if (!v.gender) errors.gender = "Select a gender (used for he/she in the certificate).";

  // Designation
  if (isExperience) {
    const d = v.designation.trim();
    if (!d) errors.designation = "Designation is required.";
    else if (d.length > LIMITS.designation) errors.designation = `Keep it under ${LIMITS.designation} characters.`;
    else if (!DESIGNATION_PATTERN.test(d)) errors.designation = "Use letters, numbers and basic punctuation only.";
  }

  // Dates
  if (!v.startDate) errors.startDate = "Start date is required.";
  else if (v.startDate < EARLIEST_DATE) errors.startDate = "Start date looks wrong — please check the year.";
  else if (v.startDate > today) errors.startDate = "Start date can't be in the future.";

  if (needsEndDate) {
    if (!v.endDate) errors.endDate = "End date is required.";
    else if (v.endDate < EARLIEST_DATE) errors.endDate = "End date looks wrong — please check the year.";
    else if (v.startDate && v.endDate < v.startDate) errors.endDate = "End date can't be before the start date.";
  }

  // Warnings (don't block)
  if (needsEndDate && v.endDate && !errors.endDate) {
    if (!isExperience && v.endDate > today)
      warnings.push("The internship end date is in the future, but the certificate says it has been completed.");
    if (!isExperience && v.startDate && v.endDate > addMonths(v.startDate, 12))
      warnings.push("This internship is longer than 12 months — please double-check the dates.");
    if (isExperience && v.endDate > addMonths(today, 3))
      warnings.push("The end date is more than 3 months away — please double-check it.");
  }

  return { errors, warnings };
}
