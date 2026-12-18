// The person who signs every certificate. Shown on the PDF and the verify page.
// The signature image lives in /assets (not /public) so it isn't served as a
// standalone file; the PDF route embeds it.
export const SIGNATORY = {
  name: "Lt Cdr (Retd) Faiz Rasool",
  title: "Founder & Chief Executive",
  background: "Former Physiotherapist, Pakistan Navy",
  signatureFile: "assets/signature.png",
} as const;
