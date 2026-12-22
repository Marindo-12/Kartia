import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { TransactionTable } from "@/components/TransactionTable";
import { BalanceCard } from "@/components/BalanceCard";
import { SimulateScanButton } from "@/components/SimulateScanButton";
import { StreakCard } from "@/components/StreakCard";
import { getUserBalance } from "@/lib/meritScore";
import { CompanyProfileConsent } from "@/components/CompanyProfileConsent";
import { CardBlockButton } from "@/components/CardBlockButton";
import { CardReplacementRequestButton } from "@/components/CardReplacementRequestButton";
import { ReplacementRequestHistory } from "@/components/ReplacementRequestHistory";
import StudentDashboard from "@/components/student/StudentDashboard";

interface SessionUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
}

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as SessionUser).id;
  if ((session.user as SessionUser).role === "STUDENT") {
    return <StudentDashboard userId={userId} />;
  }

  const [user, balanceData, pendingRequests, allRequests, streak] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      include: {
        cards: true,
        txs: {
          orderBy: { createdAt: "desc" },
          take: 50,
          include: { contestation: true },
        },
      },
    }),
    getUserBalance(userId),
    prisma.cardReplacementRequest.findMany({
      where: { requestedById: userId, status: "PENDING" },
      select: { cardId: true },
    }),
    prisma.cardReplacementRequest.findMany({
      where: { requestedById: userId },
      include: {
        card: { select: { id: true, uid: true } },
        replacementCard: { select: { id: true, uid: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.streak.findUnique({ where: { userId } }).then(s => s ? {
      currentStreak: s.currentStreak,
      longestStreak: s.longestStreak,
      lastActivityDate: s.lastActivityDate?.toISOString() ?? null,
      streakType: s.streakType,
    } : null),
  ]);

  if (!user) {
    redirect("/login");
  }
  const demoStudents = process.env.NODE_ENV === "development" && ["TEACHER", "ADMIN"].includes(user.role)
    ? await prisma.user.findMany({ where: { role: "STUDENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } })
    : [];
  const adultCutoff = new Date();
  adultCutoff.setFullYear(adultCutoff.getFullYear() - 18);
  const needsParentApproval = !user.birthDate || user.birthDate > adultCutoff;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Kartati</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {user.name} ({user.role})
            </span>
            <Link
              href="/api/auth/signout"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Sign out
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-white mb-2">
            Welcome, {user.name}
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400">
            Your points balance, merit score, and transaction history
          </p>
          {user.role === "STUDENT" && <div className="mt-5"><CompanyProfileConsent initialConsent={user.companyProfileConsent} parentApproved={user.parentCompanyProfileConsent} needsParentApproval={needsParentApproval} parentLinked={Boolean(user.parentId)} /></div>}
          {(["STUDENT", "COMPANY", "ADMIN"].includes(user.role)) && (
            <Link href="/events" className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              {user.role === "STUDENT" ? "Explore challenges" : "Manage company events"}
            </Link>
          )}
          {(["STUDENT", "COMPANY", "ADMIN"].includes(user.role)) && (
            <Link href="/jobs" className="ml-2 mt-4 inline-flex rounded-lg border border-indigo-600 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950">
              {user.role === "STUDENT" ? "Explore jobs" : "Manage job listings"}
            </Link>
          )}
          {user.role === "STUDENT" && (
            <Link href="/applications" className="ml-2 mt-4 inline-flex rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800">
              My applications
            </Link>
          )}
          {user.role === "STUDENT" && (
            <Link href="/leaderboard" className="ml-2 mt-4 inline-flex rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800">
              Leaderboard
            </Link>
          )}
          {user.role === "STUDENT" && (
            <Link href="/missions" className="ml-2 mt-4 inline-flex rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800">
              Missions
            </Link>
          )}
          {user.role === "COMPANY" && (
            <Link href="/company/talent" className="ml-2 mt-4 inline-flex rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800">
              View opted-in talent
            </Link>
          )}
          {user.role === "PARENT" && (
            <Link href="/parent" className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
              Manage child controls
            </Link>
          )}
          {["TEACHER", "VENDOR", "ADMIN"].includes(user.role) && (
            <Link href="/access" className="ml-2 mt-4 inline-flex rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-600 dark:text-zinc-200 dark:hover:bg-zinc-800">
              Campus access
            </Link>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="md:col-span-2">
            <BalanceCard
              balance={balanceData.points}
              meritScore={balanceData.meritScore}
              level={balanceData.level}
              levelProgress={balanceData.levelProgress}
            />
            <TransactionTable transactions={user.txs} canContest={user.role === "STUDENT"} />
          </div>
          <div>
            {demoStudents.length > 0 && <SimulateScanButton students={demoStudents} />}
            {streak && <StreakCard streak={streak} />}
            {user.cards.length > 0 && (
              <div className="mt-6 p-4 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
                <h3 className="font-semibold text-zinc-900 dark:text-white mb-3">Your Cards</h3>
                <ul className="space-y-2">
                  {user.cards.map((card) => {
                    const hasPendingRequest = pendingRequests.some((r) => r.cardId === card.id);
                    return (
                      <li key={card.id} className="flex items-center justify-between text-sm">
                        <span className="font-mono text-zinc-600 dark:text-zinc-400">{card.uid}</span>
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            card.blocked
                              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                              : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                          }`}
                        >
                          {card.blocked ? "Blocked" : "Active"}
                        </span>
                        {user.role === "STUDENT" && (
                          <div className="flex items-center gap-2">
                            <CardBlockButton cardId={card.id} blocked={card.blocked} />
                            <CardReplacementRequestButton cardId={card.id} blocked={card.blocked} hasPendingRequest={hasPendingRequest} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {user.role === "STUDENT" && allRequests.length > 0 && (
              <ReplacementRequestHistory
                requests={allRequests.map((r) => ({
                  ...r,
                  status: r.status as "PENDING" | "APPROVED" | "REJECTED",
                  createdAt: r.createdAt.toISOString(),
                  reviewedAt: r.reviewedAt?.toISOString() ?? null,
                }))}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
