import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import QRCode from "qrcode";
import path from "path";
import fs from "fs";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function buildCertificateHtml(params: {
  fullName: string;
  startDate: Date;
  endDate: Date;
  issueDate: Date;
  certId: string;
  qrCodeBase64: string;
  logoBase64: string;
  logoMimeType: string;
}): string {
  const { fullName, startDate, endDate, issueDate, certId, qrCodeBase64, logoBase64, logoMimeType } = params;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Certificate - ${certId}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Lato:wght@300;400;700&display=swap');

    * { margin: 0; padding: 0; box-sizing: border-box; }

    html, body {
      width: 297mm;
      height: 210mm;
      background: #F0F6FF;
    }

    .page {
      width: 297mm;
      height: 210mm;
      background: #F0F6FF;
      display: flex;
      align-items: stretch;
      padding: 9mm;
    }

    /* Left accent bar */
    .accent-bar {
      width: 10mm;
      background: linear-gradient(to bottom, #1565C0, #0D47A1, #1976D2);
      border-radius: 4px 0 0 4px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 12mm 0;
    }

    .accent-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: rgba(255,255,255,0.5);
    }

    .accent-dot.active {
      background: #fff;
      width: 6px;
      height: 6px;
    }

    /* Main card */
    .card {
      flex: 1;
      background: #ffffff;
      border: 1px solid #BBDEFB;
      border-left: none;
      border-radius: 0 4px 4px 0;
      display: flex;
      flex-direction: column;
      padding: 8mm 11mm 7mm 11mm;
      position: relative;
      overflow: hidden;
    }

    /* Subtle watermark circle top-right */
    .card::before {
      content: '';
      position: absolute;
      top: -40mm;
      right: -30mm;
      width: 90mm;
      height: 90mm;
      border-radius: 50%;
      background: radial-gradient(circle, #E3F2FD 0%, transparent 70%);
      pointer-events: none;
    }

    /* Top border accent line */
    .top-line {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 3px;
      background: linear-gradient(to right, #1565C0, #42A5F5, #1565C0);
    }

    /* Header row */
    .header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 5mm;
    }

    .logo-wrap {
      width: 58px;
      height: 58px;
      border-radius: 12px;
      background: #E3F2FD;
      border: 2px solid #BBDEFB;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      flex-shrink: 0;
    }

    .logo {
      width: 52px;
      height: 52px;
      object-fit: contain;
    }

    .clinic-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .clinic-name {
      font-family: 'Lato', sans-serif;
      font-size: 14px;
      font-weight: 700;
      color: #0D47A1;
      letter-spacing: 0.5px;
    }

    .clinic-tagline {
      font-family: 'Lato', sans-serif;
      font-size: 9px;
      color: #90A4AE;
      letter-spacing: 2px;
      text-transform: uppercase;
    }

    /* Divider */
    .divider {
      width: 100%;
      height: 1px;
      background: linear-gradient(to right, #1565C0, #BBDEFB, transparent);
      margin-bottom: 5mm;
    }

    /* Main content */
    .main {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: 7px;
    }

    .presented-to {
      font-family: 'Lato', sans-serif;
      font-size: 9px;
      font-weight: 400;
      color: #90A4AE;
      letter-spacing: 3.5px;
      text-transform: uppercase;
    }

    .recipient-name {
      font-family: 'Playfair Display', serif;
      font-size: 30px;
      font-weight: 600;
      color: #0D47A1;
      font-style: italic;
      line-height: 1.1;
    }

    .title-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 2px 0;
    }

    .title-line {
      flex: 1;
      height: 1px;
      background: linear-gradient(to right, transparent, #BBDEFB);
    }

    .title-line.right {
      background: linear-gradient(to left, transparent, #BBDEFB);
    }

    .certificate-title {
      font-family: 'Playfair Display', serif;
      font-size: 32px;
      font-weight: 700;
      color: #1A237E;
      letter-spacing: 0.5px;
      white-space: nowrap;
    }

    .body-text {
      font-family: 'Lato', sans-serif;
      font-size: 12.5px;
      color: #546E7A;
      line-height: 1.9;
      max-width: 430px;
    }

    .body-text strong {
      color: #1565C0;
      font-weight: 700;
    }

    /* Signature */
    .signature-area {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      margin-top: 4mm;
    }

    .signature-line {
      width: 140px;
      border: none;
      border-top: 1.5px solid #90CAF9;
    }

    .signature-label {
      font-family: 'Lato', sans-serif;
      font-size: 8px;
      color: #90A4AE;
      letter-spacing: 2.5px;
      text-transform: uppercase;
    }

    /* Footer */
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 4mm;
      padding-top: 3mm;
      border-top: 1px solid #E3F2FD;
    }

    .footer-block {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .footer-block.center {
      align-items: center;
    }

    .footer-label {
      font-family: 'Lato', sans-serif;
      font-size: 7.5px;
      color: #90A4AE;
      letter-spacing: 2px;
      text-transform: uppercase;
    }

    .footer-value {
      font-family: 'Lato', sans-serif;
      font-size: 11px;
      color: #37474F;
    }

    .footer-value.mono {
      font-family: 'Courier New', monospace;
      font-size: 12px;
      font-weight: 700;
      color: #0D47A1;
    }

    .qr-block {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }

    .qr-wrap {
      padding: 4px;
      background: #fff;
      border: 1.5px solid #BBDEFB;
      border-radius: 6px;
    }

    .qr-code {
      width: 70px;
      height: 70px;
      display: block;
    }

    .scan-text {
      font-family: 'Lato', sans-serif;
      font-size: 6.5px;
      color: #90A4AE;
      letter-spacing: 1.5px;
      text-transform: uppercase;
    }
  </style>
</head>
<body>
  <div class="page">

    <!-- Left accent bar -->
    <div class="accent-bar">
      <div class="accent-dot"></div>
      <div class="accent-dot"></div>
      <div class="accent-dot active"></div>
      <div class="accent-dot active"></div>
      <div class="accent-dot active"></div>
      <div class="accent-dot"></div>
      <div class="accent-dot"></div>
    </div>

    <!-- Main white card -->
    <div class="card">
      <div class="top-line"></div>

      <!-- Header -->
      <div class="header">
        <div class="logo-wrap">
          <img class="logo" src="data:${logoMimeType};base64,${logoBase64}" alt="Wellcare" />
        </div>
        <div class="clinic-info">
          <div class="clinic-name">Wellcare Physiotherapy Center</div>
          <div class="clinic-tagline">Healthcare &amp; Rehabilitation</div>
        </div>
      </div>

      <div class="divider"></div>

      <!-- Main content -->
      <div class="main">
        <div class="presented-to">This certificate is proudly presented to</div>
        <div class="recipient-name">${fullName}</div>

        <div class="title-row">
          <div class="title-line"></div>
          <div class="certificate-title">Certificate of Internship</div>
          <div class="title-line right"></div>
        </div>

        <p class="body-text">
          This is to certify that <strong>${fullName}</strong> has successfully completed an internship
          at Wellcare Physiotherapy Center from <strong>${formatDate(startDate)}</strong> to <strong>${formatDate(endDate)}</strong>.
        </p>
      </div>

      <!-- Signature -->
      <div class="signature-area">
        <hr class="signature-line" />
        <div class="signature-label">Authorized Signatory</div>
      </div>

      <!-- Footer -->
      <div class="footer">
        <div class="footer-block">
          <div class="footer-label">Issue Date</div>
          <div class="footer-value">${formatDate(issueDate)}</div>
        </div>

        <div class="footer-block center">
          <div class="footer-label">Certificate ID</div>
          <div class="footer-value mono">${certId}</div>
        </div>

        <div class="qr-block">
          <div class="qr-wrap">
            <img class="qr-code" src="${qrCodeBase64}" alt="Verify certificate" />
          </div>
          <div class="scan-text">Scan to verify</div>
        </div>
      </div>

    </div>
  </div>
</body>
</html>`;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const certificate = await prisma.certificate.findFirst({
      where: { OR: [{ id }, { certId: id }] },
    });

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const verifyUrl = `${baseUrl}/verify/${certificate.certId}`;

    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 160,
      margin: 1,
      color: { dark: "#0D47A1", light: "#FFFFFF" },
    });

    // Read logo and convert to base64 (try PNG then SVG)
    const logoPng = path.join(process.cwd(), "public", "assets", "logo.png");
    const logoSvg = path.join(process.cwd(), "public", "assets", "logo.svg");
    let logoBase64 = "";
    let logoMimeType = "image/png";
    if (fs.existsSync(logoPng)) {
      logoBase64 = fs.readFileSync(logoPng).toString("base64");
    } else if (fs.existsSync(logoSvg)) {
      logoBase64 = fs.readFileSync(logoSvg).toString("base64");
      logoMimeType = "image/svg+xml";
    }

    const html = buildCertificateHtml({
      fullName: certificate.fullName,
      startDate: certificate.startDate,
      endDate: certificate.endDate,
      issueDate: certificate.issueDate,
      certId: certificate.certId,
      qrCodeBase64: qrCodeDataUrl,
      logoBase64,
      logoMimeType,
    });

    // Launch puppeteer with @sparticuz/chromium
    let browser;
    try {
      browser = await puppeteer.launch({
        args: chromium.args,
        executablePath: await chromium.executablePath(),
        headless: true,
      });

      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: "load" });

      const pdfBuffer = await page.pdf({
        format: "A4",
        landscape: true,
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });

      return new NextResponse(Buffer.from(pdfBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="${certificate.certId}.pdf"`,
        },
      });
    } finally {
      if (browser) await browser.close();
    }
  } catch (error) {
    console.error("PDF generation error:", error);
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 });
  }
}
