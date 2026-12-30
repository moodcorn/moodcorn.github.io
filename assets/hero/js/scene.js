// Sahne: Mısır + film kartlarından girdap. Her şeyin yeri sayfadaki HTML kutularından okunur
// (.spot = Mısır'ın yeri, .slot = seçilen kartın yeri), böylece metin ve sahne her ekranda birbirine uyar.
import * as T from '../vendor/three.module.min.js';
import { ATLAS, drawPick } from './posters.js';
import { BOX, buildMisir, kernelGeometry, mix, rimLight, ss, rest } from './misir3d.js';

const DIST = 12, FOV = 32, CW = .62, CH = .93, BG = '#0F0F13', TAU = Math.PI * 2;
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function roundedRect(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
function cardUv(g) {
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CW + .5, p.getY(i) / CH + .5);
  return g;
}

export async function createScene({ canvas, cards, small, atlas }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.setClearColor(BG);
  const scene = new T.Scene(); scene.fog = new T.Fog(BG, 11.5, 25);
  const camera = new T.PerspectiveCamera(FOV, 1, .5, 60); camera.position.z = DIST;
  const rnd = rng(20261218);

  scene.add(new T.HemisphereLight('#D9DCF6', '#8A6238', 1.35));
  const key = new T.DirectionalLight('#FFF1DC', 3.1); key.position.set(4.5, 6, 8); scene.add(key);
  const left = new T.DirectionalLight('#FFC86A', 1.1); left.position.set(-7, 5, 1.5); scene.add(left);

  /* ---------- zemin: sıcak ışık halesi + projektör huzmesi (tek dörtgen, titrek gren bantlaşmayı önler) ---------- */
  const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: { uC: { value: new T.Vector2(.5, .5) }, uR: { value: .5 }, uA: { value: 1 }, uBeam: { value: 1 }, uAsp: { value: 1 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 v; uniform vec2 uC; uniform float uR, uA, uBeam, uAsp, uT;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 q = (v - uC) * vec2(uAsp, 1.);
        vec3 c = vec3(.0588, .0588, .0745);
        float d = length(q) / uR;
        c += vec3(.190, .122, .030) * exp(-d * d * 2.3) * uA;
        c += vec3(.006, .006, .026) * exp(-dot(q, q) * 1.4) * uA;
        vec2 src = vec2(uC.x * uAsp + .62, 1.22), tgt = vec2(uC.x * uAsp, uC.y - uR * .55), p = v * vec2(uAsp, 1.);
        vec2 ax = normalize(tgt - src); float t = dot(p - src, ax), w = abs(dot(p - src, vec2(-ax.y, ax.x)));
        float len = length(tgt - src), cone = .03 + t * uR * .72 / len;
        float beam = smoothstep(cone, cone * .25, w) * smoothstep(0., .25, t) * (1. - smoothstep(len * .72, len * 1.06, t));
        c += vec3(.150, .112, .046) * beam * uBeam * (.94 + .06 * sin(uT * 1.7) * sin(uT * 2.9));
        c += (hash(gl_FragCoord.xy + fract(uT)) - .5) / 160.;
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  back.frustumCulled = false; back.renderOrder = -10; scene.add(back);

  /* ---------- Mısır ---------- */
  await rest();
  const misir = await buildMisir({ detail: small ? 38 : 56 }); scene.add(misir.root);
  const pool = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms: { uA: { value: 1 }, uS: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 v; uniform float uA, uS;
      void main(){ float r = length(v); float light = pow(max(0., 1. - r), 1.6) * .42; float sh = (1. - smoothstep(.12, .46 * mix(.75, 1., uS), r)) * uS;
        vec3 c = vec3(.98, .74, .34) * light * (1. - sh * .95); gl_FragColor = vec4(c, max(light * .5, sh * .72)) * uA; }`,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true,
  }));
  pool.renderOrder = -5; scene.add(pool);

  /* ---------- kalabalık ---------- */
  const N = small ? 190 : 430;
  await rest();
  const tex = new T.Texture(atlas); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = small ? 2 : 4; tex.needsUpdate = true;
  const cardGeo = cardUv(new T.ShapeGeometry(roundedRect(CW, CH, .045), 4));
  const cell = new Float32Array(N * 2), fade = new Float32Array(N);
  const card = [];
  for (let i = 0; i < N; i++) {
    const m = Math.floor(rnd() * ATLAS * ATLAS); cell[i * 2] = m % ATLAS; cell[i * 2 + 1] = ATLAS - 1 - Math.floor(m / ATLAS);
    card.push(seed(i / N));
  }
  function seed(order) {
    const b = rnd();
    return { order, a: rnd() * TAU, b, y: rnd() * 2 - 1, y2: rnd() * 2 - 1, v: mix(1.35, .62, b) * mix(.85, 1.15, rnd()), tx: rnd() * TAU, ty: rnd() * TAU, sp: mix(.3, .9, rnd()), d: rnd(), pos: new T.Vector3(), q: new T.Quaternion() };
  }
  // Duvardaki yerler karışık dağıtılır; yan yana aynı resim denk gelmesin diye sıra tohumludur.
  const order = card.map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  cardGeo.setAttribute('aCell', new T.InstancedBufferAttribute(cell, 2));
  const fadeAttr = new T.InstancedBufferAttribute(fade, 1); fadeAttr.setUsage(T.DynamicDrawUsage); cardGeo.setAttribute('aFade', fadeAttr);
  const crowdMat = new T.MeshLambertMaterial({ map: tex, side: T.DoubleSide, emissive: '#fff', emissiveMap: tex, emissiveIntensity: small ? .85 : .6 });
  crowdMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aCell; attribute float aFade; varying float vFade; varying vec2 vCard;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv = (uv * .985 + .0075 + aCell) / ${ATLAS.toFixed(1)}; vEmissiveMapUv = vMapUv; vFade = aFade; vCard = uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vFade; varying vec2 vCard;
// Kenarda ince ışık çizgisi; arkası dönük kart daha koyu.
float edgeOf(float a, float b) { vec2 e = min(vCard, 1. - vCard) * vec2(1., 1.5); return 1. - smoothstep(a, b, min(e.x, e.y)); }`)
      .replace('#include <map_fragment>', '#include <map_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb *= .6;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (!gl_FrontFacing) totalEmissiveRadiance *= .55;\ntotalEmissiveRadiance += vec3(1., .9, .7) * edgeOf(.0, .022) * .2;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, vFade);');
  };
  const crowd = new T.InstancedMesh(cardGeo, crowdMat, N); crowd.frustumCulled = false; crowd.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(crowd);

  /* ---------- üç seçim ---------- */
  await rest();
  const slab = cardUv(new T.ExtrudeGeometry(roundedRect(CW, CH, .045), { depth: .022, bevelEnabled: false, curveSegments: 6 })); slab.translate(0, 0, -.011);
  const edge = new T.MeshStandardMaterial({ color: '#E9D9B0', roughness: .7 });
  const picks = cards.map(({ img, title }, i) => {
    const cv = document.createElement('canvas'); cv.width = small ? 400 : 600; cv.height = cv.width * 1.5; drawPick(cv, img, title);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
    const face = new T.MeshStandardMaterial({ map: t, roughness: .6, emissive: '#fff', emissiveMap: t, emissiveIntensity: .3 });
    const mesh = new T.Mesh(slab, [face, edge]); scene.add(mesh);
    return Object.assign(seed(0), { mesh, b: .12 + i * .1, a: [.5, 2.5, 4.4][i], y: [.2, -.5, .1][i], v: 1 });
  });

  /* ---------- patlamış mısır taneleri ---------- */
  await rest();
  const KN = small ? 12 : 24;
  const pop = new T.InstancedMesh(await kernelGeometry(rnd, small ? 9 : 12), rimLight(new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), '#FFC24A', [-.7, .6, .1], 2.2, .9), KN);
  pop.frustumCulled = false; pop.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(pop);
  const kern = Array.from({ length: KN }, (_, i) => ({ ...seed(i / KN), s: mix(.42, .95, rnd()), vx: (rnd() * 2 - 1), vy: mix(.75, 1.25, rnd()), vz: rnd() * 1.4 - .3 }));

  await rest();

  /* ---------- projektör ışığında uçuşan tozlar ---------- */
  const DN = small ? 26 : 60, dust = new Float32Array(DN * 3), dseed = new Float32Array(DN);
  for (let i = 0; i < DN; i++) { dust.set([rnd() * 2 - 1, rnd() * 2 - 1, mix(-3, 3.5, rnd())], i * 3); dseed[i] = rnd(); }
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dust, 3)); dustGeo.setAttribute('aSeed', new T.BufferAttribute(dseed, 1));
  const motes = new T.Points(dustGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending,
    uniforms: { uT: { value: 0 }, uBox: { value: new T.Vector2(1, 1) }, uPx: { value: 1 }, uA: { value: 1 } },
    vertexShader: `attribute float aSeed; uniform float uT, uPx; uniform vec2 uBox; varying float vA;
      void main(){
        vec3 p = position; float t = uT * (.02 + aSeed * .035);
        p.x = (fract(p.x * .5 + .5 + t * .6 + sin(uT * .23 + aSeed * 40.) * .02) * 2. - 1.) * uBox.x; p.y = (fract(p.y * .5 + .5 + t) * 2. - 1.) * uBox.y;
        vA = (.35 + .65 * pow(.5 + .5 * sin(uT * (.5 + aSeed) + aSeed * 60.), 2.)) * (.4 + .6 * aSeed);
        vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = uPx * (1.6 + aSeed * 5.) * 9. / -m.z;
      }`,
    fragmentShader: 'varying float vA; uniform float uA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .80, .45) * pow(max(0., 1. - r), 2.) * vA * uA * .75, 1.); }',
  }));
  motes.frustumCulled = false; motes.renderOrder = 5; scene.add(motes);

  /* ---------- yerleşim ---------- */
  let narrow = 1, W = 1, H = 1, VW = 1, VH = 1, spots = [], slots = [], wall = { cols: 1, rows: 1, held: [0, 1, 2] };
  const half = Math.tan(FOV * Math.PI / 360);
  const px = (x, y, z) => { const k = (DIST - z) / DIST; return [(x / W - .5) * VW * k, (.5 - y / H) * VH * k]; };
  function layout(w, h, dpr, sp, sl) {
    W = w; H = h; VH = 2 * DIST * half; VW = VH * w / h; narrow = clamp(VW / 8, .5, 1);   // dik ekranda girdap da daralır
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    spots = sp.map((s) => { const [x, y] = px(s.x, s.y, 0); return { x, y, m: s.s / H * VH / BOX }; });
    slots = sl.map((s) => { const [x, y] = px(s.x, s.y, 1); return { x, y, k: s.w / W * VW * (DIST - 1) / DIST / CW }; });
    const ww = VW * (DIST + 9) / DIST; wall = { cols: Math.ceil(ww / .8) + 3, rows: 1 };
    wall.rows = clamp(Math.floor(N / wall.cols), 1, 13);
    // Üç seçim duvarda da gerçek birer gözde durur; öne gelince yerleri boş kalır.
    wall.held = [[.16, -.9], [.28, .2], [.36, -1.9]].map(([fx, y]) => clamp(Math.round(y / 1.1 + (wall.rows - 1) / 2), 0, wall.rows - 1) * wall.cols + clamp(Math.round(fx * ww / .8 + (wall.cols - 1) / 2), 0, wall.cols - 1));
    back.material.uniforms.uAsp.value = w / h;
    motes.material.uniforms.uBox.value.set(VW * .62, VH * .62); motes.material.uniforms.uPx.value = dpr * clamp(h / 800, .8, 1.3);
  }

  /* ---------- kare ---------- */
  const M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), S = new T.Vector3(), E = new T.Euler(), tilt = new T.Quaternion(), C = new T.Vector3();
  const st = { sway: 0, swayV: 0, hopV: 0, lastLift: 0, mx: 0, my: 0, t: 0, phase: 0, lastP: 0, yaw: 0, pitch: 0, gx: 0, gy: 0, hop: 99, hops: 0, burst: 99, armed: true, idleHop: 0, joy: 0, camX: 0, camY: 0, limit: 1 };
  const STOPS = [[.115, .25], [.41, .50], [.625, .70], [.855, .925]];
  function hop(n = 1) { if (st.hop < st.hops * .5) return; st.hop = 0; st.hops = n; }

  /** Mısır'ın yüzü hep açık: önünden geçenler sakinken çenenin altına, girdapta kenara itilir. `half` nesnenin yarı boyu. */
  function clear(v, e, m, half) {
    if (v.z <= -.3) return;
    const k = (DIST - v.z) / DIST, cx = st.mx * k, cy = st.my * k, front = ss(-.3, .5, v.z), dx = v.x - cx, dy = v.y - cy;
    const low = cy - m * .82 * k - half, side = 1 - ss(m * .9, m * 1.35, Math.abs(dx));
    if (v.y > low) v.y = mix(v.y, low, front * side * (1 - e));
    const gap = m * 1.12 * k + half, l = Math.hypot(dx, dy) || .01;
    if (l < gap) { const s = ss(0, .4, e), f = mix(1, gap / l, s * front); v.x = cx + dx * f; v.y = mix(v.y, cy + dy * f, s); }
  }

  function swirl(c, e, m, size) {
    const a = c.a + st.phase * c.v;
    const r = mix(m * (1.55 + 2.0 * c.b), (2.0 + 6.4 * c.b) * mix(.72, 1, size), e);
    c.pos.set(Math.cos(a) * r * mix(1, narrow, e), mix(c.y * .42 * m, c.y2 * 4.1 + Math.sin(a * 1.3) * .5, e), Math.sin(a) * r).applyQuaternion(tilt).add(C);
    clear(c.pos, e, m, (.5 + .45 * c.d) * size);
    const wob = mix(.32, .8, e);
    E.set(Math.sin(st.t * c.sp + c.tx) * wob, Math.PI / 2 - a + Math.sin(st.t * c.sp * .8 + c.ty) * wob, Math.sin(st.t * c.sp * .6 + c.tx * 2) * wob * .6);
    c.q.setFromEuler(E).premultiply(tilt);
  }

  /** Duvardaki bir gözün yeri (P) ve yönü (E): hafif içbükey, satırlar çok yavaş kayar. */
  function shelf(col, row, t) {
    const x = (col - (wall.cols - 1) / 2) * .8 + Math.sin(t * .12 + row * 1.7) * .22 + (row % 2) * .4;
    P.set(x, (row - (wall.rows - 1) / 2) * 1.1, -9 + x * x * .022); E.set(0, -x * .045, 0);
  }

  function frame(dt, p, ptr) {
    st.t += dt; const t = st.t;
    const g = STOPS.map(([a, b]) => ss(a, b, p));
    const s = spots.reduce((o, n, i) => i ? { x: mix(o.x, n.x, g[i - 1]), y: mix(o.y, n.y, g[i - 1]), m: mix(o.m, n.m, g[i - 1]) } : { ...n }, spots[0]);
    const energy = ss(.12, .26, p) * (1 - ss(.40, .50, p)), still = ss(.42, .56, p);
    const dp = clamp(p - st.lastP, -.05, .05); st.lastP = p;
    st.phase += dt * mix(.11, 1.15, energy) * (1 - still * .9) + dp * 7 * (1 - still);
    const size = clamp(VW / 11, .56, 1);

    /* tetik: kartlar yerine otururken sevinç */
    if (p > .735 && p < .9) { if (st.armed) { st.armed = false; st.hop = 0; st.hops = 3; st.burst = 0; st.idleHop = 4.2; } } else if (p < .66 || p > .93) st.armed = true;
    st.hop += dt; st.burst += dt;
    if (g[2] > .9 && (st.idleHop -= dt) < 0) { hop(1); st.idleHop = 3.6; }

    /* Mısır */
    let lift = 0, stretch = 0; const HT = .5;
    if (st.hop < st.hops * HT + .22) {
      const n = Math.floor(st.hop / HT), u = st.hop / HT - n;
      if (n < st.hops) { const h = .62 * Math.pow(.72, n); lift = h * 4 * u * (1 - u); stretch = .13 * Math.abs(1 - 2 * u) - .16 * (1 - ss(0, .16, Math.min(u, 1 - u))); }
      else stretch = -.1 * Math.sin(Math.PI * ss(0, .22, st.hop - st.hops * HT));
    }
    const joyT = (g[2] > .5 && g[3] < .6 && st.burst < 2.3) || st.hop < st.hops * HT ? 1 : 0;
    st.joy += (joyT - st.joy) * (1 - Math.exp(-dt * 16));
    // Bakış: önce imleç/parmak; girdapta geçen kartları izler; cümle yazılırken yazıya, sonra kartlara bakar.
    const idleX = Math.sin(t * .43) * .5 + Math.sin(t * .91) * .25, idleY = Math.sin(t * .37 + 1) * .3;
    let lx = mix(idleX * .7 - .18, clamp((ptr.x - (s.x / VW + .5)) * 2.6, -1, 1), ptr.on), ly = mix(idleY, clamp((.5 - s.y / VH - ptr.y) * 2.6, -1, 1), ptr.on);
    lx = mix(lx, Math.sin(st.phase * 1.6) * .95, energy); ly = mix(ly, Math.cos(st.phase * 1.1) * .45, energy);
    const ask = ss(.44, .49, p) * (1 - ss(.60, .65, p)), pick = g[2] * (1 - g[3]);
    lx = mix(lx, mix(-.55, .55, ptr.read) , ask * .9); ly = mix(ly, .95, ask * .9);
    if (slots.length) { const dx = slots[1].x - s.x, dy = slots[1].y - s.y; lx = mix(lx, clamp(dx * .3, -.9, .9), pick * .75); ly = mix(ly, clamp(dy * .3, -.5, .8), pick * .75); }
    const ease = 1 - Math.exp(-dt * 6.5), fast = 1 - Math.exp(-dt * 13);
    st.yaw += (lx * .46 - st.yaw) * ease; st.pitch += (-ly * .26 - st.pitch) * ease; st.gx += (lx - st.gx) * fast; st.gy += (ly - st.gy) * fast;
    const bt = (t + 1.1) % 3.4, b2 = t % 13.6 < 3.4 ? ss(.28, .34, bt) * (1 - ss(.36, .44, bt)) : 0, blink = Math.max(ss(0, .06, bt) * (1 - ss(.08, .17, bt)), b2);
    misir.root.position.set(s.x, s.y + Math.sin(t * .9) * .035 * energy, 0); misir.root.scale.setScalar(s.m);
    // Tepesindeki kabarıklar geriden gelir: baş dönünce ve zıplayınca yay gibi sallanır.
    const pull = clamp((lx * .46 - st.yaw) * 1.1, -.5, .5), rise = clamp((lift - st.lastLift) / Math.max(dt, .004) * -.045, -.16, .16); st.lastLift = lift;
    st.swayV += ((-pull * .55 - st.sway) * 130 - st.swayV * 9) * dt; st.sway += st.swayV * dt; st.hopV += (rise - st.hopV) * (1 - Math.exp(-dt * 18));
    misir.pose({ sway: st.sway, fluff: st.hopV, yaw: st.yaw + Math.sin(st.phase * .9) * .12 * energy, pitch: st.pitch, roll: Math.sin(t * 1.9) * .075 * energy + Math.sin(t * .6) * .012, gx: st.gx, gy: st.gy, blink, joy: st.joy,
      worry: energy, smile: mix(1, -.25, energy), open: Math.max(st.joy, .52 * (1 - ss(.02, .10, p)), .6 * g[3]) * (1 - energy), wob: energy * .9, lift, stretch, breath: Math.sin(t * 2.1) });
    pool.position.set(s.x, s.y + misir.footY * s.m + .02, -.3); pool.scale.set(s.m * 2.5, s.m * .62, 1);
    pool.material.uniforms.uA.value = 1 - energy; pool.material.uniforms.uS.value = 1 - clamp(lift * 1.3, 0, .75);

    /* girdap -> düzenli duvar */
    st.mx = s.x; st.my = s.y;
    C.set(mix(s.x, 0, energy), mix(s.y - .12 * s.m, 0, energy), 0);
    E.set(mix(.50, .16, energy), 0, mix(-.17, -.06, energy)); tilt.setFromEuler(E);
    const shown = mix(small ? .42 : .44, 1, ss(.10, .26, p)), quiet = ss(.60, .72, p);
    for (let i = 0; i < N; i++) {
      const c = card[i]; swirl(c, energy, s.m, size);
      const w = ss(0, 1, clamp(still * 1.55 - c.d * .55, 0, 1)), o = order[i];
      let k = size * mix(.78, 1, energy) * ss(0, .05, shown - c.order) * ss(1.6, 3.6, DIST - c.pos.z) * st_limit(i), f = 0;
      if (w > 0) {
        const col = o % wall.cols, row = Math.floor(o / wall.cols), on = row < wall.rows ? 1 : 0;
        shelf(col, row, t); c.pos.lerp(P, w); c.pos.y += Math.sin(Math.PI * w) * .8 * (c.y > 0 ? 1 : -1);
        c.q.slerp(Q2.setFromEuler(E), w);
        k = mix(k, wall.held.includes(o) ? 0 : on, w); f = w * mix(.44, .74, quiet);
      }
      fade[i] = f; S.setScalar(k); M.compose(c.pos, c.q, S); crowd.setMatrixAt(i, M);
    }
    crowd.instanceMatrix.needsUpdate = true; fadeAttr.needsUpdate = true;

    /* üç seçim: girdap -> duvar -> sayfadaki yerleri -> Mısır'ın arkasında yelpaze */
    picks.forEach((c, i) => {
      swirl(c, energy, s.m, size);
      let k = size * mix(.86, 1.05, energy);
      const w = ss(0, 1, clamp(still * 1.3 - i * .12, 0, 1));
      if (w > 0) { const o = wall.held[i]; shelf(o % wall.cols, Math.floor(o / wall.cols), t); P.z += .05; c.pos.lerp(P, w); c.q.slerp(Q2.setFromEuler(E), w); k = mix(k, 1, w); }
      const u = ss(.645 + i * .022, .742 + i * .022, p), v = g[3];
      if (u > 0 && slots[i]) {
        P.set(slots[i].x, slots[i].y + Math.sin(t * 1.1 + i * 1.3) * .03, 1); c.pos.lerp(P, u); c.pos.z += Math.sin(Math.PI * u) * 1.6;
        E.set(-ptr.ty * .10 + Math.sin(t * .8 + i) * .02, (1 - u) * -TAU + ptr.tx * .16 + Math.sin(t * .7 + i * 2) * .03, 0); c.q.slerp(Q2.setFromEuler(E), ss(0, .25, u)); k = mix(k, slots[i].k, u);
      }
      if (v > 0) {
        const o = [-1, 0, 1][i]; P.set(s.x + o * 1.16 * s.m, s.y + (1.70 - Math.abs(o) * .30) * s.m, -.9 + Math.abs(o) * .06); c.pos.lerp(P, v);
        E.set(0, 0, -o * .27 + Math.sin(t * .9 + i) * .012); c.q.slerp(Q2.setFromEuler(E), v); k = mix(k, 1.5 * s.m, v);
      }
      c.mesh.position.copy(c.pos); c.mesh.quaternion.copy(c.q); c.mesh.scale.setScalar(k);
    });

    /* taneler: girdapla döner, sevinçte Mısır'dan fışkırır */
    const burst = st.burst;
    for (let i = 0; i < KN; i++) {
      const c = kern[i], a = c.a + st.phase * .8 * c.v + t * .05, r = mix(s.m * (1.25 + mix(1.5, .15, pick) * c.b), 1.8 + 4.5 * c.b, energy);
      c.pos.set(Math.cos(a) * r * mix(1, narrow, energy), mix(c.y * 1.15 * s.m, c.y2 * 3.6, energy), Math.sin(a) * r * .8).add(C); clear(c.pos, energy, s.m, .1 + .75 * c.d * s.m);
      let k = s.m * .34 * c.s * mix(1, .85, energy);
      if (burst < 3.2) {
        const h = burst, back2 = ss(1.5, 3.1, h); P.set(s.x + c.vx * 2.3 * s.m * h, s.y + .5 * s.m + (c.vy * 4.6 * h - 4.4 * h * h) * Math.min(1.1, s.m * 1.1), .4 + c.vz * h);
        if (h < 1.5) { c.pos.copy(P); k *= ss(0, .12, h) * (1 - ss(1.15, 1.5, h)); } else k *= back2;
      }
      E.set(t * c.sp + c.tx + (burst < 1.5 ? burst * 5 : 0), t * c.sp * .7 + c.ty, 0); Q.setFromEuler(E); S.setScalar(k); M.compose(c.pos, Q, S); pop.setMatrixAt(i, M);
    }
    pop.instanceMatrix.needsUpdate = true;

    /* kamera ve ışık */
    st.camX += (ptr.tx * .38 - st.camX) * ease; st.camY += (ptr.ty * -.22 - st.camY) * ease;
    camera.position.set(st.camX, st.camY, DIST); camera.lookAt(0, 0, 0);
    const u = back.material.uniforms; u.uC.value.set(s.x / VW + .5, s.y / VH + .5); u.uR.value = mix(.52, .62, energy) * clamp(s.m / 1.4, .7, 1.1); u.uA.value = mix(1, .62, energy); u.uBeam.value = 1 - energy * .85; u.uT.value = t % 60;
    motes.material.uniforms.uT.value = t; motes.material.uniforms.uA.value = mix(1, .35, energy);
    renderer.render(scene, camera);
  }
  const st_limit = (i) => i < N * st.limit ? 1 : 0;

  return {
    layout, frame, hop,
    misirAt: () => ({ x: (misir.root.position.x / VW + .5) * W, y: (.5 - misir.root.position.y / VH) * H, r: misir.root.scale.x * BOX / 2 / VH * H }),
    setLimit(v) { st.limit = v; },
    resize(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    ready: () => renderer.compileAsync(scene, camera),
    info: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs.length, cards: Math.round(N * st.limit), dpr: renderer.getPixelRatio(), gpu: gpuName(renderer.getContext()) }),
    dispose() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}
function gpuName(gl) { const e = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); }
