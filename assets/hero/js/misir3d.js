// Mısır'ın üç boyutlu hâli. Logodaki bulut daireleri (design/logo/logo.py, tools/site/misir.js)
// küreye çevrilir, aralarındaki dikişler yumuşatılıp tek bir yüzeye dökülür.
import * as T from '../vendor/three.module.min.js';

export const U = 32;                    // 32 çizim birimi = 1 sahne birimi
export const BOX = 66 / U;              // sayfadaki .spot kutusunun (66 çizim birimi) sahne karşılığı
const CX = 50, CY = 46;                 // çizimin merkezi = modelin başlangıç noktası
const INK = '#16121A';
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

// [x, y, r, z] çizim biriminde. İlk sekizi logonun daireleri; kalanlar arkayı ve çeneyi doldurur.
const LOGO = [[50, 46, 19.76, 0], [50, 27.28, 13, -1], [35.96, 32.48, 11.96, -1.5], [64.04, 32.48, 11.96, -1.5],
  [29.72, 46, 11.96, -1], [70.28, 46, 11.96, -1], [37.52, 57.44, 11.44, 2], [62.48, 57.44, 11.44, 2]];
const DEPTH = [[50, 53, 13.6, 4.6], [50, 35, 14, -13], [40, 50, 12.5, -12], [60, 50, 12.5, -12], [43, 24.5, 7.2, 3], [57.5, 25.5, 7, 4]];
// Küçük kabarıklar: gövde düz kil gibi değil, patlamış mısır gibi dursun. [hangi büyük top, açı (derece), öne/arkaya, r]:
// topun yüzeyinden yalnızca biraz taşarlar, logodaki bulut çizgisi bozulmaz ve yüzün önü boş kalır.
const PUFFS = [[1, 62, .25, 6.2], [1, 128, .35, 6], [1, 95, -.5, 6.5], [2, 118, .3, 6], [2, 168, .1, 5.6], [3, 58, .3, 6], [3, 8, .05, 5.6],
  [4, 152, .35, 5.8], [4, 205, .2, 5.6], [5, 28, .35, 5.8], [5, -25, .2, 5.6], [6, 228, .3, 5.6], [6, 178, .1, 5], [7, -48, .3, 5.6], [7, 2, .1, 5]]
  .map(([n, deg, tilt, r]) => { const [x, y, R, z] = LOGO[n], a = deg * Math.PI / 180, k = R - r + 1.15, c = Math.sqrt(1 - tilt * tilt); return [x + Math.cos(a) * c * k, y - Math.sin(a) * c * k, r, z + tilt * k]; });
const BODY = [...LOGO, ...DEPTH, ...PUFFS].map(([x, y, r, z]) => [x - CX, CY - y, z, r]);

/** Küre yığınının yumuşatılmış uzaklık alanı; `n` verilirse yüzey yönünü de yazar. */
function field(balls, k) {
  return (x, y, z, n) => {
    let s = 0, gx = 0, gy = 0, gz = 0;
    for (const b of balls) {
      const dx = x - b[0], dy = y - b[1], dz = z - b[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
      const w = Math.exp((b[3] - l) / k);
      s += w;
      if (n) { gx += w * dx / l; gy += w * dy / l; gz += w * dz / l; }
    }
    if (n) { const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; n[0] = gx / l; n[1] = gy / l; n[2] = gz / l; }
    return -k * Math.log(s);
  };
}

// Uzun hesap yüz yüz yapılır; arada sayfa kaydırmaya cevap verir.
export const rest = () => new Promise((r) => setTimeout(r, 0));

/** Küp-küre üzerindeki her yönü yüzeye kadar uzatır (yığın merkezden bakınca hep tek katlı). */
async function blobGeometry(F, N, far, { light, crease, under, underY, blush }) {
  const pos = [], nor = [], col = [], idx = [], n = [0, 0, 0], q = Math.PI / 4;
  const cl = new T.Color(light), cc = new T.Color(crease), cu = new T.Color(under), c = new T.Color();
  const axes = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
  for (let f = 0; f < 6; f++) {
    if (N > 20) await rest();
    const [a, b, w] = axes[f % 3], sgn = f < 3 ? 1 : -1, base = pos.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const d = [0, 0, 0];
      d[a] = Math.tan((i / N * 2 - 1) * q) * sgn; d[b] = Math.tan((j / N * 2 - 1) * q); d[w] = sgn;
      const l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l;
      let lo = 0, hi = far;
      for (let s = 0; s < 7; s++) { const m = (lo + hi) / 2; F(d[0] * m, d[1] * m, d[2] * m) < 0 ? lo = m : hi = m; }
      let t = (lo + hi) / 2;
      for (let s = 0; s < 4; s++) { const e = F(d[0] * t, d[1] * t, d[2] * t, n), g = n[0] * d[0] + n[1] * d[1] + n[2] * d[2]; t = Math.min(hi, Math.max(lo, t - e / Math.max(.25, g))); }
      const x = d[0] * t, y = d[1] * t, z = d[2] * t;
      F(x, y, z, n);
      // Dikişlerde ışık azalır: yüzeyden dışarı çıkınca hâlâ başka bir küreye yakınsa orası çukurdur.
      let occ = 0;
      for (const [h, wt] of [[.8, .3], [2.4, .4], [6, .3]]) occ += wt * Math.max(0, h - F(x + n[0] * h, y + n[1] * h, z + n[2] * h)) / h;
      const open = 1 - Math.min(1, occ * 2.1);
      c.copy(cc).lerp(cl, ss(0, .72, open));
      c.lerp(cu, .55 * ss(underY[0], underY[1], n[1]));
      if (blush && z > 0) for (const [bx, by] of blush.at) c.lerp(blush.color, .42 * Math.exp(-(((x - bx) / 4.4) ** 2 + ((y - by) / 3.1) ** 2)));
      pos.push(x / U, y / U, z / U); nor.push(n[0], n[1], n[2]); col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p = base + j * (N + 1) + i, r = p + N + 1;
      idx.push(p, p + 1, r, p + 1, r + 1, r);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** Kenarlarda sarı sinema ışığı: logodaki sarı kenar çizgisinin karşılığı. */
export function rimLight(mat, color, dir, power, amount, bend) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uRim = { value: new T.Color(color).multiplyScalar(amount) };
    s.uniforms.uRimDir = { value: new T.Vector3(...dir).normalize() };
    if (bend) {                         // yüzün üstünden yukarısı bükülür: x sallanma, y kabarma
      s.uniforms.uBend = bend;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 uBend;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float top = smoothstep(.22, .95, position.y), side = smoothstep(.45, .85, abs(position.x)) * (1. - top);
          transformed.x += uBend.x * top * top + uBend.y * side * sign(position.x) * .6; transformed.y += uBend.y * top - abs(uBend.x) * top * .12;`);
    }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRim; uniform vec3 uRimDir;')
      .replace('#include <opaque_fragment>', `float rimV = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), ${power.toFixed(2)});
        outgoingLight += uRim * rimV * smoothstep(-.15, .9, dot(normalize(normal), uRimDir));
        #include <opaque_fragment>`);
  };
  return mat;
}

export function kernelGeometry(rnd, N = 12) {
  const balls = [[0, 0, 0, 5]];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + rnd() * .5, h = (rnd() - .5) * 1.5, r = 3 + rnd() * 1.5, c = Math.sqrt(1 - Math.min(.9, h * h));
    balls.push([Math.cos(a) * c * 4.8, h * 4.6, Math.sin(a) * c * 4.8, r]);
  }
  return blobGeometry(field(balls, .6), N, 14, { light: '#FFF1CF', crease: '#CF954A', under: '#F3DAA8', underY: [-.2, -1] });
}

export async function buildMisir({ detail = 56 } = {}) {
  const F = field(BODY, .62), bend = { value: new T.Vector2(0, 0) };
  const root = new T.Group(), squash = new T.Group(), head = new T.Group(), foot = new T.Group();
  root.add(squash); squash.add(head, foot);

  const bodyMat = rimLight(new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), '#FFC24A', [-.75, .62, .1], 2.4, 1.15, bend);
  head.add(new T.Mesh(await blobGeometry(F, detail, 46, { light: '#FFF4DA', crease: '#D8983F', under: '#EFC97F', underY: [-.3, -1],
    blush: { color: new T.Color('#F08A6E'), at: [[36.2 - CX, CY - 52], [63.8 - CX, CY - 52]] } }), bodyMat));

  // Sarı taban: logodaki yuvarlak köşeli çubuğun döndürülmüş hâli.
  const prof = [new T.Vector2(0, -4.5 / U)];
  for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + Math.PI * i / 14; prof.push(new T.Vector2((12.5 + 4.5 * Math.cos(a)) / U, 4.5 * Math.sin(a) / U)); }
  prof.push(new T.Vector2(0, 4.5 / U));
  const footMesh = new T.Mesh(new T.LatheGeometry(prof, 56), rimLight(new T.MeshStandardMaterial({ color: '#F0B93C', roughness: .42 }), '#FFE08A', [-.75, .5, .1], 2.6, .8));
  footMesh.position.set(0, (CY - 71.6) / U, 0);
  foot.add(footMesh);

  /* ---------- yüz ---------- */
  const n = [0, 0, 0];
  // Işın gövdeyi ıskalarsa (ağız yamasının boş köşeleri) derinlik sıfırda kalır.
  const front = (x, y) => { let z = 34; for (let i = 0; i < 40 && z > 0; i++) z -= F(x - CX, CY - y, z) * .9; z = Math.max(0, z); F(x - CX, CY - y, z, n); return z; };
  const at = (x, y, lift = 0) => { const z = front(x, y); return new T.Vector3((x - CX + n[0] * lift) / U, (CY - y + n[1] * lift) / U, (z + n[2] * lift) / U); };
  const ink = new T.MeshStandardMaterial({ color: INK, roughness: .3 }), white = new T.MeshBasicMaterial({ color: '#fff' });
  const ball = new T.SphereGeometry(1, 28, 20);
  // Göz: siyahın altında kehribar bir yarım ay (kahverengi iris).
  const iris = new T.MeshStandardMaterial({ color: INK, roughness: .2 });
  iris.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEye;')
      .replace('#include <emissivemap_fragment>', `float ir = length(vEye.xy); totalEmissiveRadiance += vec3(.62, .27, .05) * smoothstep(.86, .70, ir) * smoothstep(.34, .60, ir) * smoothstep(.12, -.75, vEye.y) * step(0., vEye.z);`);
  };
  const curve = (pts, w, lift) => {
    const c = new T.QuadraticBezierCurve(...pts.map((p) => new T.Vector2(...p)));
    const line = new T.CatmullRomCurve3(c.getPoints(10).map((p) => at(p.x, p.y, lift)));
    const g = new T.Group(), r = w / 2 / U;
    g.add(new T.Mesh(new T.TubeGeometry(line, 20, r, 10), ink));
    for (const e of [0, 1]) { const m = new T.Mesh(ball, ink); m.scale.setScalar(r); m.position.copy(line.getPoint(e)); g.add(m); }
    return g;
  };
  const pivot = (g, p) => { const o = new T.Group(); o.position.copy(p); g.position.copy(p).negate(); o.add(g); return o; };

  await rest();
  const eyes = [], arcs = [], brows = [];
  for (const x of [41.5, 58.5]) {
    const g = new T.Group(); g.position.copy(at(x, 44.5, .1));
    g.lookAt(g.position.clone().add(new T.Vector3(n[0] * .55, n[1] * .55, 1)));
    const e = new T.Mesh(ball, iris); e.scale.set(4 / U, 4.35 / U, 1.9 / U);
    const h = new T.Mesh(ball, white); h.scale.set(1.3 / U, 1.4 / U, .5 / U); h.position.set(1.25 / U, 1.6 / U, 1.7 / U);
    const h2 = new T.Mesh(ball, white); h2.scale.set(.55 / U, .55 / U, .3 / U); h2.position.set(-1.35 / U, -1.15 / U, 1.74 / U);
    g.add(e, h, h2); head.add(g); eyes.push({ g, home: g.position.clone() });
    const a = pivot(curve([[x - 3.8, 46.2], [x, 40.6], [x + 3.8, 46.2]], 3, .35), at(x, 44.5)); a.visible = false; head.add(a); arcs.push(a);
    const b = pivot(curve([[x - 3.9, 37.6], [x, 35.9], [x + 3.9, 37.6]], 1.55, .3), at(x, 38)); head.add(b); brows.push({ g: b, home: b.position.clone() });
  }

  // Ağız: yüzeye oturan ince bir yama; üstüne sitedeki çizimin aynısı boyanır.
  const PX = 16, MX = 40, MY = 49, MW = 20, MH = 18;
  const mc = document.createElement('canvas'); mc.width = MW * PX; mc.height = MH * PX;
  const mg = mc.getContext('2d'), mtex = new T.CanvasTexture(mc); mtex.colorSpace = T.SRGBColorSpace; mtex.anisotropy = 4;
  const mgeo = new T.PlaneGeometry(1, 1, 22, 20), mp = mgeo.attributes.position, muv = mgeo.attributes.uv;
  for (let i = 0; i < mp.count; i++) { const v = at(MX + muv.getX(i) * MW, MY + (1 - muv.getY(i)) * MH, .12); mp.setXYZ(i, v.x, v.y, v.z); }
  const mouth = new T.Mesh(mgeo, new T.MeshBasicMaterial({ map: mtex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  mouth.frustumCulled = false; head.add(mouth);
  let last = '';
  function drawMouth(smile, open, wob) {
    const key = `${smile.toFixed(2)}|${open.toFixed(2)}|${wob.toFixed(2)}`; if (key === last) return; last = key;
    mg.setTransform(1, 0, 0, 1, 0, 0); mg.clearRect(0, 0, mc.width, mc.height); mg.setTransform(PX, 0, 0, PX, -MX * PX, -MY * PX);
    mg.fillStyle = mg.strokeStyle = INK; mg.lineCap = mg.lineJoin = 'round';
    if (open > .06) {
      const top = mix(53.4, 52, open), b = top + 12.2 * open, hw = mix(6.2, 7.5, open), s = hw - 1.5;
      mg.beginPath(); mg.moveTo(50 - hw, top); mg.quadraticCurveTo(50, top + 1.5, 50 + hw, top); mg.quadraticCurveTo(50 + s, b, 50, b); mg.quadraticCurveTo(50 - s, b, 50 - hw, top); mg.closePath();
      mg.lineWidth = 1.6; mg.stroke(); mg.fill(); mg.save(); mg.clip();
      mg.fillStyle = '#FFF8EC'; mg.beginPath(); mg.roundRect(50 - hw * .62, top - 1.5, hw * 1.24, 1.5 + 2.5 * open + .5, 1.2); mg.fill();
      mg.fillStyle = '#F27A8A'; mg.beginPath(); mg.ellipse(50, b - .5, 5, 3.4 * open, 0, 0, 7); mg.fill(); mg.restore();
    } else {
      mg.lineWidth = 2.5; mg.beginPath();
      for (let i = 0; i <= 20; i++) { const t = i / 20, y = 53.8 + 11.4 * smile * t * (1 - t) + (1 - smile) * 1.6 + wob * 1.5 * Math.sin(t * Math.PI * 4); mg[i ? 'lineTo' : 'moveTo'](43.5 + 13 * t, y); }
      mg.stroke();
    }
    mtex.needsUpdate = true;
  }
  drawMouth(1, 0, 0);

  const footY = (CY - 77) / U;           // tabanın altı: ezilme ve zıplama bu noktadan
  squash.position.y = footY; head.position.y = foot.position.y = -footY;

  return {
    root, footY,
    /** Tüm duruş tek çağrıda: yaw/pitch/roll radyan, lift sahne birimi, stretch -..+ ezilme/uzama. */
    pose({ sway = 0, fluff = 0, yaw = 0, pitch = 0, roll = 0, gx = 0, gy = 0, blink = 0, joy = 0, worry = 0, smile = 1, open = 0, wob = 0, lift = 0, stretch = 0, breath = 0 }) {
      bend.value.set(sway, fluff);
      const sy = 1 + stretch + breath * .012, sx = 1 / Math.sqrt(sy);
      squash.scale.set(sx, sy, sx); squash.position.y = footY + lift;
      head.rotation.set(pitch, yaw, roll); foot.rotation.set(pitch * .25, yaw * .5, roll * .3);
      const shut = Math.max(blink, joy > .5 ? 1 : 0);
      eyes.forEach(({ g, home }) => { g.position.set(home.x + gx * 1.25 / U, home.y + gy * 1.1 / U, home.z); g.scale.y = Math.max(.1, 1 - shut * .92); g.visible = joy <= .5; });
      arcs.forEach((a) => { a.visible = joy > .5; a.scale.y = .4 + .6 * ss(.5, .9, joy); });
      brows.forEach(({ g, home }, i) => { const s = i ? -1 : 1; g.position.y = home.y + (.5 + joy * 1.5 + worry * .6 + gy * .5) / U; g.rotation.z = s * (.13 + worry * .24); });
      drawMouth(smile, open, wob);
    },
  };
}
