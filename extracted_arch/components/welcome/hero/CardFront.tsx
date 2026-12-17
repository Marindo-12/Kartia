import { cardDesigns } from "@/data/welcome";

export default function CardFront() {
  return (
    <div className="face front">
      {cardDesigns.map((design) => (
        <img key={design.key} className={design.className} src={design.src} alt="" />
      ))}
    </div>
  );
}
