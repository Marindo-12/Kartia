"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Clock3, Sparkles } from "lucide-react";
import { StudentCard, StudentPageHeading, StudentShell } from "@/components/student/StudentShell";

type Mission = {
  id: string; title: string; description: string | null; type: string;
  rewardPoints: number; rewardMerit: number; claimed: boolean; completed: boolean;
  season: { name: string; startDate: string | Date; endDate: string | Date } | null;
  progress: { current: number; target: number; complete: boolean };
};

export function MissionsClient({ initialMissions, name, email }: { initialMissions: Mission[]; name: string; email: string }) {
  const [missions, setMissions] = useState(initialMissions);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function claim(mission: Mission) {
    setBusy(mission.id); setMessage("");
    try {
      const response = await fetch(`/api/student/missions/${mission.id}/claim`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Impossible de réclamer cette récompense.");
      setMissions((current) => current.map((item) => item.id === mission.id ? { ...item, claimed: true } : item));
      setMessage(`${result.rewardPoints} points et ${result.rewardMerit} points de mérite ajoutés pour « ${mission.title} ».`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Une erreur est survenue."); }
    finally { setBusy(null); }
  }

  return <StudentShell active="/missions" name={name} email={email}>
    <StudentPageHeading eyebrow="Votre progression" title="Challenges & missions" description="Les défis proposés par votre établissement, avec votre progression et vos récompenses réelles." />
    {message && <p role="status" className="student-store-message success">{message}</p>}
    {missions.length === 0 ? <StudentCard><p className="student-empty">Aucune mission active pour le moment. Les nouveaux défis publiés par votre établissement apparaîtront ici.</p></StudentCard> : <section className="student-challenge-grid">{missions.map((mission) => {
      const percent = Math.min(100, Math.round((mission.progress.current / mission.progress.target) * 100));
      return <StudentCard className="student-challenge-card" key={mission.id}>
        <div className="student-challenge-meta"><span className="student-pill">{mission.type.toLowerCase()}</span>{mission.claimed && <span className="student-pill green"><Check size={12} /> Récompense reçue</span>}</div>
        <h2>{mission.title}</h2>
        {mission.description && <p className="student-challenge-description">{mission.description}</p>}
        {mission.season && <p className="student-challenge-season"><Clock3 size={12} />{mission.season.name}</p>}
        <div className="student-challenge-progress"><div><span>Progression</span><strong>{mission.progress.current} / {mission.progress.target}</strong></div><div className="student-progress"><span style={{ width: `${percent}%` }} /></div></div>
        <div className="student-challenge-footer"><span><Sparkles size={13} /> +{mission.rewardPoints} points · +{mission.rewardMerit} mérite</span>{mission.completed && !mission.claimed ? <button disabled={busy === mission.id} onClick={() => claim(mission)} className="student-button primary">{busy === mission.id ? "Validation…" : "Réclamer"}<ArrowUpRight size={13} /></button> : mission.claimed ? <span className="student-pill green">Terminé</span> : <span className="student-pill gray">En cours</span>}</div>
      </StudentCard>;
    })}</section>}
  </StudentShell>;
}
