import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signCertificate, verifyCertificateSignature } from "@/lib/certificateSignature";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const certificate = await prisma.certificate.findUnique({ where: { id } });
    if (!certificate || !certificate.verified) return NextResponse.json({ valid: false }, { status: 404 });
    const valid = verifyCertificateSignature(certificate, certificate.digitalSig);
    return NextResponse.json({
      valid,
      certificate: valid ? {
        id: certificate.id,
        title: certificate.title,
        issuedBy: certificate.issuedBy,
        issuedAt: certificate.updatedAt,
      } : undefined,
    }, { status: valid ? 200 : 409 });
  } catch {
    return NextResponse.json({ error: "Certificate verification is unavailable" }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const actor = session.user as SessionUser;
    const result = await prisma.$transaction(async (tx) => {
      const certificate = await tx.certificate.findUnique({ where: { id } });
      if (!certificate) throw new Error("CERTIFICATE_NOT_FOUND");
      if (certificate.verified) throw new Error("CERTIFICATE_ALREADY_VERIFIED");

      const signature = signCertificate({ ...certificate, issuerId: actor.id });
      const claimed = await tx.certificate.updateMany({
        where: { id, verified: false },
        data: { verified: true, issuerId: actor.id, issuedBy: actor.name || actor.role, digitalSig: signature },
      });
      if (claimed.count !== 1) throw new Error("CERTIFICATE_ALREADY_VERIFIED");

      await tx.transaction.create({
        data: {
          userId: certificate.userId,
          amount: certificate.points,
          type: "CERTIFICATE",
          note: `Certificate verified: ${certificate.title}`,
          source: "CERTIFICATE",
          validatorId: actor.id,
          validationMethod: actor.role === "TEACHER" ? "TEACHER_MANUAL" : "ADMIN_MANUAL",
        },
      });

      await tx.auditLog.create({ data: {
        actorId: actor.id,
        action: "VERIFY",
        entityType: "Certificate",
        entityId: id,
        newValues: { verified: true, points: certificate.points, issuerId: actor.id, digitalSig: signature },
        reason: "Certificate approved and points awarded",
      } });

      return tx.certificate.findUniqueOrThrow({ where: { id } });
    });

    return NextResponse.json({ certificate: result });
  } catch (error) {
    if (error instanceof Error && error.message === "CERTIFICATE_NOT_FOUND") return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    if (error instanceof Error && error.message === "CERTIFICATE_ALREADY_VERIFIED") return NextResponse.json({ error: "Already verified" }, { status: 409 });
    console.error("Verify certificate error:", error);
    return NextResponse.json({ error: "Failed to verify certificate" }, { status: 500 });
  }
}
