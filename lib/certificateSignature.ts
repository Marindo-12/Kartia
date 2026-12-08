import { createHmac, timingSafeEqual } from "node:crypto";

type CertificateForSignature = {
  id: string;
  userId: string;
  title: string;
  points: number;
  issuerId: string | null;
  createdAt: Date;
};

function signingSecret() {
  const secret = process.env.CERTIFICATE_SIGNING_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("Certificate signing secret is not configured");
  return secret;
}

function payload(certificate: CertificateForSignature) {
  return JSON.stringify({
    id: certificate.id,
    userId: certificate.userId,
    title: certificate.title,
    points: certificate.points,
    issuerId: certificate.issuerId,
    createdAt: certificate.createdAt.toISOString(),
  });
}

export function signCertificate(certificate: CertificateForSignature) {
  return createHmac("sha256", signingSecret()).update(payload(certificate)).digest("hex");
}

export function verifyCertificateSignature(certificate: CertificateForSignature, signature: string | null) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = Buffer.from(signCertificate(certificate), "hex");
  const supplied = Buffer.from(signature, "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}
