import AdminSubpage from "@/components/AdminSubpage";
import CertificateForm from "@/components/CertificateForm";

export default function NewCertificatePage() {
  return (
    <AdminSubpage crumb="Issue New Certificate">
      <CertificateForm mode="create" />
    </AdminSubpage>
  );
}
