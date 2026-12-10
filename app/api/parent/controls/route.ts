import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const allowedCategories = new Set(["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"]);

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as SessionUser;
  if (actor.role !== "PARENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const body = await request.json();
    const validLimit = (value: unknown) => value === null || (Number.isSafeInteger(value) && (value as number) >= 0 && (value as number) <= 1_000_000);
    if (!validLimit(body.spendLimitDaily) || !validLimit(body.spendLimitMonthly)) {
      return NextResponse.json({ error: "Limits must be whole point amounts between 0 and 1,000,000, or empty" }, { status: 400 });
    }
    if (!Array.isArray(body.blockedCategories) || body.blockedCategories.some((value: unknown) => typeof value !== "string" || !allowedCategories.has(value))) {
      return NextResponse.json({ error: "Choose valid store categories" }, { status: 400 });
    }
    if (body.notifications !== undefined && typeof body.notifications !== "boolean") {
      return NextResponse.json({ error: "Notification preference must be true or false" }, { status: 400 });
    }
    const blockedCategories = [...new Set(body.blockedCategories as string[])];
    const notifications = body.notifications ?? true;
    const controls = await prisma.$transaction(async (tx) => {
      const previous = await tx.parentProfile.findUnique({ where: { userId: actor.id } });
      const updated = await tx.parentProfile.upsert({
        where: { userId: actor.id },
        create: { userId: actor.id, spendLimitDaily: body.spendLimitDaily, spendLimitMonthly: body.spendLimitMonthly, blockedCategories, notifications },
        update: { spendLimitDaily: body.spendLimitDaily, spendLimitMonthly: body.spendLimitMonthly, blockedCategories, notifications },
        select: { spendLimitDaily: true, spendLimitMonthly: true, blockedCategories: true, notifications: true },
      });
      const changed = !previous
        || previous.spendLimitDaily !== updated.spendLimitDaily
        || previous.spendLimitMonthly !== updated.spendLimitMonthly
        || previous.notifications !== updated.notifications
        || JSON.stringify(previous.blockedCategories) !== JSON.stringify(updated.blockedCategories);
      if (changed) {
        await tx.auditLog.create({ data: {
          actorId: actor.id, action: "UPDATE", entityType: "ParentProfile", entityId: actor.id,
          oldValues: previous ? {
            spendLimitDaily: previous.spendLimitDaily,
            spendLimitMonthly: previous.spendLimitMonthly,
            blockedCategories: previous.blockedCategories,
            notifications: previous.notifications,
          } : { profile: "not configured" },
          newValues: {
            spendLimitDaily: updated.spendLimitDaily,
            spendLimitMonthly: updated.spendLimitMonthly,
            blockedCategories: updated.blockedCategories,
            notifications: updated.notifications,
          },
          reason: "Parent updated household spending controls",
        } });
      }
      return updated;
    }, { isolationLevel: "Serializable" });
    return NextResponse.json({ controls });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2034") {
      return NextResponse.json({ error: "Household controls changed concurrently; reload and try again" }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to save parent controls" }, { status: 500 });
  }
}
