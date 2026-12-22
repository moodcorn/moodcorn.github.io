// Kart yüzleri: hepsi burada canvas ile çizilir. Film afişi ya da resmî görsel kullanılmaz.
const INK = '#16121A', CREAM = '#FFF3D6', GOLD = '#F2C14E';

/* ---------- ortak çizim yardımcıları ---------- */
function kit(g) {
  const fill = (c) => { if (c) g.fillStyle = c; g.fill(); };
  const K = {
    circle(x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, 7); fill(c); },
    oval(x, y, rx, ry, c, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); fill(c); },
    rect(x, y, w, h, c, r = 0) { g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); fill(c); },
    poly(c, ...p) { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); g.closePath(); fill(c); },
    path(d, c) { g.fillStyle = c; g.fill(new Path2D(d)); },
    line(w, c, d) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); },
    ring(x, y, r, w, c, a = 0, b = 7) { g.beginPath(); g.arc(x, y, r, a, b); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); },
    heart(x, y, s, c) {
      K.path(`M${x},${y + s} C${x - s * 1.9},${y - s * .25} ${x - s * .85},${y - s * 1.25} ${x},${y - s * .4} C${x + s * .85},${y - s * 1.25} ${x + s * 1.9},${y - s * .25} ${x},${y + s}Z`, c);
    },
    star(x, y, o, c, n = 4, k = .3) {
      g.beginPath();
      for (let i = 0; i < n * 2; i++) { const r = i % 2 ? o * k : o, a = -Math.PI / 2 + i * Math.PI / n; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); }
      g.closePath(); fill(c);
    },
  };
  return K;
}

/* ---------- kalabalık: adsız, küçük kartlar (200x300 birim) ---------- */
const MINI = [
  ['#B8402F', (k) => { k.circle(100, 130, 52, '#F4B24A'); k.rect(0, 148, 200, 152, '#7E2A24'); for (let i = 0; i < 4; i++) k.rect(58 + i * 8, 160 + i * 15, 84 - i * 16, 5, '#F4B24A', 3); }],
  ['#1D3557', (k) => { k.circle(138, 72, 26, CREAM); k.circle(150, 64, 23, '#1D3557'); k.poly('#3F6188', 0, 230, 62, 110, 128, 230); k.poly('#2B4A70', 60, 240, 138, 140, 210, 240); k.poly(CREAM, 62, 110, 47, 139, 62, 134, 78, 140); }],
  ['#D99A36', (k) => { k.rect(34, 128, 132, 42, '#2A2028', 12); k.path('M58,130 Q66,98 88,98 L118,98 Q134,98 146,130Z', '#2A2028'); k.path('M70,127 Q75,108 90,108 L98,108 98,127Z', '#F7DFA6'); k.path('M106,108 L118,108 Q126,108 134,127 L106,127Z', '#F7DFA6'); k.circle(64, 170, 17, '#16121A'); k.circle(138, 170, 17, '#16121A'); k.circle(64, 170, 6, '#D99A36'); k.circle(138, 170, 6, '#D99A36'); k.rect(0, 187, 200, 4, '#8C5A16'); }],
  ['#23594A', (k) => { for (const [x, s, c] of [[48, .8, '#1A4539'], [152, .9, '#1A4539'], [100, 1.2, '#79B08A']]) for (let i = 0; i < 3; i++) k.poly(c, x, 78 + i * 34 * s, x - 34 * s - i * 6, 134 + i * 34 * s, x + 34 * s + i * 6, 134 + i * 34 * s); k.rect(93, 208, 14, 26, '#12322A'); }],
  ['#5C3268', (k) => { k.path('M44,92 Q100,74 156,92 Q160,178 100,206 Q40,178 44,92Z', CREAM); k.oval(78, 126, 13, 8, '#5C3268', -.15); k.oval(122, 126, 13, 8, '#5C3268', .15); k.line(7, '#5C3268', 'M72,160 Q100,186 128,160'); k.poly(GOLD, 44, 92, 20, 70, 24, 116); }],
  ['#D46A3C', (k) => { k.circle(146, 84, 24, '#F7D28A'); k.rect(0, 206, 200, 94, '#A44727'); k.line(26, '#2F5E46', 'M98,206 L98,104'); k.line(19, '#2F5E46', 'M98,166 L62,166 62,132'); k.line(19, '#2F5E46', 'M98,150 L136,150 136,116'); }],
  ['#1B2A3D', (k) => { const b = [[14, 120, 42], [56, 84, 38], [94, 134, 34], [128, 100, 46]]; b.forEach(([x, y, w], n) => { k.rect(x, y, w, 130, n % 2 ? '#34506F' : '#28405B'); for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) if ((r * 3 + c * 2 + n) % 4) k.rect(x + 8 + c * 15, y + 12 + r * 20, 8, 10, GOLD); }); k.rect(0, 226, 200, 74, '#131F2E'); }],
  ['#7F2434', (k) => { k.heart(100, 138, 46, '#F3B9A8'); k.line(7, '#7F2434', 'M100,108 L88,130 110,146 98,172'); }],
  ['#2F6F80', (k) => { k.circle(100, 112, 40, '#F2E2B8'); for (let i = 0; i < 3; i++) k.path(`M0,${150 + i * 28} Q25,${128 + i * 28} 50,${150 + i * 28} T100,${150 + i * 28} T150,${150 + i * 28} T200,${150 + i * 28} L200,300 L0,300Z`, ['#5FA3AE', '#3F8695', '#225563'][i]); }],
  ['#E6D6B4', (k) => { k.path('M36,142 Q100,42 164,142 Q148,128 132,142 Q116,128 100,142 Q84,128 68,142 Q52,128 36,142Z', '#B8402F'); k.line(7, INK, 'M100,138 L100,206 Q100,222 86,222 Q74,222 74,210'); for (let i = 0; i < 7; i++) k.line(4, '#7C93A0', `M${22 + i * 27},${34 + (i % 3) * 22} l-6,18`); }],
  ['#3E4286', (k) => { k.path('M100,66 Q134,104 124,170 L76,170 Q66,104 100,66Z', CREAM); k.circle(100, 118, 13, '#3E4286'); k.poly('#E0526A', 76, 142, 54, 182, 78, 172); k.poly('#E0526A', 124, 142, 146, 182, 122, 172); k.path('M86,176 L114,176 100,214Z', GOLD); for (const [x, y] of [[36, 60], [160, 84], [40, 132], [166, 150], [142, 40]]) k.star(x, y, 8, CREAM); }],
  ['#C4566F', (k) => { k.oval(72, 112, 27, 33, '#F7D28A'); k.oval(128, 102, 29, 35, CREAM); k.oval(102, 146, 25, 31, '#8C2F4A'); k.line(3, '#5A1D30', 'M72,145 L98,226 M128,137 L100,226 M102,177 L99,226'); }],
  ['#22212B', (k) => { k.path('M24,134 Q100,62 176,134 Q100,206 24,134Z', CREAM); k.circle(100, 134, 32, '#2F8C88'); k.circle(100, 134, 15, INK); k.circle(110, 124, 6, '#fff'); }],
  ['#647F3C', (k) => { k.circle(150, 70, 20, '#F4D27A'); k.path('M0,200 Q80,140 200,190 L200,300 L0,300Z', '#3F5826'); k.rect(72, 128, 60, 50, CREAM); k.poly('#B8402F', 62, 132, 102, 96, 142, 132); k.rect(95, 150, 15, 28, '#3F5826'); }],
  ['#94582A', (k) => { k.circle(100, 130, 58, CREAM); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; k.circle(100 + Math.cos(a) * 34, 130 + Math.sin(a) * 34, 13, '#94582A'); } k.circle(100, 130, 8, '#94582A'); k.path('M100,188 Q150,190 184,170 L190,184 Q150,206 100,200Z', CREAM); }],
  ['#4C87A6', (k) => { k.poly(CREAM, 30, 126, 172, 78, 112, 186); k.poly('#B9CED6', 172, 78, 92, 148, 112, 186); k.poly('#8FB0BE', 92, 148, 96, 180, 106, 166); k.line(4, '#CFE2EA', 'M28,200 Q58,214 74,188'); }],
];
export const ATLAS = { cols: 4, rows: 4 };

export function drawAtlas(cellW = 256) {
  const cellH = cellW * 1.5, cv = document.createElement('canvas');
  cv.width = cellW * ATLAS.cols; cv.height = cellH * ATLAS.rows;
  const g = cv.getContext('2d'), k = kit(g);
  MINI.forEach(([bg, art], i) => {
    g.save();
    g.translate((i % ATLAS.cols) * cellW, Math.floor(i / ATLAS.cols) * cellH);
    g.beginPath(); g.rect(0, 0, cellW, cellH); g.clip();
    g.scale(cellW / 200, cellW / 200);
    k.rect(0, 0, 200, 300, bg);
    art(k);
    // Ad yerine iki çizgi: kalabalıkta okunan film adı yok.
    const dark = i === 9;
    g.globalAlpha = .9; k.rect(24, 254, 100 + (i * 37) % 44, 9, dark ? INK : CREAM, 4);
    g.globalAlpha = .5; k.rect(24, 271, 56 + (i * 23) % 40, 6, dark ? INK : CREAM, 3);
    g.restore();
  });
  return cv;
}

function wrap(g, text, max) {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}

/** Seçilen kartın yüzü: uygulamanın kendi kapağı (img), alttaki koyu bantta yapımın adı. */
export function drawPick(cv, img, title) {
  const W = 400, H = 600, g = cv.getContext('2d');
  g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  g.drawImage(img, 0, 0, W, H);
  // İki satıra sığan en büyük punto; 40'ın altına düşecekse üç satır denenir (uzun yerel adlar).
  let size, lines;
  for (const [max, rows, min] of [[46, 2, 36], [34, 3, 22]]) {
    for (size = max; size >= min; size -= 2) { g.font = `600 ${size}px "Playfair Display", Georgia, serif`; lines = wrap(g, title, W - 52); if (lines.length <= rows && lines.every((l) => g.measureText(l).width <= W - 52)) break; }
    if (size >= min) break;
  }
  g.fillStyle = '#FFF8E8'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const lh = size * 1.16, y0 = 523 - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => g.fillText(l, 28, y0 + i * lh));
  return cv;
}
