import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enforceParentSpendingControls } from "@/lib/parentControls";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

const simulatedActions = {
  PRESENCE: { amount: 10, source: "PRESENCE", note: "Daily presence" },
  NOTE: { amount: 20, source: "ACADEMIC_RESULT", note: "Good grade" },
  PROJET: { amount: 50, source: "SCHOOL_ACTIVITY", note: "Project completed" },
  BUS: { amount: -5, source: "VENDOR_PAYMENT", note: "Bus ticket" },
  BUVETTE: { amount: -3, source: "VENDOR_PAYMENT", note: "Snack" },
} as const;

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  if (actor.role !== "TEACHER" && actor.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { userId, type, amount } = body;

    if (typeof userId !== "string" || typeof type !== "string" || !Object.hasOwn(simulatedActions, type)) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    const action = simulatedActions[type as keyof typeof simulatedActions];
    if (amount !== action.amount) return NextResponse.json({ error: "Invalid simulated amount" }, { status: 400 });

    const targetUser = await prisma.user.findFirst({
      where: { id: userId, role: "STUDENT" },
      select: { id: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const transaction = await prisma.$transaction(async (tx) => {
      if (action.amount < 0) {
        await enforceParentSpendingControls(tx, userId, Math.abs(action.amount));
        const balance = await tx.transaction.aggregate({ where: { userId, OR: [{ isContested: false }, { isContested: true, amount: { lt: 0 } }] }, _sum: { amount: true } });
        if ((balance._sum.amount ?? 0) + action.amount < 0) throw new Error("Insufficient balance");
      }
      return tx.transaction.create({ data: {
        userId,
        amount: action.amount,
        type,
        note: action.note,
        source: action.source,
        validatorId: actor.id,
        validationMethod: actor.role === "TEACHER" ? "TEACHER_MANUAL" : "ADMIN_MANUAL",
      } });
    }, { isolationLevel: "Serializable" });

    return NextResponse.json({ transaction });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to simulate scan";
    const status = message === "Insufficient balance" || message.includes("limit") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
