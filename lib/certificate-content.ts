// Builds the wording of each certificate type as safe HTML fragments.
// Every value from the database is escaped here; the fixed text is trusted.
import { CLINIC } from "@/lib/clinic";
import { CERTIFICATE_TYPES, type CertificateTypeKey, type EmploymentStatusKey, type GenderKey } from "@/lib/certificate-options";
import { escapeHtml, formatDate } from "@/lib/format";

export type CertificateData = {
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
  issueDate: Date;
};

export type CertificateContent = {
  title: string;
  /** Paragraphs before the numbered list. */
  intro: string[];
  items: string[];
  /** Paragraphs after the numbered list. */
  closing: string[];
};

function pronouns(gender: GenderKey) {
  return gender === "FEMALE"
    ? { he: "she", He: "She", his: "her", His: "Her", him: "her" }
    : { he: "he", He: "He", his: "his", His: "His", him: "him" };
}

const b = (text: string) => `<strong>${escapeHtml(text)}</strong>`;
const article = (word: string) => (/^[aeiou]/i.test(word) ? "an" : "a");
const CLINIC_AT = `${CLINIC.name}, ${CLINIC.location}`;

const INTERNSHIP_ITEMS = [
  ["Musculoskeletal &amp; Orthopedic Rehabilitation", "Assisting with post-operative care, joint mobilization, and therapeutic exercises."],
  ["Neurological Physiotherapy", "Supporting neuro-rehabilitation protocols for stroke, spinal cord injuries, and neuromuscular disorders."],
  ["Electrotherapy &amp; Modalities", "Safely administering shortwave diathermy, ultrasound therapy, TENS, IFT, and heat/cold therapy under supervision."],
  ["Patient Education", "Guiding patients and their families on home exercise programs and ergonomic posture correction."],
].map(([head, text]) => `<strong>${head}:</strong> ${text}`);

const EXPERIENCE_ITEMS = [
  "Conducting comprehensive physical assessments and functional evaluations, and diagnosing musculoskeletal, neurological, orthopedic, and sports-related conditions.",
  "Designing and implementing individualized rehabilitation and treatment plans, including manual therapy, joint mobilization, and exercise therapy.",
  "Administering therapeutic modalities including electrotherapy, dry needling, dry cupping, and K-taping.",
  "Monitoring patient progress, updating clinical documentation, and educating patients and caregivers on home exercise programs and injury prevention.",
  "Collaborating with multidisciplinary medical teams to ensure optimal patient recovery.",
];

export function buildCertificateContent(c: CertificateData): CertificateContent {
  const p = pronouns(c.gender);
  const person = `${b(`${c.salutation} ${c.fullName}`)}, ${escapeHtml(c.relation)} ${escapeHtml(c.guardianName)}`;
  const start = b(formatDate(c.startDate));
  const end = c.endDate ? b(formatDate(c.endDate)) : "";
  const title = CERTIFICATE_TYPES[c.type].label;

  if (c.type === "INTERNSHIP") {
    return {
      title,
      intro: [
        `This is to certify that ${person}, has successfully completed ${p.his} clinical internship as an ${b("Internee Physiotherapist")} at ${CLINIC_AT} from ${start} to ${end}.`,
        `During this internship period, ${p.he} demonstrated strong clinical skills and professionalism while assisting in the assessment, diagnosis, and rehabilitation of patients across various departments, including:`,
      ],
      items: INTERNSHIP_ITEMS,
      closing: [
        `${p.He} remained punctual, dedicated, and compassionate toward patients throughout ${p.his} tenure. ${p.His} conduct and clinical performance were found to be highly satisfactory.`,
        `We wish ${p.him} continued success in ${p.his} future medical and professional endeavors.`,
      ],
    };
  }

  // EXPERIENCE
  const status = c.employmentStatus ?? "UNSTATED";
  const current = status === "CURRENT" || !c.endDate;
  const endInFuture = !current && c.endDate! > c.issueDate;
  const designation = c.designation || "Physiotherapist";
  const role = `as ${article(designation)} ${b(designation)}`;

  let service: string;
  if (current) service = `has been working with ${CLINIC_AT} ${role} since ${start}`;
  else if (endInFuture) service = `has been working with ${CLINIC_AT} ${role} since ${start}, with ${p.his} last working day being ${end}`;
  else service = `worked with ${CLINIC_AT} ${role} from ${start} to ${end}`;

  let departure = "";
  if (status === "LEFT") departure = `${p.He} ${endInFuture ? "is leaving" : "has left"} our organization of ${p.his} own accord. `;
  else if (status === "COMPLETED") departure = `${p.He} ${endInFuture ? "is concluding" : "has successfully completed"} ${p.his} tenure with us. `;
  else if (current) departure = `${p.He} is currently serving with us, and this certificate is issued upon ${p.his} request. `;

  return {
    title,
    intro: [
      `This is to certify that ${person}, ${service}.`,
      `During ${p.his} tenure with us, ${p.his} key responsibilities and clinical duties ${current ? "include" : "included"}:`,
    ],
    items: EXPERIENCE_ITEMS,
    closing: [
      current
        ? `We have found ${p.him} to be sincere, dedicated, and clinically proficient. ${p.He} has demonstrated strong professional ethics and empathy toward patients, and maintains excellent rapport with colleagues and staff.`
        : `We found ${p.him} to be sincere, dedicated, and clinically proficient. ${p.He} demonstrated strong professional ethics and empathy toward patients, and maintained excellent rapport with colleagues and staff.`,
      `${departure}We wish ${p.him} continued success in ${current ? "" : "all "}${p.his} ${current ? "" : "future "}clinical and professional endeavors.`,
    ],
  };
}
