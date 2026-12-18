/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // Next 14 key (renamed to `serverExternalPackages` in Next 15). Keeps the
    // serverless Chromium out of the webpack bundle so it can find its binary.
    serverComponentsExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
    // Files the PDF function reads from disk at runtime; make sure Vercel ships them.
    outputFileTracingIncludes: {
      "/api/generate-pdf/[id]": [
        "./node_modules/@sparticuz/chromium/bin/**",
        "./public/assets/**",
        "./assets/signature.png",
      ],
    },
  },
};

export default nextConfig;
