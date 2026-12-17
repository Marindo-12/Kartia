import TeacherPanel from "./TeacherPanel";
import StudentPanel from "./StudentPanel";

export default function DemoSection() {
  return (
    <section id="demo">
      <div className="wrap">
        <h2 className="rv">Essayez le <em>système</em></h2>
        <p className="lead rv">Jouez le professeur : chaque action met à jour le portefeuille de l’étudiant et la carte, en direct.</p>
        <div className="demo rv">
          <TeacherPanel />
          <StudentPanel />
        </div>
      </div>
    </section>
  );
}
