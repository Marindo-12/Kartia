"use client";

import { useState } from "react";

interface Card {
  id: string;
  uid: string;
  userId: string;
  user?: { name: string; email: string };
  design: string;
  blocked: boolean;
}

interface CardManagementProps {
  cards: Card[];
  users: any[];
}

export function CardManagement({ cards, users }: CardManagementProps) {
  const [showModal, setShowModal] = useState(false);
  const [editingCard, setEditingCard] = useState<Card | null>(null);
  const [newCard, setNewCard] = useState<Card>({ id: "", uid: "", userId: "", design: "b", blocked: false });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingCard ? `/api/admin/cards/${editingCard.id}` : "/api/admin/cards";
      const method = editingCard ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCard ? { design: newCard.design } : newCard),
      });
      if (!res.ok) throw new Error("Failed to save card");
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error saving card");
    }
  };

  const handleEdit = (card: Card) => {
    setEditingCard(card);
    setNewCard({ id: card.id, uid: card.uid, userId: card.userId, design: card.design, blocked: card.blocked });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this card?")) return;
    try {
      const res = await fetch(`/api/admin/cards/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete card");
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error deleting card");
    }
  };

  const handleReplace = async (card: Card) => {
    if (!card.blocked) {
      alert("Block the lost card before issuing a replacement.");
      return;
    }
    const uid = window.prompt(`Enter the UID for ${card.user?.name ?? "this student's"} replacement card:`)?.trim();
    if (!uid || !confirm(`Issue a new card to ${card.user?.name ?? "this student"} and keep the old card blocked?`)) return;
    try {
      const response = await fetch(`/api/admin/cards/${card.id}/replace`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uid }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not replace card");
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Could not replace card");
    }
  };

  const handleBlock = async (id: string, blocked: boolean) => {
    try {
      const res = await fetch(`/api/cards/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blocked }),
      });
      if (!res.ok) throw new Error("Failed to update card");
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error updating card");
    }
  };

  const openNewCardModal = () => {
    setEditingCard(null);
    setNewCard({ id: "", uid: "", userId: "", design: "b", blocked: false });
    setShowModal(true);
  };

  const students = users.filter(u => u.role === "STUDENT");

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700 flex justify-between items-center">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">NFC Cards</h2>
        <button
          onClick={openNewCardModal}
          className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
        >
          Add Card
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">UID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Student</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Design</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {cards.map((card) => (
              <tr key={card.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                <td className="px-4 py-3 text-sm font-mono text-zinc-600 dark:text-zinc-400">{card.uid}</td>
                <td className="px-4 py-3 text-sm text-zinc-900 dark:text-white">{card.user?.name || "—"}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{card.design}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`inline-flex px-2 py-1 rounded-full text-xs ${card.blocked ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}>
                    {card.blocked ? "Blocked" : "Active"}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleBlock(card.id, !card.blocked)}
                      className={`px-2 py-1 text-xs rounded ${card.blocked ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-red-100 text-red-700 hover:bg-red-200"}`}
                    >
                      {card.blocked ? "Unblock" : "Block"}
                    </button>
                    <button
                      onClick={() => handleEdit(card)}
                      className="px-2 py-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 rounded"
                    >
                      Edit
                    </button>
                    {card.blocked && <button
                      onClick={() => handleReplace(card)}
                      className="px-2 py-1 text-xs bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded"
                    >
                      Replace
                    </button>}
                    <button
                      onClick={() => handleDelete(card.id)}
                      disabled={!card.blocked}
                      title={card.blocked ? "Delete this blocked card record" : "Block the card before deleting its record"}
                      className="px-2 py-1 text-xs bg-red-100 text-red-700 hover:bg-red-200 rounded disabled:cursor-not-allowed disabled:opacity-40"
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

      {cards.length === 0 && (
        <div className="p-8 text-center text-zinc-500 dark:text-zinc-400">
          No cards registered
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4">
              {editingCard ? "Edit Card" : "Add New Card"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {!editingCard && (
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">UID</label>
                  <input
                    type="text"
                    required
                    value={newCard.uid}
                    onChange={(e) => setNewCard({ ...newCard, uid: e.target.value })}
                    className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                    placeholder="NFC card UID"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Student</label>
                <select
                  required
                  value={newCard.userId}
                  onChange={(e) => setNewCard({ ...newCard, userId: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                >
                  <option value="">Select student</option>
                  {students.map(student => (
                    <option key={student.id} value={student.id}>{student.name} ({student.email})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Design</label>
                <select
                  value={newCard.design}
                  onChange={(e) => setNewCard({ ...newCard, design: e.target.value })}
                  className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
                >
                  <option value="a">Design A</option>
                  <option value="b">Design B</option>
                  <option value="c">Design C</option>
                </select>
              </div>
              <div className="flex gap-2 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingCard ? "Save" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
