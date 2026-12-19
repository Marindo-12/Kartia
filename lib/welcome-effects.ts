// @ts-nocheck
/* Kartia's original interaction layer, migrated out of the HTML document.
 * This version ONLY sets up static DOM enhancements (pedestal disks, QR pattern, reflection clone,
 * marquee content, cursor CSS vars, magnet/spotlight handlers, intersection observers for reveals).
 * All continuous animation (card 3D rotation, auto-flip, particle burst) is now driven by
 * GSAP in useWelcomeEffects.ts + CSS keyframes. The old RAF loop that fought CSS transforms is removed.
 */
export function initWelcomeEffects(): () => void {
  let disposed = false;
  const cleanups: Array<() => void> = [];
  const ownedIntervals: ReturnType<typeof setInterval>[] = [];
  const ownedFrames = new Set<number>();
  let chipTimer: ReturnType<typeof setInterval> | null = null;
  let setupFrame = 0;
  let setupTimer: ReturnType<typeof setTimeout> | null = null;
  const ownedNodes: Node[] = [];
  const onPointerMove = (e: PointerEvent) => {
    const root = document.documentElement;
    root.style.setProperty('--mx', e.clientX + 'px');
    root.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3));
    root.style.setProperty('--my', e.clientY + 'px');
  };
  const run = () => {
    if (disposed) return;
    var $ = function (i) { return document.getElementById(i) }, card = $('card'), scene = $('scene'), stage = $('stage'), root = document.documentElement;
        var rm = matchMedia('(prefers-reduced-motion:reduce)').matches;

        /* pedestal glass layers */
        var pedEl = $('ped');
        if (pedEl) {
          for (var i = 1; i <= 10; i++) { var d = document.createElement('div'); d.className = 'disk l'; d.style.transform = 'translateZ(' + (-i * 2.6) + 'px)'; pedEl.insertBefore(d, pedEl.firstChild); ownedNodes.push(d) }
        }
        var lqEl = $('lq');
        if (lqEl) {
          (function () {
            var q = lqEl, n = 21, r = 7, o = '';
            for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
              r = (r * 9301 + 49297) % 233280;
              var fx = x < 7 ? x : x >= n - 7 ? x - (n - 7) : -1;
              var fy = y < 7 ? y : y >= n - 7 ? y - (n - 7) : -1;
              var finder = fx >= 0 && fy >= 0 && (fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4));
              var on = fx >= 0 && fy >= 0 ? finder : r / 233280 > .5;
              o += '<i' + (on ? ' class="on"' : '') + '></i>';
            }
            q.innerHTML = o;
          })();
        }
        /* reflection clone */
        var riEl = $('ri');
        if (scene && riEl) {
          var rc = scene.cloneNode(true); rc.removeAttribute('id'); rc.removeAttribute('tabindex'); rc.removeAttribute('role'); rc.removeAttribute('aria-label'); rc.style.cssText = 'pointer-events:none'; riEl.appendChild(rc); ownedNodes.push(rc);
        }
        /* marquee */
        var mqEl = $('mq');
        if (mqEl) {
          var ev = 'Présence +50|Hackathon +300|Certificat +120|Bus −5|Buvette −15|Store|Projet +120|Club +80'.split('|'), m = '';
          for (var j = 0; j < 2; j++)ev.forEach(function (e) { m += '<span>' + e + '</span>' }); mqEl.innerHTML = m + m;
        }
        /* cursor light and magnets */
        addEventListener('pointermove', onPointerMove);
        document.querySelectorAll('.mag').forEach(function (b) { var move = function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)' }; var leave = function () { b.style.transform = '' }; b.addEventListener('pointermove', move); b.addEventListener('pointerleave', leave); cleanups.push(function () { b.removeEventListener('pointermove', move); b.removeEventListener('pointerleave', leave); b.style.transform = '' }) });
        document.querySelectorAll('.sp,.pnl').forEach(function (c) { var move = function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px') }; c.addEventListener('pointermove', move); cleanups.push(function () { c.removeEventListener('pointermove', move) }) });
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }) }, { threshold: .15 });
        document.querySelectorAll('.rv').forEach(function (e) { io.observe(e) });
        cleanups.push(function () { io.disconnect() });

        /* demo panel logic (balance, chips, store) - kept from original */
        var rs = [['Présence +50', 50], ['Retard 5 à 10 min -3', -3], ['Retard 11 à 20 min -6', -6], ['Retard 21 à 30 min -10', -10], ['Absence -20', -20], ['Absence justifiée 0', 0], ['Projet noté +120', 120], ['Hackathon 1re place +300', 300]];
        var pays = [['Bus -5', 5, 'Bus'], ['Buvette -15', 15, 'Buvette']];
        var items = [['Bracelet NFC', 600], ['Sweat ENSA', 900], ['Billet soirée club', 250], ['Formation en ligne', 400]];
        var bal = 1250, mer = 1250, hist = [], shown = { bal: 1250, mer: 1250 };
        var f = function (n) { return Math.round(n).toLocaleString('fr-FR') };
        function roll(id, to) {
          var a = shown[id], t0 = performance.now(); (function s(n) {
            var p = Math.min(1, (n - t0) / 600), e = 1 - Math.pow(1 - p, 3), v = a + (to - a) * e;
            var el = $(id); if (el) el.textContent = f(v);
            if (id == 'bal') document.querySelectorAll('.bbv').forEach(function (x) { x.textContent = f(v) + ' pts' });
            if (p < 1) { var frame = requestAnimationFrame(function (time) { ownedFrames.delete(frame); s(time) }); ownedFrames.add(frame); } else shown[id] = to
          })(t0)
        }
        function chip(t, g) {
          if (rm) return; var c = document.createElement('div'); c.className = 'chip ' + (g ? 'g' : 'r'); c.textContent = t;
          var w = parseFloat(getComputedStyle(stage).getPropertyValue('--w')) || 250, s = Math.random() < .5 ? -1 : 1;
          var chipsEl = $('chips');
          if (chipsEl) { c.style.left = 'calc(50% + ' + (s * (w / 2 + 30 + Math.random() * 50)) + 'px - ' + (s < 0 ? '110' : '0') + 'px)'; chipsEl.appendChild(c); c.onanimationend = function () { c.remove() } }
        }
        function log(t, d) { hist.unshift([t, d]); if (hist.length > 6) hist.pop() }
        function draw() {
          var balEl = $('bal'), merEl = $('mer'), lvlEl = $('lvl'), histEl = $('hist');
          if (balEl) roll('bal', bal); if (merEl) roll('mer', mer);
          if (lvlEl) lvlEl.textContent = mer >= 2000 ? 'Or' : mer >= 1500 ? 'Argent' : 'Bronze';
          if (histEl) histEl.innerHTML = hist.map(function (h, i) { return '<li' + (i ? ' style="animation:none"' : '') + '><span>' + h[0] + '</span><b class="' + (h[1] >= 0 ? 'pos' : 'neg') + '">' + (h[1] > 0 ? '+' : '') + h[1] + '</b></li>' }).join('');
          const storeButtons = document.querySelectorAll('#store button');
          items.forEach((item, i) => { if (storeButtons[i]) storeButtons[i].disabled = bal < item[1] })
        }
        function say(t) { var msgEl = $('msg'); if (msgEl) msgEl.textContent = t }
        var rulesEl = $('rules');
        if (rulesEl) {
          rs.forEach(function (r) {
            var b = document.createElement('button'); b.textContent = r[0]; b.className = r[1] > 0 ? 'g' : r[1] < 0 ? 'r' : '';
            b.onclick = function () {
              var d = r[1], nb = Math.max(0, bal + d); d = nb - bal; bal = nb; mer = Math.max(0, mer + r[1]); log(r[0].replace(/ [+-]?\d+$/, ''), d); say(''); draw();
              chip((r[1] >= 0 ? '+' : '') + r[1] + ' ' + r[0].split(' ')[0], r[1] >= 0)
            }; rulesEl.appendChild(b)
          });
        }
        var payEl = $('pay');
        if (payEl) {
          pays.forEach(function (p) {
            var b = document.createElement('button'); b.textContent = p[0]; b.onclick = function () {
              if (bal < p[1]) { say('Solde insuffisant'); return } bal -= p[1]; log(p[2], -p[1]); say('Paiement validé : ' + p[2]); draw(); chip('-' + p[1] + ' ' + p[2], false)
            }; payEl.appendChild(b)
          });
        }
        var storeEl = $('store');
        if (storeEl) {
          items.forEach(function (it) {
            var b = document.createElement('button'); b.innerHTML = it[0] + '<small>' + f(it[1]) + ' pts</small>'; b.onclick = function () {
              if (bal < it[1]) return; bal -= it[1]; log('Store : ' + it[0], -it[1]); say('Acheté : ' + it[0]); draw(); chip('-' + it[1] + ' Store', false)
            }; storeEl.appendChild(b)
          });
        }
        draw();

        /* design picker setup */
        var designs = Array.from(document.querySelectorAll('#card .card-art')).map(function (art) { return { key: art.className.match(/i([a-z])/)[1], color: getComputedStyle(art).getPropertyValue('--card-color').trim() } });
        var DS = { m: { band: '#171717', call: 'Carte Matte Black' }, c: { band: '#e9e6df', call: 'Carte Ceramic White' }, s: { band: '#78c9f5', call: 'Carte Sky Blue' }, a: { band: '#c7ef45', call: 'Carte Acid Lime' } };
        function setD(k, anim) {
          if (!DS[k]) return;
          var topEl = $('top'); if (topEl) topEl.classList.toggle('land', false);
          designs.forEach(function (design) { document.querySelectorAll('.i' + design.key).forEach(function (i) { i.classList.toggle('off', design.key != k) }) });
          document.querySelectorAll('.card').forEach(function (c) { c.style.setProperty('--band', DS[k].band) });
          document.querySelectorAll('#pick button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.k == k) });
          var callEl = document.querySelectorAll('.call')[0]; if (callEl) callEl.textContent = DS[k].call;
          if (anim) { /* face/flipT/idle managed by CSS/GSAP now */ }
        }
        document.querySelectorAll('#pick button,.ghost').forEach(function (b) { b.onclick = function () { setD(b.dataset.k, true) } });
        setD(designs[0].key, false);

        /* auto chip timer for demo panel */
        if (!rm) { chipTimer = setInterval(function () { if (!document.hidden) { var e = [['+50 Présence', 1], ['-3 Retard 5 min', 0], ['+300 Hackathon', 1], ['+120 Certificat', 1]][Math.floor(Math.random() * 4)]; chip(e[0], e[1]) } }, 2600); ownedIntervals.push(chipTimer); }
  };
  // Defer run() to next tick to allow React components to hydrate
  if (typeof requestAnimationFrame !== 'undefined') {
    setupFrame = requestAnimationFrame(run);
  } else {
    setupTimer = setTimeout(run, 0);
  }
  return () => {
    disposed = true;
    if (setupFrame) cancelAnimationFrame(setupFrame);
    if (setupTimer) clearTimeout(setupTimer);
    ownedFrames.forEach(cancelAnimationFrame);
    ownedIntervals.forEach(clearInterval);
    removeEventListener('pointermove', onPointerMove);
    if (chipTimer) clearInterval(chipTimer);
    cleanups.forEach((cleanup) => cleanup());
    // Use node.remove() instead of parentNode.removeChild() to avoid
    // "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node"
    // when React has already unmounted the parent.
    ownedNodes.forEach((node) => { try { node.remove() } catch {} });
    document.querySelectorAll(".chip").forEach((node) => { try { node.remove() } catch {} });
  };
}
