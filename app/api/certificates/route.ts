import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { CERTIFICATE_TYPES, type CertificateTypeKey } from "@/lib/certificate-options";
import { validateCertificateInput } from "@/lib/certificate-validation";

export const dynamic = "force-dynamic";

const MAX_ID_ATTEMPTS = 5;

export async function GET() {
  try {
    const certificates = await prisma.certificate.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(certificates);
  } catch (error) {
    console.error("Fetch certificates error:", error);
    return NextResponse.json({ error: "Failed to fetch certificates" }, { status: 500 });
  }
}

/**
 * Next sequential ID for the type and year, e.g. WPC-EXP-2026-0003.
 * Deliberately includes deleted certificates so their IDs are never reused.
 */
async function nextCertId(type: CertificateTypeKey, year: number): Promise<string> {
  const prefix = `WPC-${CERTIFICATE_TYPES[type].idCode}-${year}-`;
  const existing = await prisma.certificate.findMany({
    where: { certId: { startsWith: prefix } },
    select: { certId: true },
  });
  const max = existing.reduce((acc, { certId }) => {
    const n = parseInt(certId.slice(prefix.length), 10);
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = validateCertificateInput(body);
  if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });

  const year = new Date().getUTCFullYear();

  // Two admins issuing at the same moment can compute the same ID; the unique
  // constraint rejects the second one, so recompute and retry.
  for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt++) {
    try {
      const certificate = await prisma.certificate.create({
        data: { certId: await nextCertId(input.data.type, year), ...input.data },
      });
      return NextResponse.json(certificate, { status: 201 });
    } catch (error) {
      const isIdCollision =
        error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
      if (isIdCollision && attempt < MAX_ID_ATTEMPTS - 1) continue;
      console.error("Create certificate error:", error);
      return NextResponse.json({ error: "Failed to create certificate" }, { status: 500 });
    }
  }
  return NextResponse.json({ error: "Failed to create certificate" }, { status: 500 });
}
