"use client";

import { useState } from "react";
import Link from "next/link";
import { RuleHierarchy, RuleEventType } from "@prisma/client";

const eventTypes: { value: RuleEventType; label: string }[] = [
  { value: "PRESENCE_ON_TIME", label: "Present on Time" },
  { value: "LATE_5_10", label: "Late 5-10 min" },
  { value: "LATE_11_20", label: "Late 11-20 min" },
  { value: "LATE_21_30", label: "Late 21-30 min" },
  { value: "ABSENCE", label: "Absence" },
  { value: "ABSENCE_JUSTIFIED", label: "Justified Absence" },
  { value: "GRADE_EXCELLENT", label: "Excellent Grade" },
  { value: "GRADE_GOOD", label: "Good Grade" },
  { value: "GRADE_IMPROVEMENT", label: "Grade Improvement" },
  { value: "PROJECT_COMPLETED", label: "Project Completed" },
  { value: "HACKATHON_PARTICIPATION", label: "Hackathon Participation" },
  { value: "HACKATHON_WINNER", label: "Hackathon Winner" },
  { value: "CLUB_ACTIVITY", label: "Club Activity" },
  { value: "VOLUNTEERING", label: "Volunteering" },
  { value: "TUTORING", label: "Tutoring" },
  { value: "ECO_GESTURE", label: "Eco Gesture" },
  { value: "POSITIVE_BEHAVIOR", label: "Positive Behavior" },
  { value: "SERIES_BONUS", label: "Series Bonus" },
];

const hierarchies: { value: RuleHierarchy; label: string; description: string }[] = [
  { value: "TEACHER_COURSE", label: "Teacher/Course", description: "Specific to your course" },
  { value: "DEPARTMENT", label: "Department", description: "Department-wide (admin only)" },
  { value: "ESTABLISHMENT", label: "Establishment", description: "School-wide (admin only)" },
  { value: "PLATFORM", label: "Platform", description: "Global default (admin only)" },
];

interface Rule {
  id: string;
  name: string;
  description: string | null;
  eventType: RuleEventType;
  hierarchy: RuleHierarchy;
  points: number;
  conditions: unknown;
  isActive: boolean;
  teacherId: string | null;
  courseId: string | null;
  budgets: Array<{ dailyCap: number; weeklyCap: number; monthlyCap: number; usedToday: number; usedWeek: number; usedMonth: number }>;
}

export default function TeacherRulesPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState<Rule | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    eventType: "PRESENCE_ON_TIME" as RuleEventType,
    hierarchy: "TEACHER_COURSE" as RuleHierarchy,
    points: 10,
    conditions: "",
    isActive: true,
    validUntil: "",
    dailyCap: 500,
    weeklyCap: 2000,
    monthlyCap: 5000,
  });
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchRules = async () => {
    try {
      const res = await fetch("/api/teacher/rules");
      const data = await res.json();
      if (res.ok) {
        setRules(data.rules);
      }
    } catch (error) {
      console.error("Fetch rules error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const conditions = formData.conditions ? JSON.parse(formData.conditions) : undefined;
      const url = editingRule ? `/api/teacher/rules/${editingRule.id}` : "/api/teacher/rules";
      const method = editingRule ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          conditions,
          validUntil: formData.validUntil || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to save rule");
      }

      setMessage({ type: "success", text: editingRule ? "Rule updated" : "Rule created" });
      setShowModal(false);
      fetchRules();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (rule: Rule) => {
    setEditingRule(rule);
    setFormData({
      name: rule.name,
      description: rule.description || "",
      eventType: rule.eventType,
      hierarchy: rule.hierarchy,
      points: rule.points,
      conditions: rule.conditions ? JSON.stringify(rule.conditions, null, 2) : "",
      isActive: rule.isActive,
      validUntil: "",
      dailyCap: rule.budgets[0]?.dailyCap ?? 500,
      weeklyCap: rule.budgets[0]?.weeklyCap ?? 2000,
      monthlyCap: rule.budgets[0]?.monthlyCap ?? 5000,
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this rule?")) return;

    try {
      const res = await fetch(`/api/teacher/rules/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      fetchRules();
    } catch {
      alert("Failed to delete rule");
    }
  };

  const openNewRuleModal = () => {
    setEditingRule(null);
    setFormData({
      name: "",
      description: "",
      eventType: "PRESENCE_ON_TIME",
      hierarchy: "TEACHER_COURSE",
      points: 10,
      conditions: "",
      isActive: true,
      validUntil: "",
      dailyCap: 500,
      weeklyCap: 2000,
      monthlyCap: 5000,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      eventType: "PRESENCE_ON_TIME",
      hierarchy: "TEACHER_COURSE",
      points: 10,
      conditions: "",
      isActive: true,
      validUntil: "",
      dailyCap: 500,
      weeklyCap: 2000,
      monthlyCap: 5000,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900 flex items-center justify-center">
        <div className="text-zinc-500 dark:text-zinc-400">Loading rules...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-zinc-900 dark:text-white">Rule Management</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={openNewRuleModal}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add Rule
            </button>
            <Link href="/teacher" className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
              ← Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {message && (
          <div
            className={`mb-6 p-4 rounded-xl ${
              message.type === "success"
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
            }`}
          >
            {message.text}
          </div>
        )}

        <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
          {rules.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-zinc-500 dark:text-zinc-400 mb-4">No rules configured yet</p>
              <button
                onClick={openNewRuleModal}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Your First Rule
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Event</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Hierarchy</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Points</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Budget (Daily/Week/Month)</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
                  {rules.map((rule) => (
                    <tr key={rule.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-zinc-900 dark:text-white">{rule.name}</p>
                        {rule.description && (
                          <p className="text-sm text-zinc-500 dark:text-zinc-400">{rule.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{rule.eventType}</td>
                      <td className="px-4 py-3">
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
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-medium ${rule.points >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                          {rule.points >= 0 ? "+" : ""}{rule.points}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-1 rounded-full text-xs ${
                          rule.isActive
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                        }`}>
                          {rule.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                        {rule.budgets[0] ? (
                          <>
                            {rule.budgets[0].usedToday}/{rule.budgets[0].dailyCap} •
                            {rule.budgets[0].usedWeek}/{rule.budgets[0].weeklyCap} •
                            {rule.budgets[0].usedMonth}/{rule.budgets[0].monthlyCap}
                          </>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(rule)}
                            className="px-2 py-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 rounded"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(rule.id)}
                            className="px-2 py-1 text-xs bg-red-100 text-red-700 hover:bg-red-200 rounded"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">
              {editingRule ? "Edit Rule" : "Create New Rule"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Event Type *</label>
                  <select
                    value={formData.eventType}
                    onChange={(e) => setFormData({ ...formData, eventType: e.target.value as RuleEventType })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                  >
                    {eventTypes.map((et) => (
                      <option key={et.value} value={et.value}>{et.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Hierarchy *</label>
                  <select
                    value={formData.hierarchy}
                    onChange={(e) => setFormData({ ...formData, hierarchy: e.target.value as RuleHierarchy })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                  >
                    {hierarchies.map((h) => (
                      <option key={h.value} value={h.value}>{h.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Points *</label>
                <input
                  type="number"
                  required
                  value={formData.points}
                  onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Conditions (JSON)</label>
                <textarea
                  value={formData.conditions}
                  onChange={(e) => setFormData({ ...formData, conditions: e.target.value })}
                  rows={3}
                  placeholder='{"minGrade": 16, "consecutiveDays": 5}'
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white font-mono text-sm"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded border-zinc-300"
                />
                <label htmlFor="isActive" className="text-sm text-zinc-700 dark:text-zinc-300">
                  Active
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Valid Until (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.validUntil}
                  onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                />
              </div>

              {formData.hierarchy === "TEACHER_COURSE" && (
                <div className="border-t border-zinc-200 dark:border-zinc-700 pt-4">
                  <h4 className="font-medium text-zinc-900 dark:text-white mb-3">Budget Limits</h4>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Daily Cap</label>
                      <input
                        type="number"
                        value={formData.dailyCap}
                        onChange={(e) => setFormData({ ...formData, dailyCap: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Weekly Cap</label>
                      <input
                        type="number"
                        value={formData.weeklyCap}
                        onChange={(e) => setFormData({ ...formData, weeklyCap: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Monthly Cap</label>
                      <input
                        type="number"
                        value={formData.monthlyCap}
                        onChange={(e) => setFormData({ ...formData, monthlyCap: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-2 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : (editingRule ? "Update" : "Create")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
