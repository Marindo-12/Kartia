import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { apiRateLimit } from "@/lib/middleware/rateLimit";
import { z } from "zod";
import { validateBody } from "@/lib/validators";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const availableDesigns = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

const cardDesignSchema = z.object({
  design: z.enum(availableDesigns),
});

export async function GET(request: NextRequest) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;
  return NextResponse.json({ designs: availableDesigns });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const rateLimitResponse = apiRateLimit(request);
  if (rateLimitResponse) return rateLimitResponse;

  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  const { id } = await params;

  try {
    const card = await prisma.card.findUnique({
      where: { id },
      include: { user: { select: { id: true, meritScore: true, level: true } } },
    });

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    // Only card owner or admin can change design
    if (card.userId !== actor.id && actor.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const validation = await validateBody(request, cardDesignSchema);
    if (!validation.success) return validation.error;
    const { design } = validation.data;

    // Check if design is unlocked (could add merit/level requirements here)
    // For now, all designs available to all students
    const updated = await prisma.card.update({
      where: { id },
      data: { design },
    });

    return NextResponse.json({ card: updated });
  } catch (error) {
    console.error("Update card design error:", error);
    return NextResponse.json({ error: "Failed to update card design" }, { status: 500 });
  }
}