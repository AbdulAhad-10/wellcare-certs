import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import QRCode from "qrcode";
import path from "path";
import fs from "fs";
import chromium from "@sparticuz/chromium";
import puppeteer from "puppeteer-core";
import { SIGNATORY } from "@/lib/signatory";
import { buildCertificateHtml } from "@/lib/certificate-template";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Cold-starting Chromium can exceed Vercel's default 10s limit.
export const maxDuration = 60;

const LOCAL_BROWSER_PATHS: Partial<Record<NodeJS.Platform, string[]>> = {
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ],
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ],
};

/**
 * On Vercel (Linux) use the serverless Chromium build. @sparticuz/chromium only
 * ships a Linux binary, so on Windows/macOS dev machines use an installed
 * Chrome/Edge instead. CHROME_EXECUTABLE_PATH overrides both.
 */
async function launchBrowser() {
  const override = process.env.CHROME_EXECUTABLE_PATH;
  if (override || process.platform !== "linux") {
    const executablePath =
      override || (LOCAL_BROWSER_PATHS[process.platform] ?? []).find((p) => fs.existsSync(p));
    if (!executablePath) {
      throw new Error(
        "No local Chrome/Edge found. Install Chrome or set CHROME_EXECUTABLE_PATH in .env."
      );
    }
    return puppeteer.launch({ executablePath, headless: true });
  }

  return puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: true,
  });
}

/** Read a file from the project as a data: URL, or "" if missing. */
function fileDataUrl(relativePath: string, mime: string): string {
  const fullPath = path.join(process.cwd(), relativePath);
  if (!fs.existsSync(fullPath)) {
    console.error(`Certificate asset missing: ${fullPath}`);
    return "";
  }
  return `data:${mime};base64,${fs.readFileSync(fullPath).toString("base64")}`;
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    const certificate = await prisma.certificate.findFirst({
      where: { OR: [{ id }, { certId: id }], deletedAt: null },
    });

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const verifyUrl = `${baseUrl}/verify/${certificate.certId}`;

    const qrCodeDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 200,
      margin: 1,
      color: { dark: "#0D47A1", light: "#FFFFFF" },
    });

    const html = buildCertificateHtml(certificate, {
      certId: certificate.certId,
      verifyUrl,
      qrCodeDataUrl,
      logoDataUrl: fileDataUrl("public/assets/logo.png", "image/png"),
      signatureDataUrl: fileDataUrl(SIGNATORY.signatureFile, "image/png"),
    });

    let browser;
    try {
      browser = await launchBrowser();

      const page = await browser.newPage();
      // The stylesheet @import blocks "load"; fonts.ready then waits for the font
      // files themselves, so the PDF uses the real typefaces.
      await page.setContent(html, { waitUntil: "load", timeout: 30_000 });
      await page.evaluate(() => document.fonts.ready);

      const pdfBuffer = await page.pdf({
        format: "A4",
        printBackground: true,
        preferCSSPageSize: true,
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
