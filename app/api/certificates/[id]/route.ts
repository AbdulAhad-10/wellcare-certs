import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateCertificateInput } from "@/lib/certificate-validation";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

const findCertificate = (id: string) =>
  prisma.certificate.findFirst({ where: { OR: [{ id }, { certId: id }], deletedAt: null } });

const notFound = () => NextResponse.json({ error: "Certificate not found" }, { status: 404 });

export async function GET(_request: Request, { params }: Params) {
  try {
    const certificate = await findCertificate(params.id);
    return certificate ? NextResponse.json(certificate) : notFound();
  } catch (error) {
    console.error("Fetch certificate error:", error);
    return NextResponse.json({ error: "Failed to fetch certificate" }, { status: 500 });
  }
}

/** Edit a certificate. The ID, type and issue date never change. */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const existing = await findCertificate(params.id);
    if (!existing) return notFound();

    const body = await request.json().catch(() => null);
    const input = validateCertificateInput(body, existing.type);
    if (!input.ok) return NextResponse.json({ error: input.error }, { status: 400 });

    const certificate = await prisma.certificate.update({
      where: { id: existing.id },
      data: input.data,
    });
    return NextResponse.json(certificate);
  } catch (error) {
    console.error("Update certificate error:", error);
    return NextResponse.json({ error: "Failed to update certificate" }, { status: 500 });
  }
}

/**
 * Delete (revoke) a certificate. The row is kept with deletedAt set, so its ID is
 * never issued again and its QR code reports "revoked".
 */
export async function DELETE(_request: Request, { params }: Params) {
  try {
    const existing = await findCertificate(params.id);
    if (!existing) return notFound();

    await prisma.certificate.update({ where: { id: existing.id }, data: { deletedAt: new Date() } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete certificate error:", error);
    return NextResponse.json({ error: "Failed to delete certificate" }, { status: 500 });
  }
}
