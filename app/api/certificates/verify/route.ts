import { prisma } from "@/lib/prisma";
import { verifyCertificateSignature } from "@/lib/certificateSignature";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const signature = searchParams.get("signature");

    if (!id) {
      return NextResponse.json({ error: "Certificate ID is required" }, { status: 400 });
    }

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: { user: { select: { name: true } } },
    });

    if (!certificate) {
      return NextResponse.json({ error: "Certificate not found" }, { status: 404 });
    }

    // If no signature provided, return basic info (public view)
    if (!signature) {
      return NextResponse.json({
        certificate: {
          id: certificate.id,
          title: certificate.title,
          userName: certificate.user.name,
          points: certificate.points,
          verified: certificate.verified,
          issuedBy: certificate.issuedBy,
          createdAt: certificate.createdAt.toISOString(),
        },
        verified: false,
      });
    }

    // Verify signature
    const certForSig = {
      id: certificate.id,
      userId: certificate.userId,
      title: certificate.title,
      points: certificate.points,
      issuerId: certificate.issuerId,
      createdAt: certificate.createdAt,
    };

    const isValid = verifyCertificateSignature(certForSig, signature);

    if (!isValid) {
      return NextResponse.json({
        certificate: {
          id: certificate.id,
          title: certificate.title,
          userName: certificate.user.name,
          points: certificate.points,
          verified: certificate.verified,
          issuedBy: certificate.issuedBy,
          createdAt: certificate.createdAt.toISOString(),
        },
        verified: false,
        error: "Invalid or tampered signature",
      });
    }

    return NextResponse.json({
      certificate: {
        id: certificate.id,
        title: certificate.title,
        userName: certificate.user.name,
        points: certificate.points,
        verified: certificate.verified,
        issuedBy: certificate.issuedBy,
        createdAt: certificate.createdAt.toISOString(),
      },
      verified: true,
    });
  } catch (error) {
    console.error("Verify certificate error:", error);
    return NextResponse.json({ error: "Failed to verify certificate" }, { status: 500 });
  }
}