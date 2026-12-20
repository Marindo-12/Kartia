"use client";

import { useState } from "react";

interface CertificateUploadProps {
  users: { id: string; name: string; email: string }[];
  isAdmin: boolean;
  currentUserId: string;
}

export function CertificateUpload({ users, isAdmin, currentUserId }: CertificateUploadProps) {
  const [title, setTitle] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [platform, setPlatform] = useState("Coursera");
  const [certificateId, setCertificateId] = useState("");
  const [obtainedAt, setObtainedAt] = useState("");
  const [points, setPoints] = useState(10);
  const [selectedUserId, setSelectedUserId] = useState(currentUserId);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !fileUrl.trim()) {
      setMessage({ type: "error", text: "Title and file URL required" });
      return;
    }

    setUploading(true);
    setMessage(null);

    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          fileUrl: fileUrl.trim(),
          platform,
          certificateId: certificateId.trim(),
          obtainedAt,
          ...(isAdmin ? { points } : {}),
          userId: isAdmin ? selectedUserId : currentUserId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to upload");
      }

      setMessage({ type: "success", text: "Certificate uploaded!" });
      setTitle("");
      setFileUrl("");
      setCertificateId("");
      setObtainedAt("");
      setPoints(10);
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Error" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-6">
      <h3 className="font-semibold text-zinc-900 dark:text-white mb-4">
        {isAdmin ? "Ajouter un certificat" : "Ajouter un certificat externe"}
      </h3>

      {message && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-rose-50 text-rose-800"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isAdmin && (
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Étudiant</label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} ({user.email})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="certificate-title" className="mb-1 block text-sm font-medium text-slate-700">Titre du certificat</label>
          <input
            id="certificate-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. : Introduction à la cybersécurité"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
        </div>

        <div>
          <label htmlFor="certificate-platform" className="mb-1 block text-sm font-medium text-slate-700">Plateforme</label>
          <select id="certificate-platform" value={platform} onChange={(event) => setPlatform(event.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
            {["Coursera", "Udemy", "edX", "LinkedIn Learning", "Google", "Autre"].map((value) => <option key={value}>{value}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="certificate-url" className="mb-1 block text-sm font-medium text-slate-700">Lien de vérification</label>
          <input
            id="certificate-url"
            type="url"
            required
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            placeholder="https://www.coursera.org/verify/..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="certificate-id" className="mb-1 block text-sm font-medium text-slate-700">Identifiant (facultatif)</label>
            <input id="certificate-id" value={certificateId} onChange={(event) => setCertificateId(event.target.value)} maxLength={120} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600" />
          </div>
          <div>
            <label htmlFor="certificate-date" className="mb-1 block text-sm font-medium text-slate-700">Date d’obtention (facultative)</label>
            <input id="certificate-date" type="date" value={obtainedAt} onChange={(event) => setObtainedAt(event.target.value)} max={new Date().toISOString().slice(0, 10)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-teal-600" />
          </div>
        </div>

        {isAdmin && <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">
            Points Awarded: {points}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={points}
            onChange={(e) => setPoints(parseInt(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-teal-600"
          />
        </div>}

        <button
          type="submit"
          disabled={uploading}
          className="w-full rounded-lg bg-teal-700 px-4 py-2.5 font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {uploading ? "Envoi en cours…" : isAdmin ? "Créer le certificat" : "Soumettre pour validation"}
        </button>
      </form>

      <div className="mt-4 rounded-lg bg-slate-50 p-4">
        <p className="text-sm text-slate-600">
          Le lien doit être sécurisé (HTTPS) et correspondre à la plateforme sélectionnée. L’établissement vérifiera votre soumission avant toute attribution de points.
        </p>
      </div>
    </div>
  );
}
