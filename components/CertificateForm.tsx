"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CERTIFICATE_TYPES,
  DEFAULT_DESIGNATION,
  EMPLOYMENT_STATUSES,
  GENDERS,
  LIMITS,
  RELATIONS,
  SALUTATIONS,
  type CertificateTypeKey,
  type EmploymentStatusKey,
  type GenderKey,
  type Relation,
  type Salutation,
} from "@/lib/certificate-options";
import { EARLIEST_DATE, FIELD_ORDER, checkCertificateForm, todayISO, type FieldKey } from "@/lib/certificate-form-rules";

export type CertificateFormValues = {
  type: CertificateTypeKey;
  salutation: Salutation;
  fullName: string;
  gender: GenderKey | "";
  relation: Relation | "";
  guardianName: string;
  designation: string;
  employmentStatus: EmploymentStatusKey;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD or ""
};

const EMPTY: CertificateFormValues = {
  type: "INTERNSHIP",
  salutation: "Dr.",
  fullName: "",
  gender: "",
  relation: "",
  guardianName: "",
  designation: DEFAULT_DESIGNATION,
  employmentStatus: "LEFT",
  startDate: "",
  endDate: "",
};

const inputBase =
  "w-full border rounded-lg px-3.5 py-2.5 text-base sm:text-sm text-slate-800 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:border-transparent transition disabled:bg-slate-100 disabled:text-slate-500";
const inputClass = `${inputBase} border-slate-300 focus:ring-blue-500`;
const inputErrorClass = `${inputBase} border-red-400 bg-red-50/40 focus:ring-red-400`;
const labelClass = "block text-sm font-semibold text-slate-700 mb-1.5";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-red-600 mt-1">{message}</p>;
}

const TYPE_HINTS: Record<CertificateTypeKey, string> = {
  INTERNSHIP: "For internee physiotherapists who completed a clinical internship.",
  EXPERIENCE: "For staff — confirms designation, tenure and clinical duties.",
};

type Props =
  | { mode: "create"; initial?: undefined; certId?: undefined }
  | { mode: "edit"; initial: CertificateFormValues; certId: string };

export default function CertificateForm({ mode, initial, certId }: Props) {
  const isEdit = mode === "edit";
  const start = initial ?? EMPTY;
  const [type, setType] = useState<CertificateTypeKey>(start.type);
  const [salutation, setSalutation] = useState<Salutation>(start.salutation);
  const [fullName, setFullName] = useState(start.fullName);
  const [gender, setGender] = useState<GenderKey | "">(start.gender);
  const [relation, setRelation] = useState<Relation | "">(start.relation);
  const [guardianName, setGuardianName] = useState(start.guardianName);
  const [designation, setDesignation] = useState(start.designation);
  const [employmentStatus, setEmploymentStatus] = useState<EmploymentStatusKey>(start.employmentStatus);
  const [startDate, setStartDate] = useState(start.startDate);
  const [endDate, setEndDate] = useState(start.endDate);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const impliedGender = SALUTATIONS[salutation];
  const effectiveGender = impliedGender ?? gender;
  const relationOptions = (Object.keys(RELATIONS) as Relation[]).filter(
    (r) => !effectiveGender || RELATIONS[r].gender === effectiveGender
  );
  // Keep the user's choice if it still fits the gender; otherwise default to S/o or D/o.
  const effectiveRelation: Relation | "" =
    relation && relationOptions.includes(relation) ? relation : effectiveGender ? relationOptions[0] : "";
  const isExperience = type === "EXPERIENCE";
  const needsEndDate = !isExperience || EMPLOYMENT_STATUSES[employmentStatus].needsEndDate;
  const year = new Date().getFullYear();
  const today = todayISO();
  const typeKeys = isEdit ? [type] : (Object.keys(CERTIFICATE_TYPES) as CertificateTypeKey[]);

  // Errors show once a field has been left (blurred) or after a submit attempt.
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const { errors, warnings } = checkCertificateForm(
    { type, fullName, gender: effectiveGender, guardianName, designation, employmentStatus, startDate, endDate },
    today
  );
  const fieldError = (field: FieldKey) => (submitted || touched[field] ? errors[field] : undefined);
  const classFor = (field: FieldKey) => (fieldError(field) ? inputErrorClass : inputClass);
  const touch = (field: FieldKey) => () => setTouched((t) => ({ ...t, [field]: true }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitted(true);

    const firstInvalid = FIELD_ORDER.find((f) => errors[f]);
    if (firstInvalid) {
      setError("Please fix the highlighted fields.");
      document.getElementById(firstInvalid === "gender" ? "gender-MALE" : firstInvalid)?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(isEdit ? `/api/certificates/${certId}` : "/api/certificates", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          salutation,
          fullName,
          gender: effectiveGender,
          relation: effectiveRelation,
          guardianName,
          designation: isExperience ? designation : undefined,
          employmentStatus: isExperience ? employmentStatus : undefined,
          startDate,
          endDate: needsEndDate ? endDate : undefined,
        }),
      });

      if (res.ok) {
        router.push("/admin");
        router.refresh();
        return;
      }
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || (isEdit ? "Failed to save changes." : "Failed to issue certificate."));
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const steps = isEdit
    ? [
        "The certificate ID, type and issue date stay the same",
        "The verification page shows the new details immediately",
        "Download the PDF again — copies printed earlier still show the old details",
      ]
    : [
        "Double-check names, gender and dates before issuing",
        "A unique certificate ID is assigned automatically",
        "Download the PDF from the dashboard to print or share",
        "Anyone can scan the QR code on the PDF to confirm the certificate is genuine",
      ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:gap-8">
      {/* Form card */}
      <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-800">
            {isEdit ? (
              <>
                Edit Certificate <span className="font-mono text-blue-700">{certId}</span>
              </>
            ) : (
              "Certificate Details"
            )}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            {isEdit ? "Correct the details below and save." : "Choose the certificate type and fill in the person's details."}
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="px-4 sm:px-6 py-5 sm:py-6 space-y-5">
          {/* Type */}
          <div>
            <span className={labelClass}>
              Certificate Type
              {isEdit && (
                <span className="block sm:inline sm:ml-2 mt-0.5 sm:mt-0 text-xs font-normal text-slate-400">
                  can&apos;t be changed — delete and re-issue instead
                </span>
              )}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {typeKeys.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setType(key)}
                  disabled={isEdit}
                  className={`text-left rounded-lg border px-4 py-3 transition disabled:cursor-default ${
                    type === key
                      ? "border-blue-500 bg-blue-50 ring-2 ring-blue-500/20"
                      : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className={`block text-sm font-semibold ${type === key ? "text-blue-700" : "text-slate-700"}`}>
                    {CERTIFICATE_TYPES[key].label}
                  </span>
                  <span className="block text-xs text-slate-500 mt-0.5">{TYPE_HINTS[key]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Salutation + name */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4">
            <div>
              <label htmlFor="salutation" className={labelClass}>Salutation</label>
              <select
                id="salutation"
                value={salutation}
                onChange={(e) => setSalutation(e.target.value as Salutation)}
                className={inputClass}
              >
                {(Object.keys(SALUTATIONS) as Salutation[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label htmlFor="fullName" className={labelClass}>Full Name</label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={touch("fullName")}
                required
                maxLength={LIMITS.name}
                aria-invalid={!!fieldError("fullName")}
                className={classFor("fullName")}
                placeholder="e.g. Ayesha Khan"
              />
              <FieldError message={fieldError("fullName")} />
            </div>
          </div>

          {/* Gender */}
          <div>
            <span className={labelClass}>
              Gender
              {impliedGender && <span className="ml-2 text-xs font-normal text-slate-400">set by salutation</span>}
            </span>
            <div className="flex gap-3">
              {(Object.keys(GENDERS) as GenderKey[]).map((g) => (
                <label
                  key={g}
                  className={`flex items-center gap-2 rounded-lg border px-4 py-2 text-sm cursor-pointer transition ${
                    effectiveGender === g ? "border-blue-500 bg-blue-50 text-blue-700 font-medium" : "border-slate-200 text-slate-600"
                  } ${impliedGender ? "opacity-60 cursor-not-allowed" : ""}`}
                >
                  <input
                    id={`gender-${g}`}
                    type="radio"
                    name="gender"
                    value={g}
                    checked={effectiveGender === g}
                    disabled={!!impliedGender}
                    onChange={() => setGender(g)}
                    className="accent-blue-600"
                  />
                  {GENDERS[g]}
                </label>
              ))}
            </div>
            {fieldError("gender") ? (
              <FieldError message={fieldError("gender")} />
            ) : (
              <p className="text-xs text-slate-400 mt-1">Used for he/she and his/her in the certificate text.</p>
            )}
          </div>

          {/* Relation + guardian */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="col-span-1">
              <label htmlFor="relation" className={labelClass}>Relation</label>
              <select
                id="relation"
                value={effectiveRelation}
                onChange={(e) => setRelation(e.target.value as Relation)}
                disabled={!effectiveGender}
                className={inputClass}
              >
                {!effectiveGender && <option value="">—</option>}
                {relationOptions.map((r) => (
                  <option key={r} value={r} title={RELATIONS[r].label}>{r}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <label htmlFor="guardianName" className={labelClass}>
                {effectiveRelation === "W/o" ? "Husband's Name" : "Father's Name"}
              </label>
              <input
                id="guardianName"
                type="text"
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                onBlur={touch("guardianName")}
                required
                maxLength={LIMITS.name}
                aria-invalid={!!fieldError("guardianName")}
                className={classFor("guardianName")}
                placeholder="e.g. Muhammad Khan"
              />
              <FieldError message={fieldError("guardianName")} />
            </div>
          </div>

          {/* Experience-only */}
          {isExperience && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="designation" className={labelClass}>Designation</label>
                <input
                  id="designation"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  onBlur={touch("designation")}
                  required
                  maxLength={LIMITS.designation}
                  aria-invalid={!!fieldError("designation")}
                  className={classFor("designation")}
                  placeholder={DEFAULT_DESIGNATION}
                />
                <FieldError message={fieldError("designation")} />
              </div>
              <div>
                <label htmlFor="employmentStatus" className={labelClass}>Employment Status</label>
                <select
                  id="employmentStatus"
                  value={employmentStatus}
                  onChange={(e) => setEmploymentStatus(e.target.value as EmploymentStatusKey)}
                  className={inputClass}
                >
                  {(Object.keys(EMPLOYMENT_STATUSES) as EmploymentStatusKey[]).map((s) => (
                    <option key={s} value={s}>{EMPLOYMENT_STATUSES[s].label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="startDate" className={labelClass}>Start Date</label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                onBlur={touch("startDate")}
                required
                min={EARLIEST_DATE}
                max={today}
                aria-invalid={!!fieldError("startDate")}
                className={classFor("startDate")}
              />
              <FieldError message={fieldError("startDate")} />
            </div>
            <div>
              <label htmlFor="endDate" className={labelClass}>End Date</label>
              {needsEndDate ? (
                <input
                  id="endDate"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  onBlur={touch("endDate")}
                  required
                  min={startDate || EARLIEST_DATE}
                  aria-invalid={!!fieldError("endDate")}
                  className={classFor("endDate")}
                />
              ) : (
                <input id="endDate" type="text" value="Present (currently employed)" disabled className={inputClass} />
              )}
              <FieldError message={needsEndDate ? fieldError("endDate") : undefined} />
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-3.5 py-2.5 rounded-lg space-y-1">
              {warnings.map((w) => (
                <p key={w} className="flex items-start gap-2">
                  <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  </svg>
                  {w}
                </p>
              ))}
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5 rounded-lg">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors shadow-sm"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  {isEdit ? "Saving…" : "Issuing…"}
                </span>
              ) : isEdit ? (
                "Save Changes"
              ) : (
                `Issue ${CERTIFICATE_TYPES[type].label}`
              )}
            </button>
            <Link
              href="/admin"
              className="px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>

      {/* Info panel */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-blue-800 mb-3 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {isEdit ? "About editing" : "What happens next"}
          </h3>
          <ul className="space-y-2.5 text-sm text-blue-700">
            {steps.map((text, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-blue-200 text-blue-800 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {!isEdit && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Certificate ID Format</h3>
            <p className="font-mono text-lg font-bold text-blue-600">
              WPC-{CERTIFICATE_TYPES[type].idCode}-{year}-XXXX
            </p>
            <p className="text-xs text-slate-400 mt-1">Auto-assigned, sequential per type and year</p>
          </div>
        )}

        {isExperience && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-2">Employment status wording</h3>
            <ul className="text-xs text-slate-500 space-y-1.5">
              <li><strong className="text-slate-700">Left / resigned:</strong> &ldquo;…is leaving / has left our organization of his own accord.&rdquo;</li>
              <li><strong className="text-slate-700">Tenure completed:</strong> &ldquo;…has successfully completed his tenure with us.&rdquo;</li>
              <li><strong className="text-slate-700">Currently employed:</strong> &ldquo;…has been working with us since…&rdquo; — no end date.</li>
              <li><strong className="text-slate-700">Don&apos;t state:</strong> no reason given, only the closing wishes.</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
