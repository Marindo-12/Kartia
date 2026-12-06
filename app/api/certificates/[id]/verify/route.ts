import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as any).role;
  if (userRole !== "ADMIN" && userRole !== "TEACHER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { points } = body;

    const certificate = await prisma.certificate.findUnique({
      where: { id },
    });

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }

    if (certificate.verified) {
      return NextResponse.json({ error: "Already verified" }, { status: 400 });
    }

    // Use transaction to verify certificate and award points
    const result = await prisma.$transaction(async (tx) => {
      // Update certificate
      const updatedCert = await tx.certificate.update({
        where: { id },
        data: { verified: true },
      });

      // Create transaction for points
      await tx.transaction.create({
        data: {
          userId: certificate.userId,
          amount: points || certificate.points,
          type: "CERTIFICATE",
          note: `Certificate verified: ${certificate.title}`,
        },
      });

      return updatedCert;
    });

    return NextResponse.json({ certificate: result });
  } catch (error) {
    console.error("Verify certificate error:", error);
    return NextResponse.json({ error: "Failed to verify certificate" }, { status: 500 });
  }
}