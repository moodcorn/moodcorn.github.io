// Sayfanın akışı: kaydırma ilerlemesini (0-1) yumuşatır, metinleri ve sahneyi onunla sürer.
// Üç boyut kapalıysa (hareketi azalt, veri tasarrufu, WebGL yok, ?no3d=1) sayfa düz ve durağan kalır.

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const story = $('#story'), stage = $('#stage'), canvas = $('#scene');
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PICKS = $$('.pick').map((el) => ({ title: $('h3', el).textContent, slot: $('.slot', el), img: $('img', el) }));
const fonts = () => Promise.all(['600 48px "Playfair Display"', '600 16px Inter'].map((f) => document.fonts.load(f))).catch(() => {});

const picture = async (src) => { const m = new Image(); m.src = src; await m.decode(); return m; };

/* ---------- durağan sayfa ---------- */
function still() {
  root.classList.remove('is3d', 'live3d');
  $$('.beat, .scrim').forEach((e) => e.removeAttribute('style'));
  type(1);
}

/* ---------- yazılan cümle ---------- */
const box = $('#typed'), full = box.textContent, mins = $('#mins'), bar = $('.askbar');
box.innerHTML = '<span></span><i class="caret"></i><span class="rest"></span>';
const [done, , rest] = box.childNodes;
let shown = -1, minute = '';
function type(t) {
  const n = Math.round(full.length * t);
  if (n === shown) return; shown = n;
  done.textContent = full.slice(0, n); rest.textContent = full.slice(n);
}

/* ---------- metin vuruşları: [belirmeye başlar, görünür, sönmeye başlar, biter] ---------- */
const BEATS = [[-2, -1, .10, .15], [.185, .235, .385, .425], [.445, .485, .615, .65], [.69, .74, .85, .885], [.915, .955, 2, 3]];
const beats = $$('.beat').map((el, i) => ({ el, scrim: $(`.scrim[data-for~="${i}"]`), w: BEATS[i] }));
const put = (el, k, v) => { const o = el._put || (el._put = {}); if (o[k] !== v) { o[k] = v; el.style[k] = v; } };   // değişmeyen stil yazılmaz
function copy(p) {
  const scrims = new Map();
  for (const { el, scrim, w } of beats) {
    const a = ss(w[0], w[1], p), b = ss(w[2], w[3], p), o = a * (1 - b);
    put(el, 'opacity', o.toFixed(3)); put(el, 'transform', `translate3d(0,${((1 - a) * 22 - b * 22).toFixed(1)}px,0)`);
    put(el, 'pointerEvents', o > .6 ? 'auto' : 'none');
    if (scrim) scrims.set(scrim, 1 - (1 - o) ** 3);       // karartma metinden önce gelir, sonra gider
  }
  scrims.forEach((o, el) => put(el, 'opacity', o.toFixed(3)));
  type(Math.min(1, Math.max(0, (p - .475) / .105)));
  bar.classList.toggle('sent', p > .59);
  const m = String(p < .185 ? 14 : Math.round(14 * ss(.185, .275, p)));     // görünmezken doğru sayı dursun (arama motoru, ekran okuyucu)
  if (m !== minute) mins.textContent = minute = m;
}

if (!root.classList.contains('is3d')) still();
else start().catch((e) => { console.warn('3B sahne açılamadı, durağan sayfaya dönüldü:', e); still(); });

async function start() {
  let target = 0, smooth = 0, forced = false, scene = null, visible = true, raf = 0, last = 0, dead = false;
  const ptr = { x: .5, y: .5, tx: 0, ty: 0, on: 0, seen: -1e9, read: 0 };
  const size = { w: 0, h: 0 };
  // Hikâyenin yeri her karede değil, yalnız boyut değişince ölçülür.
  let from = 0, span = 1;
  const place = () => { from = story.getBoundingClientRect().top + scrollY; span = Math.max(1, story.offsetHeight - stage.offsetHeight); };
  const read = () => Math.min(1, Math.max(0, (scrollY - from) / span));
  place(); new ResizeObserver(place).observe(story); addEventListener('resize', place);
  target = smooth = read(); copy(smooth);

  /* ---------- kalite: kareler uzun sürerse önce çözünürlük, sonra kart sayısı düşer ---------- */
  // Telefon daha aşağıdan başlar ve yarım saniyede karar verir: ilk kaydırma kasmasın. En altta da yetişemiyorsa sayfa durağanlaşır.
  const small = Math.min(innerWidth, innerHeight) < 700;
  const LEVELS = small ? [[1.4, .85], [1.1, .7], [.9, .5], [.75, .35]] : [[1.75, 1], [1.35, 1], [1, .8], [.8, .55]];
  const WINDOW = small ? 30 : 70;
  let level = 0, slow = [], crawl = 0, first = 0, settled = false;
  const dpr = () => Math.min(devicePixelRatio || 1, LEVELS[level][0]);
  function govern(gap) {
    if (settled || gap > 250) return;                       // sekme/panel uyumuş: ölçüm sayılmaz
    slow.push(gap); if (slow.length < WINDOW) return;
    slow.sort((a, b) => a - b); const mid = slow[WINDOW >> 1], late = slow[Math.floor(WINDOW * .8)]; slow = [];
    if (!level) first = mid;
    if (level < LEVELS.length - 1) { if (mid > 24 || (small && late > 36)) setLevel(level + 1); return; }
    if (small && mid > 55) { if (++crawl > 2) quit(); return; }
    if (mid > first * .85) setLevel(1);          // küçültmek işe yaramadı: yavaşlık ekran kartında değil, görüntüyü boşuna bozma
    settled = true;
  }
  function setLevel(n) {
    level = n; scene.setLimit(LEVELS[n][1]); scene.resize(size.w, size.h, dpr());   // yazıların yeri değişmedi: yeniden ölçme
  }

  function measure() {
    const keep = beats.map((b) => b.el.style.transform); beats.forEach((b) => { b.el.style.transform = 'none'; });
    const o = stage.getBoundingClientRect(), mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, s: r.height, w: r.width }; };
    const spots = $$('.spot').map(mid), slots = PICKS.map((p) => mid(p.slot));
    beats.forEach((b, i) => { b.el.style.transform = keep[i]; });
    size.w = stage.clientWidth; size.h = stage.clientHeight;
    scene?.layout(size.w, size.h, dpr(), spots, slots);
  }

  /* ---------- ölçüm ---------- */
  const ring = { gap: new Float32Array(120), cpu: new Float32Array(120), n: 0 };
  function step(dt, gap) {
    if (!forced) target = read();
    smooth += (target - smooth) * (1 - Math.exp(-dt * 6)); if (Math.abs(target - smooth) < .00005) smooth = target;
    copy(smooth);
    ptr.on += ((performance.now() - ptr.seen < 4000 ? 1 : 0) - ptr.on) * (1 - Math.exp(-dt * 3));
    const k = 1 - Math.exp(-dt * 5); ptr.tx += ((ptr.x * 2 - 1) * ptr.on - ptr.tx) * k; ptr.ty += ((ptr.y * 2 - 1) * ptr.on - ptr.ty) * k;
    ptr.read = Math.min(1, shown / full.length) * 2 % 1.001;
    if (!scene) return;
    const c0 = performance.now(); scene.frame(dt, smooth, ptr);
    if (gap > 0) { const i = ring.n++ % 120; ring.gap[i] = gap; ring.cpu[i] = performance.now() - c0; }
  }
  let moved = 0;
  function loop(now) {
    raf = 0; if (dead) return;
    const gap = last ? now - last : 16.7;
    if (target !== smooth || forced) moved = now;
    // Telefonda kimse kaydırmıyorken saniyede 30 kare yeter: ısınma ve pil.
    const calm = small && now - moved > 900 && performance.now() - ptr.seen > 900;
    if (calm && gap < 26) { play(); return; }
    last = now;
    step(Math.min(.05, gap / 1000), gap); if (scene && !calm) govern(gap);
    play();
  }
  const play = () => { if (!raf && !dead && visible && !document.hidden) raf = requestAnimationFrame(loop); };
  const pause = () => { cancelAnimationFrame(raf); raf = 0; last = 0; slow = []; };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; visible ? play() : pause(); }).observe(stage);
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : play());

  /* ---------- girdi ---------- */
  const point = (e) => { const r = stage.getBoundingClientRect(); ptr.x = (e.clientX - r.left) / r.width; ptr.y = (e.clientY - r.top) / r.height; ptr.seen = performance.now(); };
  addEventListener('pointermove', point, { passive: true });
  addEventListener('pointerdown', (e) => {
    point(e); if (!scene || e.target.closest('a, button')) return;
    const m = scene.misirAt(), r = stage.getBoundingClientRect();
    if (Math.hypot(e.clientX - r.left - m.x, e.clientY - r.top - m.y) < m.r) scene.hop(1);
  }, { passive: true });
  addEventListener('scroll', () => { forced = false; moved = performance.now(); play(); }, { passive: true });
  // Klavyeyle görünmeyen bir bağlantıya gelinirse sayfa o vuruşa kayar.
  beats.forEach(({ el, w }, i) => el.addEventListener('focusin', () => { if (+el.style.opacity < .5) go(i ? Math.min(1, (w[1] + Math.min(1, w[2])) / 2) : 0); }));
  const go = (p) => scrollTo({ top: scrollY + story.getBoundingClientRect().top + p * (story.offsetHeight - stage.offsetHeight), behavior: 'instant' });

  const quit = () => { if (dead) return; dead = true; pause(); still(); };
  canvas.addEventListener('webglcontextlost', quit);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => { if (e.matches) quit(); });

  play();
  /* ---------- üç boyut: ilk boyamadan ve yazı tiplerinden sonra ---------- */
  await new Promise((r) => { requestAnimationFrame(() => setTimeout(r, 0)); setTimeout(r, 400); });
  if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true }));
  const [{ createScene }, atlas] = await Promise.all([import('./scene.js'), picture(`/assets/hero/img/atlas-${small ? 's' : 'l'}.webp`), fonts(), ...PICKS.map((p) => p.img.decode())]);
  if (dead) return;
  const made = await createScene({ canvas, cards: PICKS, small, atlas });
  made.setLimit(LEVELS[0][1]);
  scene = made; measure(); scene = null;         // derlenirken çizme
  await made.ready(); if (dead) return;
  scene = made; measure(); step(1 / 60, 0);
  root.classList.add('live3d');
  let rz = 0; new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!dead) { measure(); step(0, 0); } }); }).observe(stage);

  window.__hero3d = {
    /** İlerlemeyi elle kurar (0-1): sayfayı o noktaya kaydırır, yumuşatmayı atlar, sahneyi `sec` saniye ilerletir. */
    setProgress(p, sec = 2.5) { go(p); target = smooth = p; forced = true; for (let i = 0; i < sec * 60; i++) step(1 / 60, 0); return smooth; },
    progress: () => smooth,
    frameStats() {
      const n = Math.min(120, ring.n), f = (a) => { const v = [...a.slice(0, n)].sort((x, y) => x - y), q = (k) => +(v[Math.min(n - 1, Math.floor(n * k))] || 0).toFixed(2); return { ortanca: q(.5), p95: q(.95), enUzun: q(1) }; };
      return { kare: n, aralikMs: f(ring.gap), islemciMs: f(ring.cpu), kalite: level, gizli: document.hidden, ...scene.info() };
    },
    resetStats() { ring.n = 0; },
  };
}
