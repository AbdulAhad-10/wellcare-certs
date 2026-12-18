// Portrait A4 letterhead certificate, rendered to PDF by headless Chrome.
import { CLINIC } from "@/lib/clinic";
import { SIGNATORY } from "@/lib/signatory";
import { buildCertificateContent, type CertificateData } from "@/lib/certificate-content";
import { escapeHtml, formatDate } from "@/lib/format";

export type TemplateAssets = {
  certId: string;
  verifyUrl: string;
  qrCodeDataUrl: string;
  logoDataUrl: string;
  signatureDataUrl: string;
};

const ICONS = {
  phone: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z"/></svg>`,
  facebook: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M22 12a10 10 0 10-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0022 12z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z"/></svg>`,
};

export function buildCertificateHtml(data: CertificateData, assets: TemplateAssets): string {
  const content = buildCertificateContent(data);
  const certId = escapeHtml(assets.certId);
  const para = (html: string) => `<p>${html}</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(content.title)} - ${certId}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Lato:ital,wght@0,400;0,700;1,400&display=swap');
  @page { size: A4; margin: 0; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 210mm; height: 297mm; }
  body { font-family: 'Lato', sans-serif; color: #37474F; background: #fff; }

  .page { position: relative; width: 210mm; height: 297mm; display: flex; flex-direction: column; overflow: hidden; }
  .bar-top { height: 5mm; background: linear-gradient(to right, #0D47A1, #1976D2, #42A5F5); flex-shrink: 0; }
  .bar-bottom { height: 3mm; background: linear-gradient(to right, #42A5F5, #1976D2, #0D47A1); flex-shrink: 0; }

  .watermark { position: absolute; top: 50%; left: 50%; width: 110mm; transform: translate(-50%, -45%); opacity: 0.025; pointer-events: none; }

  /* Letterhead */
  .header { display: flex; justify-content: space-between; align-items: center; padding: 8mm 16mm 5mm; }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand img { width: 62px; height: 62px; object-fit: contain; }
  .brand-name { font-family: 'Playfair Display', serif; font-size: 21px; font-weight: 700; color: #0D47A1; line-height: 1.15; }
  .brand-tag { font-size: 8.5px; letter-spacing: 2.5px; text-transform: uppercase; color: #78909C; margin-top: 3px; }
  .contact { display: flex; flex-direction: column; gap: 4px; font-size: 9.5px; color: #455A64; }
  .contact div { display: flex; align-items: center; gap: 6px; justify-content: flex-end; }
  .contact svg { width: 11px; height: 11px; color: #1565C0; flex-shrink: 0; }
  .contact .phone { font-weight: 700; font-size: 10.5px; color: #263238; }
  .address { display: flex; align-items: center; justify-content: center; gap: 6px; margin: 0 16mm; padding: 2.2mm 0; font-size: 9.5px; color: #455A64;
             border-top: 1.5px solid #1565C0; border-bottom: 1px solid #BBDEFB; background: #F5F9FF; }
  .address svg { width: 11px; height: 11px; color: #1565C0; }

  /* Body */
  .main { flex: 1; display: flex; flex-direction: column; padding: 7mm 20mm 0; position: relative; }
  .meta { display: flex; justify-content: space-between; font-size: 10.5px; color: #546E7A; }
  .meta strong { color: #263238; }
  .meta .ref { font-family: 'Courier New', monospace; font-weight: 700; color: #0D47A1; }
  .title { text-align: center; margin: 8mm 0 6mm; }
  .title h1 { font-family: 'Playfair Display', serif; font-size: 25px; font-weight: 700; color: #1A237E; letter-spacing: 0.5px; }
  .title .rule { width: 60px; height: 2px; background: #42A5F5; margin: 7px auto 7px; }
  .title .twimc { font-size: 10px; font-weight: 700; letter-spacing: 3px; text-transform: uppercase; color: #546E7A; }
  .body { font-size: 12.2px; line-height: 1.7; text-align: justify; }
  .body p { margin-bottom: 3.2mm; }
  .body strong { color: #0D47A1; }
  ul.duties { list-style: none; margin: 0 0 3.6mm; }
  ul.duties li { position: relative; padding-left: 24px; margin-bottom: 2mm; }
  /* Bullet: a small blue diamond in a soft halo, centred on the first line of text. */
  ul.duties li::before { content: ''; position: absolute; left: 5px; top: 7.5px; width: 6px; height: 6px; transform: rotate(45deg);
                         background: linear-gradient(135deg, #42A5F5, #0D47A1); border-radius: 1px;
                         box-shadow: 0 0 0 3px #E3F2FD; }

  /* Signature */
  .signature { margin-top: auto; align-self: flex-end; display: flex; flex-direction: column; align-items: center; gap: 2px; padding-bottom: 5mm; }
  .signature img { height: 80px; width: auto; display: block; margin-bottom: -3px; position: relative; z-index: 1; }
  .signature hr { width: 200px; border: none; border-top: 1.5px solid #90CAF9; margin-bottom: 5px; }
  .sig-name { font-size: 12px; font-weight: 700; color: #263238; }
  .sig-title { font-size: 8.5px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: #1565C0; }
  .sig-bg { font-size: 9px; font-style: italic; color: #78909C; }

  /* Footer */
  .footer { display: flex; justify-content: space-between; align-items: center; gap: 10mm; margin: 0 16mm; padding: 3.5mm 0 4mm; border-top: 1px solid #E3F2FD; }
  .verify { font-size: 9px; color: #78909C; line-height: 1.6; }
  .verify .id { font-family: 'Courier New', monospace; font-size: 11px; font-weight: 700; color: #0D47A1; }
  .verify .url { color: #1565C0; word-break: break-all; }
  .qr { text-align: center; }
  .qr img { width: 66px; height: 66px; display: block; padding: 3px; border: 1.5px solid #BBDEFB; border-radius: 6px; }
  .qr span { font-size: 6.5px; letter-spacing: 1.5px; text-transform: uppercase; color: #90A4AE; }
</style>
</head>
<body>
<div class="page">
  <div class="bar-top"></div>
  ${assets.logoDataUrl ? `<img class="watermark" src="${assets.logoDataUrl}" alt="" />` : ""}

  <div class="header">
    <div class="brand">
      ${assets.logoDataUrl ? `<img src="${assets.logoDataUrl}" alt="${escapeHtml(CLINIC.name)}" />` : ""}
      <div>
        <div class="brand-name">${escapeHtml(CLINIC.name)}</div>
        <div class="brand-tag">${escapeHtml(CLINIC.tagline)}</div>
      </div>
    </div>
    <div class="contact">
      <div class="phone">${ICONS.phone}${escapeHtml(CLINIC.phone)}</div>
      <div>${ICONS.facebook}${escapeHtml(CLINIC.facebook)}</div>
      <div>${ICONS.instagram}${escapeHtml(CLINIC.instagram)}</div>
    </div>
  </div>
  <div class="address">${ICONS.pin}${escapeHtml(CLINIC.address)}</div>

  <div class="main">
    <div class="meta">
      <div>Ref: <span class="ref">${certId}</span></div>
      <div>Date: <strong>${formatDate(data.issueDate)}</strong></div>
    </div>

    <div class="title">
      <h1>${escapeHtml(content.title)}</h1>
      <div class="rule"></div>
      <div class="twimc">To Whom It May Concern</div>
    </div>

    <div class="body">
      ${content.intro.map(para).join("\n      ")}
      <ul class="duties">
        ${content.items.map((item) => `<li>${item}</li>`).join("\n        ")}
      </ul>
      ${content.closing.map(para).join("\n      ")}
    </div>

    <div class="signature">
      ${assets.signatureDataUrl ? `<img src="${assets.signatureDataUrl}" alt="Signature" />` : ""}
      <hr />
      <div class="sig-name">${escapeHtml(SIGNATORY.name)}</div>
      <div class="sig-title">${escapeHtml(SIGNATORY.title)}</div>
      <div class="sig-bg">${escapeHtml(SIGNATORY.background)}</div>
    </div>
  </div>

  <div class="footer">
    <div class="verify">
      Certificate ID: <span class="id">${certId}</span><br />
      Verify this certificate by scanning the QR code or visiting<br />
      <span class="url">${escapeHtml(assets.verifyUrl)}</span>
    </div>
    <div class="qr">
      <img src="${assets.qrCodeDataUrl}" alt="Verify certificate" />
      <span>Scan to verify</span>
    </div>
  </div>
  <div class="bar-bottom"></div>
</div>
</body>
</html>`;
}
