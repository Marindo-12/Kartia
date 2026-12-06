"use client";

import { useState } from "react";

interface CertificateListProps {
  certificates: any[];
  isAdmin: boolean;
}

export function CertificateList({ certificates, isAdmin }: CertificateListProps) {
  const [verifying, setVerifying] = useState<string | null>(null);

  const handleVerify = async (id: string, points: number) => {
    setVerifying(id);
    try {
      const res = await fetch(`/api/certificates/${id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ points }),
      });
      if (!res.ok) throw new Error("Failed to verify");
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error");
    } finally {
      setVerifying(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this certificate?")) return;
    try {
      const res = await fetch(`/api/certificates/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error");
    }
  };

  if (certificates.length === 0) {
    return (
      <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 p-8 text-center">
        <p className="text-zinc-500 dark:text-zinc-400">No certificates yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
      <div className="p-4 border-b border-zinc-200 dark:border-zinc-700">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Certificates</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-zinc-50 dark:bg-zinc-700/50 border-b border-zinc-200 dark:border-zinc-700">
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Title</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Student</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Points</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Date</th>
              {isAdmin && (
                <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Actions</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-700">
            {certificates.map((cert) => (
              <tr key={cert.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                <td className="px-4 py-3 text-sm font-medium text-zinc-900 dark:text-white">{cert.title}</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{cert.user?.name || "—"}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`inline-flex px-2 py-1 rounded-full text-xs ${cert.verified ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"}`}>
                    {cert.verified ? "Verified" : "Pending"}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">{cert.points} pts</td>
                <td className="px-4 py-3 text-sm text-zinc-600 dark:text-zinc-400">
                  {new Date(cert.createdAt).toLocaleDateString("fr-FR")}
                </td>
                {isAdmin && (
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      {!cert.verified && (
                        <button
                          onClick={() => handleVerify(cert.id, cert.points)}
                          disabled={verifying === cert.id}
                          className="px-2 py-1 text-xs bg-green-100 text-green-700 hover:bg-green-200 rounded"
                        >
                          {verifying === cert.id ? "..." : "Verify"}
                        </button>
                      )}
                      <a
                        href={cert.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 rounded"
                      >
                        View
                      </a>
                      <button
                        onClick={() => handleDelete(cert.id)}
                        className="px-2 py-1 text-xs bg-red-100 text-red-700 hover:bg-red-200 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}