// Seçilen üç kartın yüzü. Uçan kartlar hazır tek resimden gelir (tools/site/make_atlas.py).
export const ATLAS = 8;                 // resimdeki sütun ve satır sayısı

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
  const top = y0 - lh * 1.9, shade = g.createLinearGradient(0, top, 0, H);      // ad resme karışmasın
  shade.addColorStop(0, 'rgba(14,11,18,0)'); shade.addColorStop(.42, 'rgba(14,11,18,.72)'); shade.addColorStop(1, 'rgba(14,11,18,.92)');
  g.fillStyle = shade; g.fillRect(0, top, W, H - top); g.fillStyle = '#FFF8E8';
  lines.forEach((l, i) => g.fillText(l, 28, y0 + i * lh));
  return cv;
}
