"use client";

import { useState } from "react";

interface Student {
  id: string;
  name: string;
  email: string;
}

export default function TeacherGradesPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [courseName, setCourseName] = useState("");
  const [grade, setGrade] = useState("");
  const [maxGrade, setMaxGrade] = useState("20");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastSubmission, setLastSubmission] = useState<{ studentName: string; courseName: string; grade: string; points: number } | null>(null);

  const fetchStudents = async () => {
    try {
      const res = await fetch("/api/teacher/students");
      const data = await res.json();
      if (res.ok) {
        setStudents(data.students);
      }
    } catch (error) {
      console.error("Fetch students error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !courseId || !courseName || !grade) {
      setMessage({ type: "error", text: "Please fill all required fields" });
      return;
    }

    const gradeNum = parseInt(grade);
    const maxGradeNum = parseInt(maxGrade);

    if (isNaN(gradeNum) || isNaN(maxGradeNum) || gradeNum < 0 || gradeNum > maxGradeNum) {
      setMessage({ type: "error", text: "Invalid grade values" });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      const res = await fetch("/api/teacher/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedStudentId,
          courseId,
          courseName,
          grade: gradeNum,
          maxGrade: maxGradeNum,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit grade");
      }

      if (data.duplicate) {
        setMessage({ type: "error", text: "A grade has already been rewarded for this student and course. Contact an administrator if it needs correction." });
        setGrade("");
        return;
      }

      const student = students.find((s) => s.id === selectedStudentId);
      const totalPoints = data.transactions?.reduce((sum: number, t: { amount: number }) => sum + t.amount, 0) || 0;

      setMessage({ type: "success", text: `Grade submitted for ${student?.name}: ${grade}/${maxGrade} (+${totalPoints} pts)` });
      setLastSubmission({
        studentName: student?.name || "Unknown",
        courseName,
        grade: `${grade}/${maxGrade}`,
        points: totalPoints,
      });
      setGrade("");
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setSubmitting(false);
    }
  };

  // Fetch students on mount
  if (typeof window !== "undefined") {
    fetchStudents();
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
        <div className="text-zinc-500 dark:text-zinc-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Enter Grades</h1>
          <a href="/teacher" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
            ← Back to Dashboard
          </a>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-6">Submit Academic Result</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Student *</label>
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                required
                className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
              >
                <option value="">Select student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} ({student.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Course ID *</label>
                <input
                  type="text"
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value)}
                  required
                  placeholder="e.g., MATH101"
                  className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Course Name *</label>
                <input
                  type="text"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                  required
                  placeholder="e.g., Mathematics 101"
                  className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Grade *</label>
                <input
                  type="number"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  required
                  min="0"
                  max={parseInt(maxGrade)}
                  className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Max Grade *</label>
                <input
                  type="number"
                  value={maxGrade}
                  onChange={(e) => setMaxGrade(e.target.value)}
                  required
                  min="1"
                  className="w-full px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? "Submitting..." : "Submit Grade"}
            </button>
          </form>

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

          {lastSubmission && (
            <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
              <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">Last Submission</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-blue-700 dark:text-blue-300">Student</p>
                  <p className="font-medium text-blue-900 dark:text-blue-100">{lastSubmission.studentName}</p>
                </div>
                <div>
                  <p className="text-blue-700 dark:text-blue-300">Course</p>
                  <p className="font-medium text-blue-900 dark:text-blue-100">{lastSubmission.courseName}</p>
                </div>
                <div>
                  <p className="text-blue-700 dark:text-blue-300">Grade</p>
                  <p className="font-medium text-blue-900 dark:text-blue-100">{lastSubmission.grade}</p>
                </div>
                <div className="sm:col-span-3">
                  <p className="text-blue-700 dark:text-blue-300">Points Awarded</p>
                  <p className={`font-medium ${lastSubmission.points >= 0 ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400"}`}>
                    {lastSubmission.points >= 0 ? "+" : ""}{lastSubmission.points} pts
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-700">
            <h3 className="font-semibold text-zinc-900 dark:text-white mb-3">Grade Thresholds</h3>
            <div className="grid gap-2 sm:grid-cols-3 text-sm">
              <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <p className="font-medium text-green-700 dark:text-green-400">Excellent</p>
                <p className="text-zinc-600 dark:text-zinc-400">100% (20/20)</p>
                <p className="text-green-600 dark:text-green-400 font-medium">GRADE_EXCELLENT rule</p>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="font-medium text-blue-700 dark:text-blue-400">Good</p>
                <p className="text-zinc-600 dark:text-zinc-400">≥85% (17/20)</p>
                <p className="text-blue-600 dark:text-blue-400 font-medium">GRADE_GOOD rule</p>
              </div>
              <div className="p-3 bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-800 rounded-lg">
                <p className="font-medium text-gray-700 dark:text-gray-400">Below Threshold</p>
                <p className="text-zinc-600 dark:text-zinc-400">&lt;85%</p>
                <p className="text-gray-600 dark:text-gray-400 font-medium">No auto points</p>
              </div>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3">
              Points are automatically awarded based on configured GRADE_EXCELLENT and GRADE_GOOD rules.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
