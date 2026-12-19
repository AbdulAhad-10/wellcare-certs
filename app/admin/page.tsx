import Link from "next/link";
import type { Certificate } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatDate as formatDateBase } from "@/lib/format";
import { CERTIFICATE_TYPES } from "@/lib/certificate-options";
import DeleteCertificateButton from "@/components/DeleteCertificateButton";

// Always read fresh data; otherwise Next prerenders this page at build time.
export const dynamic = "force-dynamic";

const formatDate = (date: Date) => formatDateBase(date, "short");

function TypeBadge({ type }: { type: Certificate["type"] }) {
  return (
    <span
      className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
        type === "EXPERIENCE" ? "bg-violet-50 text-violet-700" : "bg-sky-50 text-sky-700"
      }`}
    >
      {CERTIFICATE_TYPES[type].short}
    </span>
  );
}

/** PDF / Edit / Delete buttons. `stretch` makes them share a row evenly (mobile cards). */
function CertificateActions({ cert, stretch = false }: { cert: Certificate; stretch?: boolean }) {
  const size = stretch ? "flex-1 justify-center py-2" : "py-1.5";
  return (
    <div className={`flex items-center gap-2 whitespace-nowrap ${stretch ? "w-full" : ""}`}>
      <a
        href={`/api/generate-pdf/${cert.certId}`}
        target="_blank"
        rel="noopener noreferrer"
        title="Download PDF"
        className={`inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 rounded-lg text-xs font-semibold transition-colors ${size}`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
        </svg>
        PDF
      </a>
      <Link
        href={`/admin/edit/${cert.certId}`}
        className={`inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-3 rounded-lg text-xs font-semibold transition-colors ${size}`}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
        Edit
      </Link>
      <DeleteCertificateButton certId={cert.certId} name={`${cert.salutation} ${cert.fullName}`} stretch={stretch} />
    </div>
  );
}

const th = "px-6 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide";

export default async function AdminDashboard() {
  const certificates = await prisma.certificate.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: "desc" },
  });

  const stats = [
    { label: "Total Issued", value: certificates.length, color: "text-slate-800" },
    { label: "Internship", value: certificates.filter((c) => c.type === "INTERNSHIP").length, color: "text-blue-600" },
    { label: "Experience", value: certificates.filter((c) => c.type === "EXPERIENCE").length, color: "text-violet-600" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top nav */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3 sm:py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-slate-800 truncate">Wellcare Certificates</h1>
              <p className="text-xs text-slate-400">Admin Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-1 sm:gap-3 flex-shrink-0">
            <Link
              href="/admin/new"
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-blue-600 hover:bg-blue-700 text-white px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="sm:hidden">New</span>
              <span className="hidden sm:inline">Issue New Certificate</span>
            </Link>
            <form action="/api/admin/logout" method="post">
              <button
                type="submit"
                className="px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-5 sm:py-8">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4 mb-5 sm:mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-3 sm:p-5">
              <p className="text-[10px] sm:text-xs text-slate-400 uppercase tracking-wide font-medium mb-1 truncate">{s.label}</p>
              <p className={`text-2xl sm:text-3xl font-bold ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Certificates */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">All Certificates</h2>
            <span className="text-xs text-slate-400">{certificates.length} record{certificates.length !== 1 ? "s" : ""}</span>
          </div>

          {certificates.length === 0 ? (
            <div className="py-16 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <p className="text-sm text-slate-500 font-medium">No certificates yet</p>
              <p className="text-xs text-slate-400 mt-1">Issue your first certificate to get started.</p>
            </div>
          ) : (
            <>
              {/* Cards: phones and tablets */}
              <ul className="lg:hidden divide-y divide-slate-100">
                {certificates.map((cert) => (
                  <li key={cert.id} className="px-4 sm:px-6 py-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-sm font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded whitespace-nowrap">
                        {cert.certId}
                      </span>
                      <TypeBadge type={cert.type} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 break-words">
                        {cert.salutation} {cert.fullName}
                      </p>
                      {cert.designation && <p className="text-xs text-slate-500">{cert.designation}</p>}
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div>
                        <dt className="text-slate-400">Period</dt>
                        <dd className="text-slate-700">
                          {formatDate(cert.startDate)} – {cert.endDate ? formatDate(cert.endDate) : "Present"}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-400">Issued</dt>
                        <dd className="text-slate-700">{formatDate(cert.issueDate)}</dd>
                      </div>
                    </dl>
                    <CertificateActions cert={cert} stretch />
                  </li>
                ))}
              </ul>

              {/* Table: laptops and up */}
              <table className="hidden lg:table w-full">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className={th}>Cert ID</th>
                    <th className={th}>Type</th>
                    <th className={th}>Full Name</th>
                    <th className={th}>Start Date</th>
                    <th className={th}>End Date</th>
                    <th className={th}>Issue Date</th>
                    <th className={th}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {certificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <span className="font-mono text-sm font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded whitespace-nowrap">
                          {cert.certId}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <TypeBadge type={cert.type} />
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className="font-medium text-slate-800">{cert.salutation} {cert.fullName}</span>
                        {cert.designation && <span className="block text-xs text-slate-400">{cert.designation}</span>}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">{formatDate(cert.startDate)}</td>
                      <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">{cert.endDate ? formatDate(cert.endDate) : "Present"}</td>
                      <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">{formatDate(cert.issueDate)}</td>
                      <td className="px-6 py-4">
                        <CertificateActions cert={cert} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
