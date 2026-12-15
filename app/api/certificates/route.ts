import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const certificates = await prisma.certificate.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(certificates);
  } catch {
    return NextResponse.json({ error: "Failed to fetch certificates" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fullName, startDate, endDate } = body;

    if (!fullName || !startDate || !endDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const year = new Date().getFullYear();
    const latest = await prisma.certificate.findFirst({
      where: { certId: { startsWith: `WPC-${year}-` } },
      orderBy: { certId: "desc" },
    });

    const next = latest ? parseInt(latest.certId.split("-")[2]) + 1 : 1;
    const certId = `WPC-${year}-${String(next).padStart(4, "0")}`;

    const certificate = await prisma.certificate.create({
      data: {
        certId,
        fullName,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      },
    });

    return NextResponse.json(certificate, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create certificate" }, { status: 500 });
  }
}
