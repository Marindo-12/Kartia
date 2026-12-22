import CardShowcase from "./CardShowcase";
import DesignPicker from "./DesignPicker";

export default function Hero() {
  return (
    <header className="hero" id="top">
      <h1 className="sr">Kartati, une carte pour toute la vie du campus</h1>
      <CardShowcase />
      <canvas id="fx" aria-hidden="true" />
      <DesignPicker />
    </header>
  );
}