import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  const { id, userId } = await params;

  try {
    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Only leader or admin can promote/demote
    if (team.leaderId !== actor.id && actor.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Cannot promote/demote self if not admin
    if (userId === actor.id && actor.role !== "ADMIN") {
      return NextResponse.json({ error: "Cannot modify your own role" }, { status: 400 });
    }

    const body = await request.json();
    const { role } = body;

    if (!["LEADER", "OFFICER", "MEMBER"].includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    // If promoting to LEADER, demote current leader
    if (role === "LEADER") {
      await prisma.$transaction(async (tx) => {
        // Demote current leader to OFFICER
        await tx.teamMember.updateMany({
          where: { teamId: id, role: "LEADER" },
          data: { role: "OFFICER" },
        });
        // Promote target to LEADER
        await tx.teamMember.update({
          where: { teamId_userId: { teamId: id, userId } },
          data: { role: "LEADER" },
        });
        // Update team leader
        await tx.team.update({ where: { id }, data: { leaderId: userId } });
      });
    } else {
      const updated = await prisma.teamMember.update({
        where: { teamId_userId: { teamId: id, userId } },
        data: { role },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update team member error:", error);
    return NextResponse.json({ error: "Failed to update member role" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; userId: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = session.user as SessionUser;
  const { id, userId } = await params;

  try {
    const team = await prisma.team.findUnique({ where: { id } });
    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    const membership = await prisma.teamMember.findUnique({
      where: { teamId_userId: { teamId: id, userId } },
    });

    if (!membership) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    // Allow: admin, team leader, or self-leave
    const isLeader = team.leaderId === actor.id;
    const isSelf = userId === actor.id;
    const isAdmin = actor.role === "ADMIN";

    if (!isAdmin && !isLeader && !isSelf) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Cannot remove leader unless admin
    if (membership.role === "LEADER" && !isAdmin) {
      return NextResponse.json({ error: "Cannot remove team leader. Transfer leadership first." }, { status: 400 });
    }

    await prisma.teamMember.delete({
      where: { teamId_userId: { teamId: id, userId } },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Remove team member error:", error);
    return NextResponse.json({ error: "Failed to remove member" }, { status: 500 });
  }
}