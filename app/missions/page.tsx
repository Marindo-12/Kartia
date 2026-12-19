import { auth } from "@/lib/auth";
import { getStudentMissions } from "@/lib/missions";
import { redirect } from "next/navigation";
import { MissionsClient } from "./MissionsClient";

export default async function MissionsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { id: string; role?: string };
  if (actor.role !== "STUDENT") redirect("/dashboard");
  const missions = await getStudentMissions(actor.id);
  return <MissionsClient initialMissions={missions} name={session.user.name ?? "Étudiant"} email={session.user.email ?? ""} />;
}
