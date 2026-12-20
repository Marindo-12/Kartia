import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function GET() {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  const userId = (session.user as SessionUser).id;
  const isAdmin = userRole === "ADMIN" || userRole === "TEACHER";

  const certificates = await prisma.certificate.findMany({
    where: isAdmin ? {} : { userId },
    include: { user: true },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ certificates });
}

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as SessionUser).role;
  const userId = (session.user as SessionUser).id;
  const isAdmin = userRole === "ADMIN" || userRole === "TEACHER";

  try {
    const body = await request.json();
    const { title, fileUrl, points, platform, certificateId, obtainedAt, userId: targetUserId } = body;

    if (typeof title !== "string" || !title.trim() || title.trim().length > 200 || typeof fileUrl !== "string" || !fileUrl.trim() || (isAdmin && points === undefined)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (isAdmin && (typeof points !== "number" || !Number.isSafeInteger(points) || points < 0 || points > 100)) {
      return NextResponse.json({ error: "Points must be a whole number between 0 and 100" }, { status: 400 });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(fileUrl.trim());
    } catch {
      return NextResponse.json({ error: "Enter a valid certificate URL" }, { status: 400 });
    }
    if (parsedUrl.protocol !== "https:") {
      return NextResponse.json({ error: "Certificate links must use HTTPS" }, { status: 400 });
    }

    const allowedHosts: Record<string, string[]> = {
      Coursera: ["coursera.org"],
      Udemy: ["udemy.com"],
      edX: ["edx.org"],
      "LinkedIn Learning": ["linkedin.com"],
      Google: ["google.com", "skillshop.exceedlms.com"],
    };
    if (!isAdmin) {
      if (typeof platform !== "string" || ![...Object.keys(allowedHosts), "Autre"].includes(platform)) {
        return NextResponse.json({ error: "Select a supported certificate platform" }, { status: 400 });
      }
      const hosts = allowedHosts[platform];
      if (hosts && !hosts.some((host) => parsedUrl.hostname === host || parsedUrl.hostname.endsWith(`.${host}`))) {
        return NextResponse.json({ error: `The URL domain does not match ${platform}` }, { status: 400 });
      }
      if (typeof certificateId !== "string" || certificateId.length > 120) {
        return NextResponse.json({ error: "Certificate ID must be 120 characters or fewer" }, { status: 400 });
      }
      if (typeof obtainedAt !== "string" || (obtainedAt && (!/^\d{4}-\d{2}-\d{2}$/.test(obtainedAt) || Number.isNaN(Date.parse(`${obtainedAt}T00:00:00Z`)) || new Date(`${obtainedAt}T00:00:00Z`).toISOString().slice(0, 10) !== obtainedAt || Date.parse(`${obtainedAt}T00:00:00Z`) > Date.now()))) {
        return NextResponse.json({ error: "Enter a valid certificate date" }, { status: 400 });
      }
    }

    const finalUserId = isAdmin && targetUserId ? targetUserId : userId;
    if (isAdmin && targetUserId && typeof targetUserId !== "string") {
      return NextResponse.json({ error: "A valid student is required" }, { status: 400 });
    }
    const student = await prisma.user.findFirst({ where: { id: finalUserId, role: "STUDENT" }, select: { id: true } });
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    const duplicate = await prisma.certificate.findFirst({ where: { userId: finalUserId, fileUrl: parsedUrl.toString() }, select: { id: true } });
    if (duplicate) return NextResponse.json({ error: "This certificate link has already been submitted" }, { status: 409 });

    const certificate = await prisma.certificate.create({
      data: {
        title: title.trim(),
        fileUrl: parsedUrl.toString(),
        points: isAdmin ? points : 0,
        issuedBy: isAdmin ? null : platform,
        metadata: isAdmin ? undefined : {
          platform,
          certificateId: certificateId.trim() || null,
          obtainedAt: obtainedAt || null,
        },
        userId: finalUserId,
        verified: false,
      },
      include: { user: true },
    });

    return NextResponse.json({ certificate });
  } catch (error) {
    console.error("Create certificate error:", error);
    return NextResponse.json({ error: "Failed to create certificate" }, { status: 500 });
  }
}
