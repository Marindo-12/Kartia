import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

const allowedCategories = new Set(["BOOKS", "CREATIONS", "SERVICES", "TICKETS", "OTHER"]);

export async function PATCH(request: Request) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const actor = session.user as { id: string; role?: string };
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
    const controls = await prisma.parentProfile.upsert({
      where: { userId: actor.id },
      create: { userId: actor.id, spendLimitDaily: body.spendLimitDaily, spendLimitMonthly: body.spendLimitMonthly, blockedCategories, notifications },
      update: { spendLimitDaily: body.spendLimitDaily, spendLimitMonthly: body.spendLimitMonthly, blockedCategories, notifications },
      select: { spendLimitDaily: true, spendLimitMonthly: true, blockedCategories: true, notifications: true },
    });
    return NextResponse.json({ controls });
  } catch {
    return NextResponse.json({ error: "Failed to save parent controls" }, { status: 500 });
  }
}
