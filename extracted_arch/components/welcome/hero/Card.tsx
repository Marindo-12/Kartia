import CardFront from "./CardFront";
import CardServiceBack from "./CardServiceBack";
import CardStudentBack from "./CardStudentBack";

export default function Card() {
  return (
    <div className="card" id="card">
      <CardFront />
      <CardServiceBack />
      <CardStudentBack />
      <div className="side sl" />
      <div className="side sr" />
      <div className="side st" />
      <div className="side sb" />
    </div>
  );
}
