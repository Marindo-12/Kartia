"use client";

import { useState, useEffect } from "react";

type Team = {
  id: string;
  name: string;
  description: string | null;
  type: string;
  leaderId: string;
  leader: { id: string; name: string; email: string };
  members: Array<{ userId: string; role: string; user: { id: string; name: string; email: string; role: string } }>;
  points: number;
  createdAt: string;
  myRole?: string;
};

export function TeamsClient({ initialMyTeams, initialOtherTeams, currentUserId, currentUserRole }: {
  initialMyTeams: Team[];
  initialOtherTeams: Team[];
  currentUserId: string;
  currentUserRole: string;
}) {
  const [myTeams, setMyTeams] = useState<Team[]>(initialMyTeams);
  const [otherTeams, setOtherTeams] = useState<Team[]>(initialOtherTeams);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [busyTeamId, setBusyTeamId] = useState<string | null>(null);
  const isAdmin = currentUserRole === "ADMIN";

  const refresh = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teams");
      const data = await res.json();
      setMyTeams(data.myTeams || []);
      setOtherTeams(data.otherTeams || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMyTeams(initialMyTeams);
    setOtherTeams(initialOtherTeams);
  }, [initialMyTeams, initialOtherTeams]);

  const joinTeam = async (teamId: string) => {
    setBusyTeamId(teamId);
    setMessage("");
    try {
      const res = await fetch(`/api/teams/${teamId}/join`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to join");
      setMessage("Joined team successfully!");
      refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed to join");
    } finally {
      setBusyTeamId(null);
    }
  };

  const leaveTeam = async (teamId: string) => {
    if (!confirm("Leave this team?")) return;
    setBusyTeamId(teamId);
    setMessage("");
    try {
      const res = await fetch(`/api/teams/${teamId}/leave`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to leave");
      setMessage("Left team.");
      refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed to leave");
    } finally {
      setBusyTeamId(null);
    }
  };

  const typeColors: Record<string, string> = {
    CLUB: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    CLASS: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    PROJECT_GROUP: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
    HOUSE: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  };

  return (
    <main className="mx-auto min-h-screen w-full max-w-6xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Teams & Clubs</p>
          <h1 className="mt-1 text-3xl font-bold">My Teams</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-500">Join clubs, classes, and project groups to collaborate and compete.</p>
        </div>
        {isAdmin && <a href="/admin" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Admin View</a>}
        <a href="/dashboard" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm dark:border-zinc-600">Dashboard</a>
      </div>

      {message && <p role="status" className="mb-5 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">{message}</p>}

      {/* My Teams */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
          Your Teams ({myTeams.length})
        </h2>
        {myTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 py-12 text-center text-zinc-500 dark:border-zinc-700">
            You haven't joined any teams yet. Browse available teams below.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {myTeams.map(team => (
              <article key={team.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${typeColors[team.type] || "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"}`}>{team.type}</span>
                    <h2 className="mt-3 text-xl font-bold">{team.name}</h2>
                  </div>
                </div>
                {team.description && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{team.description}</p>}
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {team.members.length} member{team.members.length !== 1 ? "s" : ""}
                  </span>
                  {team.points > 0 && <span className="font-medium text-amber-700 dark:text-amber-300">🏆 {team.points} pts</span>}
                </div>
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-700 flex items-center justify-between gap-2">
                  <button
                    onClick={() => leaveTeam(team.id)}
                    disabled={busyTeamId === team.id || loading || team.myRole === "LEADER"}
                    className="flex-1 px-3 py-2 border border-zinc-300 dark:border-zinc-600 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {busyTeamId === team.id ? "Leaving…" : team.myRole === "LEADER" ? "Leader (can't leave)" : "Leave Team"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Available Teams */}
      <section>
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white mb-4 flex items-center gap-2">
          Browse Teams ({otherTeams.length})
        </h2>
        {otherTeams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 py-12 text-center text-zinc-500 dark:border-zinc-700">
            No other teams available right now.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {otherTeams.map(team => (
              <article key={team.id} className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-700 dark:bg-zinc-800">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${typeColors[team.type] || "bg-zinc-100 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300"}`}>{team.type}</span>
                    <h2 className="mt-3 text-xl font-bold">{team.name}</h2>
                  </div>
                </div>
                {team.description && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{team.description}</p>}
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">
                    {team.members.length} member{team.members.length !== 1 ? "s" : ""}
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">Leader: {team.leader.name}</span>
                </div>
                <div className="mt-4">
                  <button
                    onClick={() => joinTeam(team.id)}
                    disabled={busyTeamId === team.id || loading}
                    className="w-full px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {busyTeamId === team.id ? "Joining…" : "Join Team"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}