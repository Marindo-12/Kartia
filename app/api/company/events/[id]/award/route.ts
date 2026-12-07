import { auth } from "@/lib/auth";
import { calculateUserLevel } from "@/lib/meritScore";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

function rankKey(rank: number) {
  if (rank === 1) return "1st";
  if (rank === 2) return "2nd";
  if (rank === 3) return "3rd";
  return `${rank}th`;
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "COMPANY" && actor.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await request.json();
    if (!Array.isArray(body.awards) || body.awards.length < 1 || body.awards.length > 500) {
      return NextResponse.json({ error: "Provide between 1 and 500 award decisions" }, { status: 400 });
    }
    const seenUsers = new Set<string>();
    const seenRanks = new Set<number>();
    for (const award of body.awards) {
      if (typeof award.userId !== "string" || !award.userId || (award.rank !== undefined && (!Number.isSafeInteger(award.rank) || award.rank < 1))) {
        return NextResponse.json({ error: "Award entries need a student and a valid rank" }, { status: 400 });
      }
      if (seenUsers.has(award.userId)) return NextResponse.json({ error: "A student can only appear once" }, { status: 400 });
      seenUsers.add(award.userId);
      if (award.rank !== undefined) {
        if (seenRanks.has(award.rank)) return NextResponse.json({ error: "Each rank can only be awarded once" }, { status: 400 });
        seenRanks.add(award.rank);
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.companyEvent.findFirst({
        where: { id, ...(actor.role === "ADMIN" ? {} : { company: { createdById: actor.id } }) },
      });
      if (!event) throw new Error("Event not found");
      if (event.status !== "PUBLISHED" || event.endDate > new Date()) throw new Error("Event must be complete before awarding prizes");
      if (!event.prizePool || typeof event.prizePool !== "object" || Array.isArray(event.prizePool)) throw new Error("Event has no prize pool");
      const prizePool = event.prizePool as Record<string, unknown>;

      const outcomes = [];
      for (const award of body.awards as Array<{ userId: string; rank?: number }>) {
        const prizeValue = award.rank === undefined
          ? prizePool.participants
          : prizePool[rankKey(award.rank)] ?? prizePool[String(award.rank)];
        if (!prizeValue || typeof prizeValue !== "object" || Array.isArray(prizeValue)) throw new Error(`Prize tier missing for ${award.rank === undefined ? "participants" : `rank ${award.rank}`}`);
        const prize = prizeValue as Record<string, unknown>;
        const points = prize.points ?? 0;
        if (!Number.isSafeInteger(points) || (points as number) < 0) throw new Error("Prize points are invalid");
        const prizeName = typeof prize.realPrize === "string" ? prize.realPrize.slice(0, 200) : null;

        const participation = await tx.eventParticipation.findUnique({ where: { eventId_userId: { eventId: id, userId: award.userId } } });
        if (!participation || !["REGISTERED", "SUBMITTED", "EVALUATED"].includes(participation.status)) throw new Error("One or more award recipients are not eligible participants");
        const marked = await tx.eventParticipation.updateMany({
          where: { id: participation.id, status: { in: ["REGISTERED", "SUBMITTED", "EVALUATED"] } },
          data: { rank: award.rank ?? null, awardedPoints: points as number, awardedPrize: prizeName, status: "AWARDED" },
        });
        if (marked.count !== 1) throw new Error("A participant has already been awarded");

        if ((points as number) > 0) {
          await tx.transaction.create({ data: {
            userId: award.userId,
            amount: points as number,
            type: "COMPANY_CHALLENGE",
            source: "COMPANY_CHALLENGE",
            validationMethod: "COMPANY_RANKING",
            note: `Award for ${event.title}${award.rank ? ` (rank ${award.rank})` : " (participant)"}`,
            metadata: { eventId: event.id, rank: award.rank ?? null, prize: prizeName },
          } });
          const meritLedger = await tx.transaction.aggregate({
            where: {
              userId: award.userId,
              isContested: false,
              amount: { gt: 0 },
              source: { in: ["PRESENCE", "PUNCTUALITY", "ACADEMIC_RESULT", "SCHOOL_ACTIVITY", "CERTIFICATE", "COMPANY_CHALLENGE", "POSITIVE_BEHAVIOR", "SERIES_BONUS"] },
            },
            _sum: { amount: true },
          });
          const meritScore = meritLedger._sum.amount ?? 0;
          await tx.user.update({ where: { id: award.userId }, data: { meritScore, level: calculateUserLevel(meritScore) } });
        }
        outcomes.push({ userId: award.userId, rank: award.rank ?? null, points, prize: prizeName });
      }
      await tx.companyEvent.update({ where: { id }, data: { status: "COMPLETED" } });
      return outcomes;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ awards: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to award event prizes";
    const status = message === "Event not found" ? 404 : message === "Forbidden" ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
