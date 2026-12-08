import { auth } from "@/lib/auth";
import { getOptInLeaderboard } from "@/lib/leaderboard";
import { redirect } from "next/navigation";
import { LeaderboardClient } from "./LeaderboardClient";

export default async function LeaderboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (!["STUDENT", "TEACHER", "ADMIN"].includes(actor.role ?? "")) redirect("/dashboard");
  const data = await getOptInLeaderboard(actor.id);
  return <LeaderboardClient rows={data.leaderboard} optIn={data.optIn} canOptIn={actor.role === "STUDENT"} />;
}
