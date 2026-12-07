import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { RuleEventType, RuleHierarchy } from "@prisma/client";

export default async function TeacherDashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const userRole = (session.user as any).role;
  if (userRole !== "TEACHER" && userRole !== "ADMIN") {
    redirect("/dashboard");
  }

  const teacherId = (session.user as any).id;

  // Fetch teacher's courses (from rules they created)
  const teacherRules = await prisma.rule.findMany({
    where: {
      OR: [
        { teacherId },
        { hierarchy: { in: ["PLATFORM", "ESTABLISHMENT", "DEPARTMENT"] } },
      ],
      isActive: true,
    },
    include: {
      budgets: { where: { teacherId } },
      attendances: { take: 5, orderBy: { createdAt: "desc" } },
    },
    orderBy: [
      { hierarchy: "desc" },
      { eventType: "asc" },
    ],
  });

  // Get unique courses from rules
  const courses = [...new Set(teacherRules.map((r) => r.courseId).filter(Boolean))] as string[];

  // Fetch recent attendances for teacher's courses
  const recentAttendances = await prisma.attendance.findMany({
    where: {
      validatedById: teacherId,
    },
    include: {
      user: true,
      rule: true,
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  // Fetch pending contestations for teacher's validations
  const pendingContestations = await prisma.contestation.findMany({
    where: {
      status: "PENDING",
      transaction: {
        validatorId: teacherId,
      },
    },
    include: {
      user: true,
      transaction: true,
      reviewedBy: true,
    },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  // Stats
  const totalStudents = await prisma.user.count({
    where: {
      role: "STUDENT",
    },
  });

  const todayAttendances = await prisma.attendance.count({
    where: {
      validatedById: teacherId,
      createdAt: {
        gte: new Date(new Date().setHours(0, 0, 0, 0)),
      },
    },
  });

  const totalPointsAwarded = await prisma.transaction.aggregate({
    where: {
      validatorId: teacherId,
      amount: { gt: 0 },
    },
    _sum: { amount: true },
  });

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Teacher Dashboard</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-600 dark:text-zinc-400">
              {(session.user as any).name} (Teacher)
            </span>
            <a
              href="/dashboard"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Student View
            </a>
            <a
              href="/api/auth/signout"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              Sign out
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-4 mb-8">
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Total Students</p>
            <p className="text-3xl font-bold text-zinc-900 dark:text-white mt-1">{totalStudents}</p>
          </div>
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Today's Scans</p>
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-1">{todayAttendances}</p>
          </div>
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Points Awarded</p>
            <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-1">
              {totalPointsAwarded._sum.amount?.toLocaleString() || 0}
            </p>
          </div>
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Active Rules</p>
            <p className="text-3xl font-bold text-purple-600 dark:text-purple-400 mt-1">
              {teacherRules.filter((r) => r.isActive).length}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Quick Actions */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Quick Actions</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <a
                href="/teacher/attendance"
                className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition-colors"
              >
                <h3 className="font-medium text-zinc-900 dark:text-white">Scan Attendance</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">NFC card scanning</p>
              </a>
              <a
                href="/teacher/grades"
                className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition-colors"
              >
                <h3 className="font-medium text-zinc-900 dark:text-white">Enter Grades</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Academic results</p>
              </a>
              <a
                href="/teacher/rules"
                className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition-colors"
              >
                <h3 className="font-medium text-zinc-900 dark:text-white">Manage Rules</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">Point allocation rules</p>
              </a>
              <a
                href="/teacher/contestations"
                className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-700/50 transition-colors"
              >
                <h3 className="font-medium text-zinc-900 dark:text-white">Contestations</h3>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                  {pendingContestations.length} pending
                </p>
              </a>
            </div>
          </div>

          {/* Active Rules */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Your Rules</h2>
            {teacherRules.length === 0 ? (
              <p className="text-zinc-500 dark:text-zinc-400 text-center py-4">No rules configured</p>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {teacherRules.map((rule) => (
                  <div
                    key={rule.id}
                    className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-lg flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          rule.hierarchy === "TEACHER_COURSE"
                            ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                            : rule.hierarchy === "DEPARTMENT"
                            ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                            : rule.hierarchy === "ESTABLISHMENT"
                            ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                            : "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400"
                        }`}
                      >
                        {rule.hierarchy}
                      </span>
                      <span className="font-medium text-zinc-900 dark:text-white">{rule.name}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-zinc-500 dark:text-zinc-400">
                        {rule.eventType}
                      </span>
                      <span
                        className={`px-2 py-1 rounded ${
                          rule.points >= 0
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        }`}
                      >
                        {rule.points >= 0 ? "+" : ""}{rule.points} pts
                      </span>
                      {rule.budgets[0] && (
                        <span className="text-zinc-500 dark:text-zinc-400">
                          Budget: {rule.budgets[0].usedToday}/{rule.budgets[0].dailyCap} today
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Attendances */}
        <div className="mt-8 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Recent Attendance Scans</h2>
            <a
              href="/teacher/attendance/history"
              className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              View all
            </a>
          </div>
          {recentAttendances.length === 0 ? (
            <p className="text-zinc-500 dark:text-zinc-400 text-center py-4">No recent attendances</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-zinc-200 dark:border-zinc-700">
                    <th className="px-4 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Student</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Course</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Status</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Points</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Rule</th>
                    <th className="px-4 py-2 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                  {recentAttendances.map((att) => (
                    <tr key={att.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                      <td className="px-4 py-3 text-sm text-zinc-900 dark:text-white">{att.user.name}</td>
                      <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{att.courseName || "—"}</td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`px-2 py-1 rounded-full text-xs ${
                            att.status === "PRESENT"
                              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                              : att.status.startsWith("LATE")
                              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                              : att.status === "JUSTIFIED"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          }`}
                        >
                          {att.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm font-medium">
                        {att.points >= 0 ? "+" : ""}{att.points}
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{att.rule?.name || "Manual"}</td>
                      <td className="px-4 py-3 text-sm text-zinc-500 dark:text-zinc-400">
                        {new Date(att.createdAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pending Contestations */}
        {pendingContestations.length > 0 && (
          <div className="mt-8 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">Pending Contestations</h2>
            <div className="space-y-3">
              {pendingContestations.map((c) => (
                <div key={c.id} className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-zinc-900 dark:text-white">{c.user.name}</p>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        {c.transaction.type}: {c.transaction.amount} pts - {c.transaction.note}
                      </p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">{c.reason}</p>
                    </div>
                    <a
                      href={`/teacher/contestations/${c.id}`}
                      className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                    >
                      Review
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}