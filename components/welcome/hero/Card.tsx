import CardFront from "./CardFront";
import CardStudentBack from "./CardStudentBack";
/* import ExplodedLayers from "../ExplodedLayers"; 
*/ // adapte le chemin si besoin
import ExplodedLayers from "./ExplodedLayers";

export default function Card() {
  return (
    <div className="card" id="card">
      <CardFront />
      <CardStudentBack />
      <ExplodedLayers />
      <div className="side sl" />
      <div className="side sr" />
      <div className="side st" />
      <div className="side sb" />
    </div>
  );
}