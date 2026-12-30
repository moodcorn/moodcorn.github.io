const root = document.documentElement;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* ---------- Mısır: uygulamadaki çizimin (lib/widgets/misir_mascot.dart) SVG ikizi ---------- */
const MI = { yellow: '#F2C14E', cream: '#FFF3D6', shade: '#F0DAA8', ink: '#16121A', edge: '#E3C98A', blue: '#8FD0F0', blush: '#F59AA6', rose: '#E0526A', gold: '#F4B840' };
const CLOUD = [[50,50,19],[50,32,12.5],[36.5,37,11.5],[63.5,37,11.5],[30.5,50,11.5],[69.5,50,11.5],[38,61,11],[62,61,11]]
  .map(([x, y, r]) => [50 + (x - 50) * 1.04, 50 + (y - 50) * 1.04 - 4, r * 1.04]);
const n2 = (v) => Math.round(v * 100) / 100;
const cloud = (dx = 0, dy = 0, g = 0) => CLOUD.map(([x, y, r]) => `<circle cx="${n2(x + dx)}" cy="${n2(y + dy)}" r="${n2(r + g)}"/>`).join('');
const C = (x, y, r, c) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" fill="${c}"/>`;
const E = (x, y, rx, ry, c, rot) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}/>`;
const P = (d, w, c = MI.ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const Q = (a, c, b, w) => P(`M${n2(a[0])},${n2(a[1])} Q${n2(c[0])},${n2(c[1])} ${n2(b[0])},${n2(b[1])}`, w);
const LN = (x0, y0, x1, y1, w) => P(`M${n2(x0)},${n2(y0)} L${n2(x1)},${n2(y1)}`, w);
const LX = 41.5, RX = 58.5, EY = 44.5;
function dots(r, blink, dx = 0, dy = 0) {
  let o = '';
  for (const x of [LX, RX]) {
    if (blink) { o += LN(x + dx - 3.4, EY + dy, x + dx + 3.4, EY + dy, 2.6); continue; }
    o += C(x + dx, EY + dy, r, MI.ink) + C(x + dx + r * .32, EY + dy - r * .34, r * .3, '#fff');
  }
  return o;
}
const closedEyes = (smiling, depth = 5) => [LX, RX].map((x) => smiling ? Q([x - 3.8, 46.2], [x, 40.6], [x + 3.8, 46.2], 3) : Q([x - 3.9, 44.2], [x, 44.2 + depth], [x + 3.9, 44.2], 3)).join('');
const brow = (a, b, bend = 0, w = 1.7) => Q(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - bend], b, w);
const brows = (y, bend = 1.6) => [LX, RX].map((x) => brow([x - 4.5, y], [x + 4.5, y], bend)).join('');
const smile = () => Q([43.5, 53.5], [50, 59.2], [56.5, 53.5], 3.1);
function mouth(id, top = 51.5, bottom = 64.5, hw = 7.5) {
  const s = hw - 1.5, d = `M${50 - hw},${top} L${50 + hw},${top} Q${50 + s},${bottom} 50,${bottom} Q${50 - s},${bottom} ${50 - hw},${top} Z`;
  return `<clipPath id="${id}m"><path d="${d}"/></clipPath><path d="${d}" fill="${MI.ink}"/><g clip-path="url(#${id}m)">${E(50, bottom - .7, 5, 3.4, '#F27A8A')}</g>`;
}
const heart = (x, y, s, c) => `<path fill="${c}" d="M${n2(x)},${n2(y + s * .55)} C${n2(x - s * 1.2)},${n2(y - s * .2)} ${n2(x - s * .5)},${n2(y - s)} ${n2(x)},${n2(y - s * .35)} C${n2(x + s * .5)},${n2(y - s)} ${n2(x + s * 1.2)},${n2(y - s * .2)} ${n2(x)},${n2(y + s * .55)} Z"/>`;
function star(x, y, o, c) {
  let d = '';
  for (let i = 0; i < 8; i++) { const r = i % 2 ? o * .38 : o, a = -Math.PI / 2 + i * Math.PI / 4; d += (i ? 'L' : 'M') + n2(x + Math.cos(a) * r) + ',' + n2(y + Math.sin(a) * r); }
  return `<path fill="${c}" d="${d}Z"/>`;
}
function faceSvg(f, blink, id) {
  switch (f) {
    case 'laughing': return closedEyes(true) + mouth(id) + brows(36.4, 2.0);
    case 'loving': return heart(LX, EY, 4.3, MI.rose) + heart(RX, EY, 4.3, MI.rose) + Q([44.5, 53.8], [50, 58.2], [55.5, 53.8], 3.0) + brows(37.6, 1.8)
      + heart(81, 24, 3.4, MI.blush) + heart(86, 36, 2.0, MI.blush);
    case 'teary': return dots(3.6, blink, 0, .4) + Q([44, 58.3], [50, 53.2], [56, 58.3], 3.0)
      + brow([LX - 5.2, 40.6], [LX + 4.4, 37.4], 0, 1.9) + brow([RX + 5.2, 40.6], [RX - 4.4, 37.4], 0, 1.9)
      + `<path fill="${MI.blue}" d="M45.2,47.3 L42.8,51.3 L47.6,51.3 Z"/>` + C(45.2, 52.5, 2.5, MI.blue) + C(44.5, 52.1, .7, '#fff');
    case 'excited': return dots(4.8, blink) + (blink ? '' : C(LX - 1.5, EY + 1.8, .9, '#fff') + C(RX - 1.5, EY + 1.8, .9, '#fff'))
      + mouth(id, 52.2, 63.2, 6.5) + brows(35.8, 2.2) + star(82, 20, 5.5, MI.gold) + star(17, 30, 3.4, MI.gold);
    case 'scared': return (blink ? dots(4.5, false) : C(LX, EY, 4.5, MI.ink) + C(LX + 1.4, EY - 1.5, 1.4, '#fff') + C(RX, EY, 4.5, MI.ink) + C(RX + 1.4, EY - 1.5, 1.4, '#fff'))
      + E(50, 57.6, 2.4, 3.5, MI.ink) + brow([LX - 5, 38.2], [LX + 4.6, 34.8], 0, 1.9) + brow([RX + 5, 38.2], [RX - 4.6, 34.8], 0, 1.9)
      + `<path fill="${MI.blue}" d="M70,31 L67.6,35 L72.4,35 Z"/>` + C(70, 36, 2.4, MI.blue);
    case 'thinking': return dots(3.4, blink, 1.3, -1.0) + LN(45.5, 57.4, 54.5, 55.4, 2.9) + brow([LX - 4.6, 39.4], [LX + 4.2, 39.8], 0, 1.9) + brow([RX - 4.2, 36.4], [RX + 4.6, 35.0], .6, 1.9);
    case 'calm': return closedEyes(false, 3.6) + Q([45.5, 53.6], [50, 57.2], [54.5, 53.6], 2.8) + brows(39.0, .6);
    case 'inspired': return (blink ? dots(3.6, true) : star(LX, EY, 5.4, MI.ink) + C(LX - 1, EY - 1, 1, '#fff') + star(RX, EY, 5.4, MI.ink) + C(RX - 1, EY - 1, 1, '#fff'))
      + smile() + brows(37.2, 2.0) + star(82, 18, 5.5, MI.gold) + star(17, 26, 3.6, MI.gold);
    default: return dots(3.6, blink) + smile() + brows(38.6);
  }
}
let misirN = 0;
function misirSvg(face, blink) {
  const id = 'ms' + (++misirN), st = root.dataset.style, light = root.dataset.mode === 'light';
  const plain = st === 'clean', cin = st === 'cinema', sweet = st === 'sweet';
  let o = `<svg viewBox="9 0 82 82" width="100%" height="100%" overflow="visible" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">`;
  o += `<rect x="33" y="68" width="34" height="9" rx="4.5" fill="${plain ? MI.shade : MI.yellow}"/>`;
  if (light && !cin) o += `<g fill="${MI.edge}">${cloud(0, 0, 1.15)}</g>`;
  if (plain) o += `<g fill="${MI.cream}">${cloud()}</g>`;
  else o += `<clipPath id="${id}c">${cloud()}</clipPath><g fill="${cin ? '#EAD29A' : '#F5DCA6'}">${cloud()}</g><g clip-path="url(#${id}c)" fill="${MI.cream}">${cloud(0, -3.2)}</g>`;
  if (cin) o += `<mask id="${id}r" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><g fill="#fff">${cloud()}</g><g fill="#000">${cloud(1.3, 1.6)}</g></mask><rect width="100" height="100" fill="${MI.yellow}" fill-opacity=".95" mask="url(#${id}r)"/>`;
  if (!plain) {
    const [cx, cy, r] = CLOUD[2]; let d = '';
    for (let a = 200; a < 262; a += 3) d += (a === 200 ? 'M' : 'L') + n2(cx + (r - 3.2) * Math.cos(a * Math.PI / 180)) + ',' + n2(cy + (r - 3.2) * Math.sin(a * Math.PI / 180));
    o += P(d, 1.9, 'rgba(255,255,255,.8)');
  }
  if (sweet) {
    for (const [x, rot] of [[35, -28], [65, 28]]) o += E(x, 66.5, 4.2, 2.4, '#E8AE34', rot) + E(x, 66, 3.4, 1.7, MI.yellow, rot);
    if (face !== 'scared') o += `<g fill="${MI.blush}" fill-opacity=".62">${E(34.5, 52.5, 4.4, 2.7, MI.blush)}${E(65.5, 52.5, 4.4, 2.7, MI.blush)}</g>`;
  }
  return o + faceSvg(face, blink, id) + '</svg>';
}
const BLINKS = ['happy', 'teary', 'excited', 'thinking', 'scared', 'inspired'];
const allMisir = () => document.querySelectorAll('[data-misir]');
function draw(el, blink) { el.innerHTML = misirSvg(el.dataset.misir, blink); }
function drawAll() { allMisir().forEach((el) => draw(el, false)); }
drawAll();
if (!REDUCED) setInterval(() => {
  if (document.hidden) return;
  // Yalnız ekrandakiler: hepsini birden yeniden çizmek kaydırmayı takıyordu.
  const els = [...allMisir()].filter((el) => {
    if (!BLINKS.includes(el.dataset.misir)) return false;
    const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0;
  });
  els.forEach((el) => draw(el, true));
  setTimeout(() => els.forEach((el) => draw(el, false)), 140);
}, 3200);
function hop(el) { if (REDUCED) return; el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }

/* Ana sayfa davranışı. misir.js'in (Mısır çizimi) arkasına eklenir -> /assets/home.js. 3B hikâye ayrı: /assets/hero/js/main.js */
function store(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* depolama kapalı */ } }
function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

/* ---------- üst çubuk: hikâyenin üstünde karanlık, sonrasında sayfanın tarzında ---------- */
(function () {
  const story = document.getElementById('story');
  const set = () => root.classList.toggle('past', story.getBoundingClientRect().bottom < 72);
  addEventListener('scroll', set, { passive: true }); addEventListener('resize', set); set();
})();

/* ---------- tarz + açık/koyu ---------- */
const sysDark = () => matchMedia('(prefers-color-scheme: dark)').matches;
function setLook(style, mode, explicitMode) {
  root.classList.add('tx');
  clearTimeout(setLook.t); setLook.t = setTimeout(() => root.classList.remove('tx'), 400);
  root.dataset.style = style; root.dataset.mode = mode;
  if (explicitMode !== null) store('moodcorn-style', style);
  if (explicitMode) store('moodcorn-mode', mode);
  document.querySelectorAll('.sty').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.style === style)));
  drawAll();
}
document.querySelectorAll('.sty').forEach((b) => b.addEventListener('click', () => {
  const s = b.dataset.style, saved = load('moodcorn-mode');
  setLook(s, saved === 'light' || saved === 'dark' ? saved : (s === 'cinema' ? 'dark' : (sysDark() ? 'dark' : 'light')), false);
}));
document.getElementById('modeBtn').addEventListener('click', () => setLook(root.dataset.style, root.dataset.mode === 'dark' ? 'light' : 'dark', true));
setLook(root.dataset.style, root.dataset.mode, null);

/* ---------- mod sahnesi: mod seçilince zemin değişir, kapaklar Mısır'dan fırlar ---------- */
(function () {
  const box = document.getElementById('moods'), host = document.getElementById('host'), show = box.querySelector('.show');
  const list = box.querySelector('.mlist'), tabs = [...list.querySelectorAll('a')], panels = tabs.map((t) => document.querySelector(t.hash));
  let cur = -1, seen = false;
  list.setAttribute('role', 'tablist');
  list.querySelectorAll('li').forEach((li) => li.setAttribute('role', 'presentation'));
  tabs.forEach((t, i) => {
    t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', panels[i].id); t.id = 't-' + panels[i].id;
    panels[i].setAttribute('role', 'tabpanel'); panels[i].setAttribute('aria-labelledby', t.id);
    t.addEventListener('click', (e) => { e.preventDefault(); pick(i, true); });
    t.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); const n = (i + d + tabs.length) % tabs.length; pick(n, true); tabs[n].focus();
    });
  });
  function pick(i, play) {
    if (i === cur) { if (play) { hop(host); pop(8); } return; }
    const d = tabs[i].dataset; cur = i;
    tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; panels[j].classList.toggle('on', i === j); });
    box.style.setProperty('--ma', d.a); box.style.setProperty('--mb', d.b); box.style.setProperty('--mi', d.ink);
    host.dataset.misir = d.face; draw(host, false);
    if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tabs[i].offsetLeft - list.clientWidth / 2 + tabs[i].offsetWidth / 2, behavior: REDUCED ? 'auto' : 'smooth' });
    if (play) { hop(host); deal(panels[i]); pop(14); }
  }
  /* Kapaklar Mısır'ın durduğu yerden çıkıp yelpazedeki yerlerine oturur. */
  function deal(panel) {
    if (REDUCED || !panel.animate) return;
    const h = host.getBoundingClientRect();
    panel.querySelectorAll('.cover').forEach((c, k) => {
      if (!c.offsetParent) return;                 // telefonda yelpazenin bir kısmı gizli
      const r = c.offsetParent.getBoundingClientRect(), to = getComputedStyle(c).transform;
      const dx = h.left + h.width / 2 - r.left - c.offsetLeft - c.offsetWidth / 2, dy = h.top + h.height * .35 - r.top - c.offsetTop - c.offsetHeight / 2;
      c.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${(k - 2) * 40}deg) scale(.12)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: to, opacity: 1 }],
        { duration: 620, delay: Math.abs(k - 2) * 60, easing: 'cubic-bezier(.2,1.25,.35,1)', fill: 'backwards' });
    });
  }
  function pop(n) {
    if (REDUCED || !host.animate) return;
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span'); s.className = 'kernel'; s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<svg viewBox="0 0 30 30"><path fill="#F2C14E" d="M11 18h9l-2 8h-5z"/><g fill="#EAD29A"><circle cx="10" cy="14" r="6"/><circle cx="20" cy="14" r="6"/><circle cx="15" cy="9" r="6.5"/><circle cx="15" cy="17" r="6"/></g><g fill="#FFF3D6"><circle cx="10" cy="12.6" r="5.4"/><circle cx="20" cy="12.6" r="5.4"/><circle cx="15" cy="7.8" r="6"/><circle cx="15" cy="15" r="5"/></g></svg>';
      host.append(s);
      const a = Math.random() * 2 - 1, x = a * (150 + Math.random() * 170), up = -(120 + Math.random() * 190), k = .6 + Math.random() * .8, rot = a * 540;
      s.animate([{ transform: 'scale(.2)', easing: 'cubic-bezier(.15,.7,.5,1)' }, { transform: `translate(${x * .6}px,${up}px) rotate(${rot * .5}deg) scale(${k})`, offset: .42, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${x}px,${up + 520}px) rotate(${rot}deg) scale(${k})`, opacity: 1, offset: .92 }, { transform: `translate(${x}px,${up + 560}px) rotate(${rot}deg) scale(${k})`, opacity: 0 }],
      { duration: 1250 + Math.random() * 500 }).onfinish = () => s.remove();
    }
  }
  host.addEventListener('click', () => pick((cur + 1) % tabs.length, true));
  pick(0, false);
  if (!('IntersectionObserver' in window)) return;
  new IntersectionObserver((es, io) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (!(navigator.connection || {}).saveData) panels.forEach((p, i) => setTimeout(() => p.querySelectorAll('img').forEach((m) => { m.loading = 'eager'; }), 250 * i));   // sıradaki modlar beklemesin
  }), { rootMargin: '60% 0px' }).observe(box);
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting && !seen) { seen = true; io.disconnect(); hop(host); deal(panels[cur]); pop(14); } }), { threshold: .45 }).observe(show);
})();

/* ---------- dönen telefon: iki anlatım arasında bir tam tur atar, ekran sırtı dönükken değişir ---------- */
(function () {
  const phone = document.getElementById('phone'), steps = [...document.querySelectorAll('.step')], shots = [...phone.querySelectorAll('.shotimg')], walk = document.querySelector('.walk');
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let raf = 0, ry = null, on = 0, near = false;
  function target() {
    const mid = innerHeight / 2, c = steps.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
    if (c[0] >= 0) return 0;
    for (let i = 1; i < c.length; i++) if (c[i] >= 0) return i - 1 + -c[i - 1] / (c[i] - c[i - 1]);
    return c.length - 1;
  }
  function frame() {
    raf = 0; if (!near || !phone.offsetParent) return;
    const f = target(), i = Math.floor(f), t = ss(.26, .74, f - i), now = t < .5 ? i : i + 1;
    if (now !== on) { shots[on].classList.remove('on'); shots[on = now].classList.add('on'); }
    if (REDUCED || root.classList.contains('live')) { phone.style.transform = ''; ry = null; return; }
    const want = (i + t) * 360 - 16 + 32 * ((f / (steps.length - 1)) || 0);
    ry = ry === null ? want : ry + (want - ry) * .16;
    phone.style.transform = `rotateY(${ry.toFixed(2)}deg) rotateX(${(3 + Math.sin(ry * Math.PI / 180) * 5).toFixed(2)}deg)`;
    if (Math.abs(want - ry) > .05) ask();
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver(([e]) => { near = e.isIntersecting; ask(); }, { rootMargin: '20% 0px' }).observe(walk);
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
  phone.addEventListener('refresh', ask);
})();

/* ---------- canlı deneme ----------
   Büyük ekran + fare: telefona tıklanınca uygulama (/app/) bu telefonun içinde açılır; tıklanmadan hiçbir şey yüklenmez.
   Çerçeve kurulamazsa ya da başka köken yüklenirse uygulama yeni sekmede açılır.
   Müzik: uygulama, çerçevenin içindeki ilk dokunuşta başlar (web davranışı aynen korunur). */
(function () {
  const poster = document.getElementById('demoPoster'), screen = document.getElementById('screen'), phone = document.getElementById('phone');
  const fallback = () => { window.open('/app/', '_blank', 'noopener'); };
  function stop() {
    const fr = screen.querySelector('iframe'); if (fr) fr.remove();
    root.classList.remove('live', 'loadingapp');
    phone.dispatchEvent(new Event('refresh'));
    poster.focus({ preventScroll: true });
  }
  poster.addEventListener('click', (e) => {
    if (!root.classList.contains('embed')) return;
    e.preventDefault();
    if (screen.querySelector('iframe')) return;
    try {
      const fr = document.createElement('iframe');
      fr.src = '/app/'; fr.title = poster.dataset.frameTitle;
      fr.allow = 'autoplay; fullscreen; web-share; clipboard-write'; fr.setAttribute('allowfullscreen', '');
      root.classList.add('live', 'loadingapp'); phone.dispatchEvent(new Event('refresh'));
      fr.addEventListener('load', () => {
        root.classList.remove('loadingapp');
        let ok = false;
        try { ok = !!fr.contentWindow.location.href; } catch (err) { ok = false; }
        if (!ok) { stop(); fallback(); return; }
        const y = scrollY; fr.focus({ preventScroll: true }); scrollTo(0, y);
      });
      screen.appendChild(fr);
    } catch (err) { stop(); fallback(); }
  });
  document.getElementById('demoClose').addEventListener('click', stop);
})();

/* ---------- kapanıştaki Mısır kalabalığı: üzerinden geçilen zıplar ---------- */
document.querySelectorAll('.crowd span').forEach((m) => m.addEventListener('pointerenter', () => hop(m)));

/* ---------- mağaza düğmeleri: iPhone'da App Store, Android'de Google Play, bilgisayarda ikisi ---------- */
(function () {
  const ua = navigator.userAgent;
  const android = /Android/.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (err) { zone = ''; }
  const closed = (document.querySelector('script[data-no-apple]').dataset.noApple || '').split(',');
  const show = { apple: !android && !closed.includes(zone), google: !ios };
  document.querySelectorAll('[data-store]').forEach((b) => { b.hidden = !show[b.dataset.store]; });
})();
