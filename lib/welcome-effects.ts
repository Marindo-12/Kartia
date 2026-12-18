// @ts-nocheck
/* Kartia's original interaction layer, migrated out of the HTML document. */
export function initWelcomeEffects(): () => void {
  let disposed = false;
  const cleanups: Array<() => void> = [];
  let chipTimer: ReturnType<typeof setInterval> | null = null;
  const run = () => {
    var $ = function (i) { return document.getElementById(i) }, card = $('card'), scene = $('scene'), stage = $('stage'), root = document.documentElement;
        var rm = matchMedia('(prefers-reduced-motion:reduce)').matches;

        /* pedestal glass layers */
        var pedEl = $('ped');
        if (pedEl) {
          for (var i = 1; i <= 10; i++) { var d = document.createElement('div'); d.className = 'disk l'; d.style.transform = 'translateZ(' + (-i * 2.6) + 'px)'; pedEl.insertBefore(d, pedEl.firstChild) }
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
          var rc = scene.cloneNode(true); rc.removeAttribute('id'); rc.removeAttribute('tabindex'); rc.removeAttribute('role'); rc.removeAttribute('aria-label'); rc.style.cssText = 'pointer-events:none'; riEl.appendChild(rc); var rcard = rc.querySelector('.card');
        }
        /* marquee */
        var mqEl = $('mq');
        if (mqEl) {
          var ev = 'Présence +50|Hackathon +300|Certificat +120|Bus −5|Buvette −15|Store|Projet +120|Club +80'.split('|'), m = '';
          for (var j = 0; j < 2; j++)ev.forEach(function (e) { m += '<span>' + e + '</span>' }); mqEl.innerHTML = m + m;
        }
        /* cursor light and magnets */
        addEventListener('pointermove', function (e) { root.style.setProperty('--mx', e.clientX + 'px'); root.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); root.style.setProperty('--my', e.clientY + 'px') });
        document.querySelectorAll('.mag').forEach(function (b) { b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .18) + 'px,' + ((e.clientY - r.top - r.height / 2) * .3) + 'px)' }); b.addEventListener('pointerleave', function () { b.style.transform = '' }) });
        document.querySelectorAll('.sp,.pnl').forEach(function (c) { c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); c.style.setProperty('--x', (e.clientX - r.left) + 'px'); c.style.setProperty('--y', (e.clientY - r.top) + 'px') }) });
        var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }) }, { threshold: .15 });
        document.querySelectorAll('.rv').forEach(function (e) { io.observe(e) });
        /* card motion */
        var ry = rm ? 0 : -540, rx = -6, tRy = 0, face = 0, idle = 0, flipT = 0, drag = null, vis = true, last = performance.now(), born = last + 1500; idle = -2;
        if (stage) new IntersectionObserver(function (e) { vis = e[0].isIntersecting }).observe(stage);
        var rcard = null;
        if (scene && riEl) {
          var rc = scene.cloneNode(true); rc.removeAttribute('id'); rc.removeAttribute('tabindex'); rc.removeAttribute('role'); rc.removeAttribute('aria-label'); rc.style.cssText = 'pointer-events:none'; riEl.appendChild(rc); rcard = rc.querySelector('.card');
        }
        function loop(now) { if (disposed) return;
          var dt = Math.min(.1, (now - last) / 1000); last = now;
          if (vis && !document.hidden && card && rcard) {
            if (!drag) {
              idle += dt; var auto = !rm && idle > 3;
              if (auto) { flipT += dt; if (flipT > 7) { flipT = 0; face += 180 } }
              tRy = face + (auto ? 22 * Math.sin(now / 1700) : 0);
              var k = now < born ? 0 : 1 - Math.exp(-dt * (rm ? 60 : (now < born + 2200 ? 2.1 : 3.2))); ry += (tRy - ry) * k;
              rx += (-6 + (auto ? 3 * Math.sin(now / 2300) : 0) - rx) * k
            }
            var t = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)', s = (50 + 45 * Math.sin(ry * Math.PI / 180)).toFixed(1);
            card.style.transform = t; rcard.style.transform = t; card.style.setProperty('--sh', s); rcard.style.setProperty('--sh', s);
            var glossPosition = Math.max(0, Math.min(100, 50 - ry * 1.8)) + '%';
            card.style.setProperty('--sx', glossPosition); rcard.style.setProperty('--sx', glossPosition)
          }
          requestAnimationFrame(loop)
        }
        requestAnimationFrame(loop);
        if (scene) {
          scene.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; scene.setPointerCapture(e.pointerId); idle = 0 });
          scene.addEventListener('pointermove', function (e) { if (!drag) return; ry += (e.clientX - drag.x) * .6; rx = Math.max(-35, Math.min(25, rx - (e.clientY - drag.y) * .3)); drag = { x: e.clientX, y: e.clientY }; idle = 0 });
          function end() { if (drag) { drag = null; face = Math.round(ry / 180) * 180; flipT = 0 } }
          scene.addEventListener('pointerup', end); scene.addEventListener('pointercancel', end);
          scene.addEventListener('keydown', function (e) { var m = { ArrowLeft: -25, ArrowRight: 25 }[e.key]; if (m) { e.preventDefault(); face = Math.round((ry + m) / 180) * 180; idle = 0 } });
        }
        document.querySelectorAll('.call').forEach(function (b) { b.onclick = function () { var f = +b.dataset.f; idle = 0; flipT = 0; face = Math.round((ry - f * 180) / 360) * 360 + f * 180 } });
        var designs = Array.from(document.querySelectorAll('#card .card-art')).map(function (art) { return { key: art.className.match(/i([a-z])/)[1], color: getComputedStyle(art).getPropertyValue('--card-color').trim() } });
        var DS = { m: { band: '#171717', call: 'Carte Matte Black' }, c: { band: '#e9e6df', call: 'Carte Ceramic White' }, s: { band: '#78c9f5', call: 'Carte Sky Blue' }, a: { band: '#c7ef45', call: 'Carte Acid Lime' } };
        function setD(k, anim) {
          if (!DS[k]) return;
          var topEl = $('top'); if (topEl) topEl.classList.toggle('land', false);
          designs.forEach(function (design) { document.querySelectorAll('.i' + design.key).forEach(function (i) { i.classList.toggle('off', design.key != k) }) });
          document.querySelectorAll('.card').forEach(function (c) { c.style.setProperty('--band', DS[k].band) });
          document.querySelectorAll('#pick button').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.k == k) });
          var callEl = document.querySelectorAll('.call')[0]; if (callEl) callEl.textContent = DS[k].call;
          if (anim) { face = Math.round(ry / 360) * 360; idle = 0; flipT = 0 }
          if (anim && !rm && scene && rcard) [scene, rcard].forEach(function (s) { s.animate([{ opacity: 0, filter: 'blur(14px) brightness(3)', transform: 'scale(.82)' }, { opacity: 1, filter: 'blur(0) brightness(1)', transform: 'scale(1)' }], { duration: 800, easing: 'cubic-bezier(.2,.8,.2,1)' }) })
        }
        document.querySelectorAll('#pick button,.ghost').forEach(function (b) { b.onclick = function () { setD(b.dataset.k, true) } });
        setD(designs[0].key, false);
        /* demo */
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
            if (p < 1) requestAnimationFrame(s); else shown[id] = to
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
        (function () {
          if (rm) return; var cv = $('fx'); if (!cv) return; var c = cv.getContext('2d'), hero = $('top'); if (!hero) return; cv.width = hero.clientWidth; cv.height = hero.clientHeight;
          var riseEl = document.querySelector('.rise'); if (!riseEl) return; var rr = riseEl.getBoundingClientRect(), hr = hero.getBoundingClientRect(), cx = rr.left + rr.width / 2 - hr.left, cy = rr.top + rr.height / 2 - hr.top, P = [];
          for (var i = 0; i < 110; i++)P.push({ a: Math.random() * 6.283, r: 260 + Math.random() * 420, s: (Math.random() < .5 ? -1 : 1) * (1.5 + Math.random() * 2.5), z: .8 + Math.random() * 1.8, d: Math.random() * .5 });
          var t0 = performance.now(); (function d(n) {
            var t = (n - t0) / 1000; c.clearRect(0, 0, cv.width, cv.height); if (t > 4.2) return;
            var fl = Math.max(0, 1 - Math.abs(t - 1.95) / .4); if (fl > 0) { var g = c.createRadialGradient(cx, cy, 0, cx, cy, 300); g.addColorStop(0, 'rgba(255,255,255,' + fl * .55 + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height) }
            c.shadowColor = '#fff'; c.shadowBlur = 8;
            P.forEach(function (p) {
              var x, y, al; if (t < 2) { var u = Math.max(0, Math.min(1, (t - p.d) / 1.6)), e = u * u * (3 - 2 * u), r = p.r * (1 - e), a = p.a + p.s * e; x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r * .8; al = Math.min(1, u * 2) }
              else { var q = t - 2, r2 = q * (70 + p.r * .18); x = cx + Math.cos(p.a + p.s * .3) * r2; y = cy + Math.sin(p.a + p.s * .3) * r2 * .8; al = Math.max(0, 1 - q / 1.6) }
              c.fillStyle = 'rgba(255,255,255,' + al + ')'; c.beginPath(); c.arc(x, y, p.z, 0, 6.283); c.fill()
            });
            requestAnimationFrame(d)
          })(t0)
        })();
        if (!rm) chipTimer = setInterval(function () { if (vis && !document.hidden) { var e = [['+50 Présence', 1], ['-3 Retard 5 min', 0], ['+300 Hackathon', 1], ['+120 Certificat', 1]][Math.floor(Math.random() * 4)]; chip(e[0], e[1]) } }, 2600);
  };
  // Defer run() to next tick to allow React components to hydrate
  if (typeof requestAnimationFrame !== 'undefined') {
    requestAnimationFrame(run);
  } else {
    setTimeout(run, 0);
  }
  return () => {
    disposed = true;
    if (chipTimer) clearInterval(chipTimer);
    cleanups.forEach((cleanup) => cleanup());
    ["rules", "pay", "store", "hist"].forEach((id) => {
      const element = document.getElementById(id);
      if (element) element.innerHTML = "";
    });
    document.querySelectorAll(".ri .scene").forEach((node) => node.remove());
    document.querySelectorAll("#ped .disk.l").forEach((node) => node.remove());
    // The original page's animation loop checks visibility; stop any remaining
    // timers/listeners when navigating away from this route.
    document.querySelectorAll(".chip").forEach((node) => node.remove());
  };
}
