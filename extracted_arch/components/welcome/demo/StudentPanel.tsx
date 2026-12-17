export default function StudentPanel() {
  return (
    <div className="pnl">
      <h3>Lucas Moreau</h3>
      <p className="sub">Informatique et IA</p>
      <div className="bal">
        <div><b id="bal">1 250</b><small>points à dépenser</small></div>
        <div><b id="mer" style={{ fontSize: 36 }}>1 250</b><small>score de mérite</small></div>
        <span className="lvl" id="lvl">Bronze</span>
      </div>
      <div aria-live="polite" id="msg" />
      <div className="btns items" id="store" />
      <ul id="hist" />
    </div>
  );
}
