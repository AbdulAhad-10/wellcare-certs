// Validates certificate form input. Shared by create (POST) and edit (PATCH).
import {
  CERTIFICATE_TYPES,
  DEFAULT_DESIGNATION,
  EMPLOYMENT_STATUSES,
  GENDERS,
  LIMITS,
  RELATIONS,
  SALUTATIONS,
  isKey,
  type CertificateTypeKey,
  type EmploymentStatusKey,
  type GenderKey,
} from "@/lib/certificate-options";
import { DESIGNATION_PATTERN, EARLIEST_DATE, checkPersonName } from "@/lib/certificate-form-rules";

export type CertificateInput = {
  type: CertificateTypeKey;
  salutation: string;
  fullName: string;
  gender: GenderKey;
  relation: string;
  guardianName: string;
  designation: string | null;
  employmentStatus: EmploymentStatusKey | null;
  startDate: Date;
  endDate: Date | null;
};

type Result = { ok: true; data: CertificateInput } | { ok: false; error: string };

/** Parse a strict YYYY-MM-DD string to a UTC-midnight Date, or null. */
function parseDateOnly(value: unknown): Date | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

const cleanText = (value: unknown) =>
  typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";

/**
 * @param fixedType when editing, the certificate's existing type (it can't change,
 *                  because the type is part of the certificate ID).
 */
export function validateCertificateInput(body: unknown, fixedType?: CertificateTypeKey): Result {
  const fail = (error: string): Result => ({ ok: false, error });
  if (!body || typeof body !== "object") return fail("Invalid request body.");
  const b = body as Record<string, unknown>;

  const type = fixedType ?? b.type;
  const { salutation, gender, relation, employmentStatus } = b;
  if (!isKey(CERTIFICATE_TYPES, type)) return fail("Choose a certificate type.");
  if (!isKey(SALUTATIONS, salutation)) return fail("Choose a salutation.");
  if (!isKey(GENDERS, gender)) return fail("Choose a gender.");
  if (!isKey(RELATIONS, relation)) return fail("Choose S/o, D/o or W/o.");

  const impliedGender = SALUTATIONS[salutation];
  if (impliedGender && impliedGender !== gender) return fail(`${salutation} does not match the selected gender.`);
  if (RELATIONS[relation].gender !== gender) return fail(`${relation} does not match the selected gender.`);

  const fullName = cleanText(b.fullName);
  const guardianName = cleanText(b.guardianName);
  const nameError =
    checkPersonName(fullName, "Full name") ?? checkPersonName(guardianName, "Father's / husband's name");
  if (nameError) return fail(nameError);

  let designation: string | null = null;
  let status: EmploymentStatusKey | null = null;
  if (type === "EXPERIENCE") {
    if (!isKey(EMPLOYMENT_STATUSES, employmentStatus)) return fail("Choose an employment status.");
    status = employmentStatus;
    designation = cleanText(b.designation) || DEFAULT_DESIGNATION;
    if (designation.length > LIMITS.designation) {
      return fail(`Designation must be ${LIMITS.designation} characters or fewer.`);
    }
    if (!DESIGNATION_PATTERN.test(designation)) return fail("Designation contains invalid characters.");
  }

  const startDate = parseDateOnly(b.startDate);
  if (!startDate) return fail("A valid start date is required.");
  if (startDate < new Date(`${EARLIEST_DATE}T00:00:00Z`)) return fail("Start date looks wrong — please check the year.");
  // One day of slack: the admin's local date (e.g. Pakistan, UTC+5) can be ahead of the server's UTC date.
  if (startDate.getTime() > Date.now() + 24 * 60 * 60 * 1000) return fail("Start date can't be in the future.");

  let endDate: Date | null = null;
  if (!status || EMPLOYMENT_STATUSES[status].needsEndDate) {
    endDate = parseDateOnly(b.endDate);
    if (!endDate) return fail("A valid end date is required.");
    if (endDate < startDate) return fail("End date cannot be before start date.");
  }

  return {
    ok: true,
    data: { type, salutation, fullName, gender, relation, guardianName, designation, employmentStatus: status, startDate, endDate },
  };
}
