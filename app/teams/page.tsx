import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { TeamsClient } from "@/components/TeamsClient";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function TeamsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = session.user as SessionUser;
  const userId = user.id;
  const userRole = user.role;

  // Get teams with member info
  const teams = await prisma.team.findMany({
    include: {
      leader: { select: { id: true, name: true, email: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true, role: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const transformTeam = (t: typeof teams[0], myRole?: string) => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    myRole,
    members: t.members.map(m => ({
      userId: m.userId,
      role: m.role,
      user: {
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        role: m.user.role,
      },
    })),
  });

  const myTeams = teams
    .filter(t => t.members.some(m => m.userId === userId))
    .map(t => transformTeam(t, t.members.find(m => m.userId === userId)?.role));

  const otherTeams = teams
    .filter(t => !t.members.some(m => m.userId === userId))
    .map(t => transformTeam(t));

  return (
    <TeamsClient
      initialMyTeams={myTeams}
      initialOtherTeams={otherTeams}
      currentUserId={userId}
      currentUserRole={userRole}
    />
  );
}