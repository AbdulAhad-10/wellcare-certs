import Image from "next/image";
import { prisma } from "@/lib/prisma";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export default async function VerifyPage({
  params,
}: {
  params: { id: string };
}) {
  const { id } = params;

  const certificate = await prisma.certificate.findFirst({
    where: { OR: [{ id }, { certId: id }] },
  });

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
      {/* Header */}
      <div className="flex flex-col items-center mb-8">
        <div className="relative w-16 h-16 mb-3">
          <Image
            src="/assets/logo.png"
            alt="Wellcare Physiotherapy Center"
            fill
            className="object-contain"
          />
        </div>
        <h2 className="text-lg font-semibold text-gray-700">
          Wellcare Physiotherapy Center
        </h2>
        <p className="text-sm text-gray-400">Certificate Verification</p>
      </div>

      {certificate ? (
        <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md">
          {/* Green checkmark */}
          <div className="flex justify-center mb-5">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-green-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          </div>

          <h1 className="text-xl font-bold text-gray-800 text-center mb-1">
            Valid Certificate
          </h1>
          <p className="text-sm text-gray-500 text-center mb-6">
            This certificate has been verified successfully.
          </p>

          <div className="space-y-4 divide-y divide-gray-100">
            <div className="flex justify-between py-2">
              <span className="text-xs text-gray-400 uppercase tracking-wide">
                Intern Name
              </span>
              <span className="text-sm font-semibold text-gray-800">
                {certificate.fullName}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-xs text-gray-400 uppercase tracking-wide">
                Internship Period
              </span>
              <span className="text-sm text-gray-700 text-right">
                {formatDate(certificate.startDate)}
                <br />
                <span className="text-gray-400 text-xs">to</span>
                <br />
                {formatDate(certificate.endDate)}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-xs text-gray-400 uppercase tracking-wide">
                Issue Date
              </span>
              <span className="text-sm text-gray-700">
                {formatDate(certificate.issueDate)}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-xs text-gray-400 uppercase tracking-wide">
                Certificate ID
              </span>
              <span className="text-sm font-mono font-bold text-gray-800">
                {certificate.certId}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-md p-8 w-full max-w-md">
          <div className="flex justify-center mb-5">
            <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
          </div>

          <h1 className="text-xl font-bold text-gray-800 text-center mb-2">
            Certificate Not Found
          </h1>
          <p className="text-sm text-gray-500 text-center">
            No certificate was found for this ID. If you believe this is an
            error, please contact Wellcare Physiotherapy Center directly.
          </p>
        </div>
      )}
    </div>
  );
}
