import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AccessControlClient } from "./AccessControlClient";

export default async function AccessPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const actor = session.user as { role?: string };
  if (!["TEACHER", "VENDOR", "ADMIN"].includes(actor.role ?? "")) redirect("/dashboard");
  const [accessPoints, recentLogs] = await Promise.all([
    prisma.accessPoint.findMany({ where: actor.role === "ADMIN" ? {} : { isActive: true }, include: { _count: { select: { accessLogs: true } } }, orderBy: { name: "asc" } }),
    actor.role === "ADMIN" ? prisma.accessLog.findMany({
      include: { user: { select: { name: true } }, accessPoint: { select: { name: true } } },
      orderBy: { createdAt: "desc" }, take: 50,
    }) : Promise.resolve([]),
  ]);
  return <AccessControlClient accessPoints={accessPoints} recentLogs={recentLogs} role={actor.role ?? "TEACHER"} />;
}
