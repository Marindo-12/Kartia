"use client";

import { useState } from "react";
import { RuleEventType } from "@prisma/client";

const statusOptions: { value: AttendanceInput["status"]; label: string; color: string }[] = [
  { value: "PRESENT", label: "Present", color: "bg-green-600" },
  { value: "LATE_5_10", label: "Late 5-10 min", color: "bg-yellow-500" },
  { value: "LATE_11_20", label: "Late 11-20 min", color: "bg-orange-500" },
  { value: "LATE_21_30", label: "Late 21-30 min", color: "bg-orange-600" },
  { value: "ABSENT", label: "Absent", color: "bg-red-600" },
  { value: "JUSTIFIED", label: "Justified", color: "bg-blue-600" },
];

interface AttendanceInput {
  userId: string;
  sessionId: string;
  courseId?: string;
  courseName?: string;
  status: "PRESENT" | "LATE_5_10" | "LATE_11_20" | "LATE_21_30" | "ABSENT" | "JUSTIFIED";
  scannedAt?: Date;
  validatedById?: string;
  metadata?: Record<string, unknown>;
}

export default function TeacherAttendancePage() {
  const [cardUid, setCardUid] = useState("");
  const [status, setStatus] = useState<AttendanceInput["status"]>("PRESENT");
  const [courseId, setCourseId] = useState("");
  const [courseName, setCourseName] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [lastScan, setLastScan] = useState<{ studentName: string; status: string; points: number } | null>(null);

  const generateSessionId = () => {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0].replace(/-/g, "");
    return `SESSION_${dateStr}_${courseId || "GENERAL"}`;
  };

  const handleScan = async () => {
    if (!cardUid.trim()) {
      setMessage({ type: "error", text: "Please enter a card UID" });
      return;
    }

    const finalSessionId = sessionId.trim() || generateSessionId();

    setProcessing(true);
    setMessage(null);

    try {
      const res = await fetch("/api/attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cardUid: cardUid.trim(),
          sessionId: finalSessionId,
          courseId: courseId.trim() || undefined,
          courseName: courseName.trim() || undefined,
          status,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Scan failed");
      }

      setMessage({ type: "success", text: `Scanned ${data.studentName}: ${data.attendance.status} (${data.attendance.points >= 0 ? "+" : ""}${data.attendance.points} pts)` });
      setLastScan({
        studentName: data.studentName,
        status: data.attendance.status,
        points: data.attendance.points,
      });
      setCardUid("");
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Scan failed" });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Attendance Scanner</h1>
          <a href="/teacher" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
            ← Back to Dashboard
          </a>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Scan Form */}
          <div className="lg:col-span-2 bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-6">Scan Student Card</h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Card UID</label>
                <input
                  type="text"
                  value={cardUid}
                  onChange={(e) => setCardUid(e.target.value)}
                  placeholder="Scan NFC card (e.g., 04A2B3C4D5E6F7)"
                  className="w-full px-4 py-3 text-lg font-mono border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Course ID</label>
                  <input
                    type="text"
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    placeholder="e.g., MATH101"
                    className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Course Name</label>
                  <input
                    type="text"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    placeholder="e.g., Mathematics 101"
                    className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Session ID</label>
                <input
                  type="text"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  placeholder={generateSessionId()}
                  className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white font-mono text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {statusOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatus(opt.value)}
                      className={`p-3 rounded-xl border-2 text-center transition-all ${
                        status === opt.value
                          ? `border-${opt.color.replace("bg-", "")} bg-${opt.color.replace("bg-", "")}/10`
                          : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600"
                      }`}
                    >
                      <span className="font-medium text-zinc-900 dark:text-white">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleScan}
                disabled={processing || !cardUid.trim()}
                className="w-full py-4 px-6 bg-blue-600 text-white text-lg font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {processing ? "Scanning..." : "Scan Attendance"}
              </button>
            </div>

            {message && (
              <div
                className={`mt-6 p-4 rounded-xl ${
                  message.type === "success"
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                    : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                }`}
              >
                {message.text}
              </div>
            )}

            {lastScan && (
              <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">Last Scan</h3>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-blue-700 dark:text-blue-300">Student</p>
                    <p className="font-medium text-blue-900 dark:text-blue-100">{lastScan.studentName}</p>
                  </div>
                  <div>
                    <p className="text-blue-700 dark:text-blue-300">Status</p>
                    <p className="font-medium text-blue-900 dark:text-blue-100">{lastScan.status}</p>
                  </div>
                  <div>
                    <p className="text-blue-700 dark:text-blue-300">Points</p>
                    <p className={`font-medium ${lastScan.points >= 0 ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}>
                      {lastScan.points >= 0 ? "+" : ""}{lastScan.points}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick Reference */}
          <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-white mb-4">Status Guide</h3>
            <div className="space-y-3">
              {statusOptions.map((opt) => (
                <div key={opt.value} className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                  <span className={`w-3 h-3 rounded-full ${opt.color}`} />
                  <span className="text-sm text-zinc-700 dark:text-zinc-300">{opt.label}</span>
                </div>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-zinc-200 dark:border-zinc-700">
              <h3 className="font-semibold text-zinc-900 dark:text-white mb-3">Point Rules</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Points are automatically awarded based on configured rules.
                Teachers can manage rules in the <a href="/teacher/rules" className="text-blue-600 hover:underline">Rules panel</a>.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}