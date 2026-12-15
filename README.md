# Wellcare Certificates

Certificate management system for **Wellcare Physiotherapy Center**. Issue internship certificates, generate downloadable PDFs, and allow public QR-code verification.

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Neon** (Postgres) via **Prisma ORM**
- **Puppeteer Core** + **@sparticuz/chromium** for PDF generation
- **qrcode** for QR code generation
- **Tailwind CSS** for UI
- Deployed on **Vercel**

---

## Setup

### 1. Clone and install

```bash
git clone <your-repo-url> wellcare-certificates
cd wellcare-certificates
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root (it is gitignored — never commit it). Both Next.js and the Prisma CLI read it:

```env
DATABASE_URL=postgresql://...         # Your Neon connection string
ADMIN_PASSWORD=your-secret-password   # Password for the admin panel
NEXT_PUBLIC_BASE_URL=https://wellcare-certificates.vercel.app  # Your deployed URL (or http://localhost:3000 for dev)
```

### 3. Run database migration

```bash
npx prisma migrate dev --name init
```

This creates the `Certificate` table in your Neon database.

### 4. Replace the logo

Replace `public/assets/logo.png` with the real clinic logo (PNG recommended, ~200×200px).

### 5. Start development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Usage

| URL | Description |
|---|---|
| `/admin/login` | Admin login page |
| `/admin` | Dashboard — list all certificates |
| `/admin/new` | Issue a new certificate |
| `/api/generate-pdf/[certId]` | Download PDF for a certificate |
| `/verify/[certId]` | Public verification page |

### Issuing a certificate

1. Go to `/admin/login` and enter the `ADMIN_PASSWORD`
2. Click **Issue New Certificate**
3. Fill in the intern's name and internship dates
4. Submit — the certificate is created with an auto-incremented ID (e.g. `WPC-2026-0001`)

### Downloading a PDF

From the admin dashboard, click **Download PDF** next to any certificate.

### Verifying a certificate

Scan the QR code on the PDF, or visit `/verify/WPC-YYYY-XXXX` directly.

---

## Deployment (Vercel)

1. Push to GitHub
2. Import the repo on [vercel.com](https://vercel.com)
3. Add the three environment variables in the Vercel project settings
4. Deploy

> **Note:** PDF generation uses `@sparticuz/chromium` which is optimized for Vercel's serverless environment. No extra configuration needed.

---

## Project Structure

```
app/
  admin/
    login/page.tsx       — Admin login form
    page.tsx             — Certificate dashboard
    new/page.tsx         — Issue new certificate
  verify/[id]/page.tsx   — Public verification page
  api/
    certificates/route.ts           — GET all, POST create
    certificates/[id]/route.ts      — GET single certificate
    generate-pdf/[id]/route.ts      — Generate + return PDF
    admin/login/route.ts            — Cookie-based auth
lib/
  prisma.ts              — Prisma client singleton
prisma/
  schema.prisma          — Database schema
middleware.ts            — Admin route protection
public/
  assets/logo.png        — Clinic logo (replace with real one)
```
