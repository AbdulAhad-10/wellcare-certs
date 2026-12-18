import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import AdminSubpage from "@/components/AdminSubpage";
import CertificateForm, { type CertificateFormValues } from "@/components/CertificateForm";
import { DEFAULT_DESIGNATION, type Relation, type Salutation } from "@/lib/certificate-options";

export const dynamic = "force-dynamic";

const toDateInput = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");

export default async function EditCertificatePage({ params }: { params: { id: string } }) {
  const cert = await prisma.certificate.findFirst({
    where: { OR: [{ id: params.id }, { certId: params.id }], deletedAt: null },
  });
  if (!cert) notFound();

  const initial: CertificateFormValues = {
    type: cert.type,
    salutation: cert.salutation as Salutation,
    fullName: cert.fullName,
    gender: cert.gender,
    relation: cert.relation as Relation,
    guardianName: cert.guardianName,
    designation: cert.designation ?? DEFAULT_DESIGNATION,
    employmentStatus: cert.employmentStatus ?? "LEFT",
    startDate: toDateInput(cert.startDate),
    endDate: toDateInput(cert.endDate),
  };

  return (
    <AdminSubpage crumb={`Edit ${cert.certId}`}>
      <CertificateForm mode="edit" certId={cert.certId} initial={initial} />
    </AdminSubpage>
  );
}
