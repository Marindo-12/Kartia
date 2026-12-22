// @ts-nocheck
import * as THREE from "three";

/**
 * Kartati NFC showcase — original Three.js r128 scene migrated to an ES module.
 * The models, materials, textures, carousel motion, raycasting and detail modal
 * are retained from the supplied HTML source.
 */
export function initNfcShowcase(): () => void {
  const host = document.getElementById("bc-host");
  if (!host) return () => {};
  const cv = document.createElement("canvas");
  cv.id = "bc";
  cv.setAttribute("role", "img");
  cv.setAttribute("aria-label", "Bague, bracelet et collier NFC en 3D qui défilent. Survolez un objet pour voir ses détails.");
  host.appendChild(cv);
  let active = true;
  const stop = () => {
    active = false;
    document.getElementById("mdl")?.classList.remove("on");
    document.body.style.overflow = "";
    cv.remove();
  };
  (function () {
    (function () {
          var cv = document.getElementById('bc'); if (!cv) return; var T = THREE, PI = Math.PI, rm = matchMedia('(prefers-reduced-motion:reduce)').matches;
          function tex(bg, fg, txt, w, hh, cx) {
            var c = document.createElement('canvas'); c.width = w; c.height = hh; var x = c.getContext('2d'), s = hh / 512; x.fillStyle = bg; x.fillRect(0, 0, w, hh); x.scale(s, s);
            x.strokeStyle = fg; x.fillStyle = fg; x.lineWidth = 20; x.lineCap = 'round'; cx = cx || 150; for (var i = 1; i <= 3; i++) { x.beginPath(); x.arc(cx, 256, i * 52, -.9, .9); x.stroke() } x.beginPath(); x.arc(cx, 256, 17, 0, 6.3); x.fill();
            if (txt) { x.font = 'italic 300 130px Georgia,serif'; x.textBaseline = 'middle'; x.fillText(txt, 360, 262) } var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t
          }
          var r; try { r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }) } catch (e) { cv.parentNode.style.display = 'none'; return }
          r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
          var E = (function () {
            var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#7a7a7a'); g.addColorStop(.5, '#1c1c1c'); g.addColorStop(1, '#050505'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
            x.fillStyle = '#fff'; x.fillRect(110, 90, 210, 110); x.fillRect(600, 70, 270, 90); x.fillRect(420, 20, 150, 50); x.globalAlpha = .6; x.fillRect(0, 252, 1024, 9);
            var t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; var p = new T.PMREMGenerator(r), e = p.fromEquirectangular(t).texture; p.dispose(); return e
          })();
          function band(ri, th, hh, rd) {
            var P = [], n = 6, ro = ri + th; function a(cx, cy, a0, a1) { for (var i = 0; i <= n; i++) { var q = a0 + (a1 - a0) * i / n; P.push(new T.Vector2(cx + Math.cos(q) * rd, cy + Math.sin(q) * rd)) } }
            a(ri + rd, -hh / 2 + rd, PI, 1.5 * PI); a(ro - rd, -hh / 2 + rd, 1.5 * PI, 2 * PI); a(ro - rd, hh / 2 - rd, 0, .5 * PI); a(ri + rd, hh / 2 - rd, .5 * PI, PI); P.push(P[0].clone()); return new T.LatheGeometry(P, 128)
          }
          function seg(rad, hg, w) { return new T.CylinderGeometry(rad, rad, hg, 32, 1, true, -w / 2 / rad, w / rad) }
          function std(c, m, ro) { return new T.MeshStandardMaterial({ color: c, metalness: m, roughness: ro, envMap: E, side: T.DoubleSide }) }
          var bodies = [std(0xeeeeee, 1, .18), std(0x0d0d0d, .15, .5), std(0xeeeeee, 1, .2)], DEF = [[0xeeeeee, 1, .18], [0x0d0d0d, .15, .5], [0xeeeeee, 1, .2]];
          var lines = [new T.MeshBasicMaterial({ color: 0x111111 }), new T.MeshBasicMaterial({ color: 0xffffff })], LDEF = [0x111111, 0xffffff];
          var dark = new T.MeshStandardMaterial({ map: tex('#0a0a0a', '#f4f4f4', '', 512, 512), metalness: .35, roughness: .22, envMap: E });
          function ln(rad, y, m) { var t = new T.Mesh(new T.TorusGeometry(rad, .012, 8, 160), m); t.rotation.x = PI / 2; t.position.y = y; return t }
          function ring() { var g = new T.Group(); g.add(new T.Mesh(band(.95, .16, .62, .07), bodies[0])); g.add(new T.Mesh(seg(1.114, .36, .36), dark)); g.add(ln(1.112, .25, lines[0]), ln(1.112, -.25, lines[0])); g.scale.setScalar(1.95); return g }
          function brace() {
            var g = new T.Group(); g.add(new T.Mesh(band(1.7, .2, .85, .09), bodies[1]));
            g.add(new T.Mesh(seg(1.904, .5, 1.05), new T.MeshStandardMaterial({ map: tex('#0a0a0a', '#f4f4f4', 'kartati', 1024, 512), metalness: .3, roughness: .3, envMap: E })));
            [-.3, -.18, .18, .3].forEach(function (y) { g.add(ln(1.902, y, lines[1])) }); g.scale.setScalar(.98); return g
          }
          function neck() {
            var g = new T.Group(), pts = []; for (var i = 0; i <= 40; i++) { var u = (i / 40) * 2 - 1; pts.push(new T.Vector3(u * 1.55, u * u * 2.3, 0)) }
            var cu = new T.CatmullRomCurve3(pts), N = 46, lg = new T.TorusGeometry(.075, .02, 8, 20);
            for (var i = 0; i < N; i++) { var t = i / (N - 1), p = cu.getPoint(t), tg = cu.getTangent(t), m = new T.Mesh(lg, bodies[2]); m.position.copy(p); m.scale.x = 1.45; m.rotation.order = 'ZYX'; m.rotation.set(i % 2 ? PI / 2 : 0, 0, Math.atan2(tg.y, tg.x)); g.add(m) }
            var d = new T.Mesh(new T.CylinderGeometry(.5, .5, .1, 48), bodies[2]); d.rotation.x = PI / 2; d.position.y = -.62; g.add(d);
            var f = new T.Mesh(new T.CircleGeometry(.41, 48), new T.MeshStandardMaterial({ map: tex('#0a0a0a', '#f4f4f4', '', 512, 512, 186), metalness: .3, roughness: .25, envMap: E })); f.position.set(0, -.62, .052); g.add(f);
            var b = new T.Mesh(new T.TorusGeometry(.1, .026, 10, 24), bodies[2]); b.position.set(0, -.06, 0); g.add(b);
            g.position.y = -1.1; var w = new T.Group(); w.add(g); w.scale.setScalar(1.24); return w
          }
          var INFO = [['Bague NFC', 'Discrète, étanche et légère. Un simple scan pour entrer, payer et valider sa présence.', ['Puce NFC intégrée, sans batterie', 'Légère et résistante, portée tous les jours', 'Liée au même compte que la carte']],
          ['Bracelet NFC', 'Silicone souple, idéal pour le sport et le bus. Noir, avec des lignes blanches.', ['Confortable et ajustable toute la journée', 'Parfait pour le bus, la buvette et le sport', 'Bloquable en un clic en cas de perte']],
          ['Collier NFC', 'Un pendentif discret, porté sous les vêtements. La carte est toujours avec vous.', ['Pendentif NFC discret sous les vêtements', 'Chaîne légère, réglable', 'Même compte, même solde de points']]];
          var sc = new T.Scene(); sc.environment = E; var cam = new T.PerspectiveCamera(28, 2, .1, 80); cam.position.set(0, 0, 24);
          var L = new T.DirectionalLight(0xffffff, 1.1); L.position.set(4, 7, 8); sc.add(L, new T.AmbientLight(0xffffff, .3));
          var conv = new T.Group(); sc.add(conv); var SL = 8.5, K = 6, TOT = SL * K, items = [];
          for (var i = 0; i < K; i++) { var k = i % 3, o = [ring, brace, neck][k](), w = new T.Group(); o.rotation.x = .3; o.rotation.y = i * 1.3; w.add(o); w.position.x = i * SL - TOT / 2; w.userData = { k: k }; conv.add(w); items.push({ w: w, o: o }) }
          /* popup scene */
          var ps = new T.Scene(); ps.environment = E; var pc = new T.PerspectiveCamera(28, 1, .1, 80); pc.position.set(0, 0, 16); var pl = new T.DirectionalLight(0xffffff, 1.2); pl.position.set(4, 7, 8); ps.add(pl, new T.AmbientLight(0xffffff, .3));
          var pg = null, mode = 'belt', curK = 0, pd = null, pidle = 0;
          var tip = document.getElementById('tip'), belt = document.querySelector('.belt'), mdl = document.getElementById('mdl'), mst = document.getElementById('mstage'),
            vis = true, hov = null, sp = rm ? 0 : 2.2, last = performance.now(), ms = new T.Vector2(), rc = new T.Raycaster(), v = new T.Vector3();
          new IntersectionObserver(function (e) { vis = e[0].isIntersecting }).observe(cv);
          function size() { var w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pc.aspect = w / h; pc.updateProjectionMatrix() } new ResizeObserver(size).observe(cv); size();
          function pick(e) {
            var b = cv.getBoundingClientRect(); ms.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); rc.setFromCamera(ms, cam);
            var hs = rc.intersectObjects(conv.children, true); hov = null; if (hs.length) { var n = hs[0].object; while (n && !(n.userData && n.userData.k !== undefined)) n = n.parent; hov = n || null } cv.style.cursor = hov ? 'pointer' : 'default'
          }
          cv.addEventListener('pointerdown', function (e) { if (mode == 'pop') { pd = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId); pidle = 0 } else pick(e) });
          cv.addEventListener('pointermove', function (e) { if (mode == 'pop') { if (pd && pg) { pg.rotation.y += (e.clientX - pd.x) * .012; pg.rotation.x = Math.max(-.6, Math.min(1.1, pg.rotation.x + (e.clientY - pd.y) * .006)); pd = { x: e.clientX, y: e.clientY }; pidle = 0 } } else pick(e) });
          var up = function () { pd = null }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
          cv.addEventListener('pointerleave', function () { if (mode == 'belt') hov = null });
          cv.addEventListener('click', function () { if (mode == 'belt' && hov) openPop(hov.userData.k) });
          function openPop(k) {
            mode = 'pop'; curK = k; hov = null; tip.classList.remove('on'); if (pg) ps.remove(pg); pg = new T.Group(); var c = items.filter(function (it) { return it.w.userData.k == k })[0].o.clone(); c.rotation.set(0, 0, 0); pg.add(c); pg.rotation.set(.3, -.6, 0); pg.position.y = [0, 0, .75][k]; ps.add(pg); pc.position.z = [16, 15, 21][k];
            document.getElementById('mt').textContent = INFO[k][0]; document.getElementById('mp').textContent = INFO[k][1]; document.getElementById('mf').innerHTML = INFO[k][2].map(function (t) { return '<li>' + t + '</li>' }).join('');
            mst.insertBefore(cv, mst.firstChild); mdl.classList.add('on'); document.body.style.overflow = 'hidden'; size(); pidle = 0; document.getElementById('mx').focus()
          }
          function closePop() { if (mode != 'pop') return; mode = 'belt'; mdl.classList.remove('on'); document.body.style.overflow = ''; belt.insertBefore(cv, belt.firstChild); size() }
          document.getElementById('mx').onclick = closePop; mdl.addEventListener('click', function (e) { if (e.target == mdl) closePop() }); addEventListener('keydown', function (e) { if (e.key == 'Escape') closePop() });
          /* finishes */
          var FB = document.getElementById('fin'); document.getElementById('mfin').innerHTML = FB.innerHTML;
          function finish(f) {
            var F = { n: [0x0b0b0b, .2, .45, 0xffffff], a: [0xeeeeee, 1, .18, 0x111111], w: [0xf4f4f4, .15, .35, 0x111111], g: [0x3a3a3a, .8, .3, 0xdddddd] }[f];
            document.querySelectorAll('#fin button,#mfin button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.f == f) });
            bodies.forEach(function (m, i) { var d = F ? [F[0], F[1], F[2]] : DEF[i]; m.color.setHex(d[0]); m.metalness = d[1]; m.roughness = d[2] }); lines.forEach(function (m, i) { m.color.setHex(F ? F[3] : LDEF[i]) })
          }
          document.querySelectorAll('#fin button,#mfin button').forEach(function (b) { b.onclick = function () { finish(b.dataset.f) } });
          document.getElementById('cpick').oninput = function (e) { var m = bodies[curK]; m.color.set(e.target.value); m.metalness = .55; m.roughness = .3; if (curK == 1) lines[1].color.set(0xffffff); document.querySelectorAll('#fin button,#mfin button').forEach(function (x) { x.setAttribute('aria-pressed', 'false') }) };
          (function loop(n) { if (!active) return;
            if (!active) return; requestAnimationFrame(loop); var dt = Math.min(.1, (n - last) / 1000); last = n; if (!vis || document.hidden) return;
            if (mode == 'pop') { pidle += dt; if (!pd && !rm && pidle > 1.2 && pg) pg.rotation.y += dt * .6; r.render(ps, pc); return }
            var tgt = rm ? 0 : (hov ? .25 : 2.2); sp += (tgt - sp) * Math.min(1, dt * 4);
            items.forEach(function (it) { it.w.position.x -= sp * dt; if (it.w.position.x < -TOT / 2 - SL / 2) it.w.position.x += TOT; it.o.rotation.y += dt * (it.w === hov ? 2.6 : .7); var s = it.w === hov ? 1.12 : 1; it.w.scale.x += (s - it.w.scale.x) * Math.min(1, dt * 8); it.w.scale.y = it.w.scale.z = it.w.scale.x });
            if (hov) { hov.getWorldPosition(v); v.project(cam); var px = (v.x * .5 + .5) * cv.clientWidth, W = cv.clientWidth; tip.style.left = Math.max(150, Math.min(W - 150, px)) + 'px'; tip.firstChild.textContent = INFO[hov.userData.k][0]; tip.lastChild.textContent = INFO[hov.userData.k][1] + ' Cliquez pour voir en détail.'; tip.classList.add('on') } else tip.classList.remove('on');
            r.render(sc, cam)
          })(last);
        })();
  })();
  return stop;
}
