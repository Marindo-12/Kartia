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
          points,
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
        {isAdmin ? "Upload Certificate" : "Submit Certificate"}
      </h3>

      {message && (
        <div
          className={`mb-4 p-3 rounded-lg text-sm ${
            message.type === "success"
              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {isAdmin && (
          <div>
            <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Student</label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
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
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Math Excellence, Sports Award"
            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">File URL</label>
          <input
            type="url"
            required
            value={fileUrl}
            onChange={(e) => setFileUrl(e.target.value)}
            placeholder="https://example.com/certificate.pdf"
            className="w-full px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg bg-white dark:bg-zinc-700 text-zinc-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">
            Points Awarded: {points}
          </label>
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            value={points}
            onChange={(e) => setPoints(parseInt(e.target.value))}
            className="w-full h-2 bg-zinc-200 dark:bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
        </div>

        <button
          type="submit"
          disabled={uploading}
          className="w-full py-2.5 px-4 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {uploading ? "Uploading..." : isAdmin ? "Create Certificate" : "Submit for Review"}
        </button>
      </form>

      <div className="mt-6 p-4 bg-zinc-50 dark:bg-zinc-900/50 rounded-lg">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          <strong>Tip:</strong> Upload certificates (PDF, images) to cloud storage (Google Drive, Dropbox, etc.) and paste the shareable link here.
        </p>
      </div>
    </div>
  );
}