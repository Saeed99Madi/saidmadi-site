/* oxlint-disable */
// @ts-nocheck
/**
 * "Digital Painting": a bouquet of sunflowers drawn entirely from letters.
 *
 * Every pixel is a tiny letter placed on a 3D surface and drawn as a WebGL point sprite. Static
 * letters are animated on the GPU (origin -> mid -> target); the butterfly, its word trail and the
 * opening trail are rebuilt every frame. Ported from a standalone page into a function that mounts
 * itself into `host` and returns a stop() cleanup, so it can live inside the React site (whose CSP
 * forbids inline scripts).
 *
 * The vocabulary is in WORDS below. Lowercase a-z only: the letter atlas has no other glyphs.
 */
export function startBouquet(host: HTMLElement, opts: { fixed?: number | null } = {}): () => void {
let raf = 0, running = true, visible = true;
// Every pixel of the scene is a tiny letter placed on a 3D surface.
// Static letters are animated on the GPU (origin -> mid -> target); the
// butterfly, its word trail and the opening comet are rebuilt every frame.

const DURATION = 15;
const SP = 0.024;                 // spacing between letters (world units)
const STAGE_W = 3.8, STAGE_H = 4.2, CY = 0.118;
// ---- vocabulary (edit freely; lowercase a-z only, the letter atlas has no other glyphs) --------------------------
// Every letter printed on petals, paper and ribbon, and every loose word (opening trail, butterfly trail, background), comes from here.
const WORDS = ["faith", "emerald", "diamond", "gold", "ruby", "sapphire", "pearl", "topaz", "amber", "jade", "opal", "millions", "dollars",
               "fortune", "treasure", "blessing", "love", "hope", "grace", "royal", "eternal", "precious", "radiant", "crown", "wealth", "joy"];
const TINT = { gold: [255, 215, 60], emerald: [60, 220, 130], diamond: [235, 246, 255], ruby: [255, 90, 110], sapphire: [100, 140, 255], pearl: [250, 240, 235],
  topaz: [255, 196, 80], amber: [255, 170, 40], jade: [70, 215, 160], opal: [200, 225, 255], crown: [255, 215, 60], royal: [150, 120, 255], love: [255, 120, 150] };
const STREAM = WORDS.join("");

// ---- helpers ------------------------------------------------------------------
let seed = 11;
const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + (b - a) * rand();
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const GOLDEN = 2.39996;
let tok = 0;
const nextCh = () => STREAM.charCodeAt(tok++ % STREAM.length) - 97;

// ---- point store ----------------------------------------------------------------
const S_ = { org: [], mid: [], tgt: [], nrm: [], col: [], tm: [], gl: [] };
// p: target, n: normal, c: [r,g,b] 0-255, o: {tA,tB,tC,die,org,mid,size,ao}
function push(p, n, c, o) {
  const org = o.org || p, mid = o.mid || org, tA = o.tA, tB = o.mid ? o.tB : tA, tC = o.tC;
  S_.org.push(org[0], org[1], org[2]); S_.mid.push(mid[0], mid[1], mid[2]); S_.tgt.push(p[0], p[1], p[2]);
  S_.nrm.push(n[0], n[1], n[2]);
  const j = o.ao === undefined ? 1 : o.ao;
  S_.col.push(c[0] / 255 * j, c[1] / 255 * j, c[2] / 255 * j);
  S_.tm.push(tA, tB, tC, o.die || 9999);
  S_.gl.push(o.g === undefined ? nextCh() : o.g, o.size || 1, 1, o.dk === undefined ? 1 : o.dk);
}
const jit = (c, a = 0.1) => { const k = 1 + rr(-a, a); return [c[0] * k, c[1] * k, c[2] * k]; };

// ---- sunflower: seed disc, then two layers of thin petal rows ---------------------
function sunflower(c, facing, R, b) {
  const f = norm(facing), ref = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(ref, f)), v = cross(f, u);
  const at = (a, bb, h) => [c[0] + u[0] * a + v[0] * bb + f[0] * h, c[1] + u[1] * a + v[1] * bb + f[1] * h, c[2] + u[2] * a + v[2] * bb + f[2] * h];
  const rd = R * 0.46, rot = rand() * 6.28;
  const nd = Math.round(Math.PI * rd * rd / (SP * SP * 0.85));
  for (let i = 0; i < nd; i++) {
    const k = Math.sqrt((i + 0.5) / nd), r = rd * k, th = i * GOLDEN + rot, cs = Math.cos(th), sn = Math.sin(th);
    const h = R * (0.04 + 0.1 * (1 - k * k));
    const n = norm([f[0] + (u[0] * cs + v[0] * sn) * k * 0.7, f[1] + (u[1] * cs + v[1] * sn) * k * 0.7, f[2] + (u[2] * cs + v[2] * sn) * k * 0.7]);
    const col = k > 0.86 ? jit([150, 80, 34], 0.15) : (rand() < 0.14 ? jit([110, 60, 30], 0.2) : jit([72, 32, 16], 0.2));
    push(at(r * cs, r * sn, h), n, col, { tA: b, tC: b + 0.18, org: c, size: 0.9, ao: 0.55 + 0.45 * k });
  }
  const nb = Math.round(Math.PI * R * R / (SP * SP * 2.2));          // dark olive shadow layer behind the petals
  for (let i = 0; i < nb; i++) {
    const k = Math.sqrt((i + 0.5) / nb), r = R * 0.97 * k, th = i * GOLDEN;
    push(at(r * Math.cos(th), r * Math.sin(th), -0.1 * R), f, jit([60, 50, 8], 0.15),
      { tA: b + 0.05, tC: b + 0.3, org: c, size: 0.95, ao: 0.6 });
  }
  const H = (t) => R * (0.10 * Math.sin(Math.PI * t * 0.8) - 0.30 * t * t * t);
  const layers = [{ n: 46, off: 0, len: 1, dz: 0, dark: 1, under: 0 }, { n: 46, off: 0.5, len: 0.86, dz: -0.07 * R, dark: 0.55, under: 1 }];
  for (const L of layers) {
    for (let k = 0; k < L.n; k++) {
      const phi = (k + L.off + rr(-0.12, 0.12)) / L.n * Math.PI * 2 + rot * 0.1, cp = Math.cos(phi), sp = Math.sin(phi);
      const len = (R - rd * 0.9) * L.len * rr(0.95, 1.06), nl = Math.ceil(len / (SP * 0.95));
      const shade = 0.88 + rand() * 0.24, bend = rr(-1, 1) * 0.05 * R;
      for (const j of [-0.5, 0.5]) {
        for (let i = 0; i < nl; i++) {
          const t = (i + 0.5) / nl, wmax = 0.03 * (R / 0.42) * Math.sin(Math.PI * Math.pow(t, 0.55));
          const wide = wmax > SP * 0.62;
          if (!wide && j > 0) continue;
          const jj = wide ? j : 0;
          const r = rd * 0.9 + len * t, s = jj * SP * 0.95 + bend * t * t;
          const h = H(t) + L.dz, dh = (H(Math.min(1, t + 0.02)) - H(Math.max(0, t - 0.02))) / (0.04 * len);
          const p = at(r * cp - s * sp, r * sp + s * cp, h);
          const n = norm([f[0] - dh * (u[0] * cp + v[0] * sp), f[1] - dh * (u[1] * cp + v[1] * sp), f[2] - dh * (u[2] * cp + v[2] * sp)]);
          let col = t < 0.5 ? mix3([140, 108, 30], [186, 166, 44], t / 0.5) : mix3([186, 166, 44], [212, 204, 68], (t - 0.5) / 0.5);
          if (L.under) col = mix3([96, 88, 14], [150, 140, 30], t);
          const edge = wide ? (j < 0 ? 0.9 : 1.08) : 1.1;
          const tA = b + 0.13 + t * 0.10 + rand() * 0.04;
          push(p, n, jit(col, 0.06), { tA, tC: tA + 0.32, org: add3(c, [f[0] * 0.03 + (u[0] * cp + v[0] * sp) * rd * 0.7, f[1] * 0.03 + (u[1] * cp + v[1] * sp) * rd * 0.7, f[2] * 0.03 + (u[2] * cp + v[2] * sp) * rd * 0.7]),
            size: 0.95, ao: 1.0 * L.dark * shade * edge * (0.85 + 0.2 * t) });
        }
      }
    }
  }
}

// ---- paper wrap: ridged cup, open at the front, grows up from a ring ----------------
const PROF = [[-1.86, .34], [-1.7, .35], [-1.45, .32], [-1.2, .27], [-1.0, .22], [-0.9, .21], [-0.77, .30], [-0.58, .53], [-0.38, .70], [-0.18, .85], [0.0, .98], [0.19, 1.09], [0.3, 1.12]];
const crom = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
const curve = [];   // {y, r, arc}
(function () {
  const n = PROF.length; let arc = 0, last = null;
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 40; k++) {
    const t = k / 40, g = j => PROF[clamp(i + j, 0, n - 1)];
    const y = crom(g(-1)[0], g(0)[0], g(1)[0], g(2)[0], t), r = crom(g(-1)[1], g(0)[1], g(1)[1], g(2)[1], t);
    if (last) arc += Math.hypot(y - last.y, r - last.r);
    last = { y, r, arc }; curve.push(last);
  }
})();
const ARC = curve[curve.length - 1].arc;
function curveAt(a) {
  let i = 0; while (i < curve.length - 2 && curve[i + 1].arc < a) i++;
  const A = curve[i], B = curve[i + 1], t = (a - A.arc) / Math.max(1e-6, B.arc - A.arc);
  return { y: lerp(A.y, B.y, t), r: lerp(A.r, B.r, t), dy: B.y - A.y, dr: B.r - A.r };
}
const KRIDGE = 24;
function wrap() {
  const STEP = SP * 1.08;
  let ring = 0;
  for (let a = 0; a < ARC; a += STEP, ring++) {
    const s = curveAt(a), nc = Math.max(8, Math.ceil(2 * Math.PI * s.r * 1.08 / STEP));
    const sh = (s.y + 1.86) / 2.56;
    const A = lerp(0.10, 0.05, smooth(-1.0, -0.2, s.y));
    const len = Math.hypot(s.dr, s.dy), nr = s.dy / len, ny = -s.dr / len;
    for (let c = 0; c < nc; c++) {
      const th = (c + (ring % 2) * 0.5 + rr(-0.2, 0.2)) / nc * Math.PI * 2, sn = Math.sin(th), cs = Math.cos(th);
      // collar: low V at the front, high at the sides, highest behind the flowers
      if (s.y > 0.22) continue;
      const thick = 0.3 + 0.9 * (1 - smooth(-0.8, -0.4, s.y));   // paper fingers: only the outer band of the cone, open in the middle
      const inner = Math.abs(sn) * s.r < s.r - thick;
      if (inner && !(sh > 0.35 && s.y < 0.15)) continue;
      const ph = KRIDGE * th + 0.5 * Math.max(0, s.y + 0.4);
      const ridge = Math.cos(ph), r = s.r * (1 + A * ridge);
      if (s.y > -0.75 && ridge < 0.0 && rand() < 0.6 * smooth(-0.75, -0.3, s.y)) continue;   // gaps between the paper fingers
      const slope = -A * KRIDGE * Math.sin(ph);
      const n = norm([nr * sn - slope * cs, ny, nr * cs + slope * sn]);
      const p = [r * sn, s.y, r * cs];
      const r0 = 0.40 * (1 + 0.1 * ridge), org = [r0 * sn, -1.86, r0 * cs];
      const k = clamp((sh - 0.35) / 0.65);
      const rm = sh > 0.35 ? lerp(r, 1.42, Math.pow(k, 1.1)) : r, ym = sh > 0.35 ? lerp(s.y, -0.3, k) + rr(-0.03, 0.03) * k : s.y;
      const tw = th + 3.0 * clamp(sh / 0.35) * (1 - smooth(0, 0.12, k));      // helical twist while the cylinder is extruded
      const mid = [rm * Math.sin(tw), ym, rm * Math.cos(tw)];
      let col = mix3([196, 176, 142], [172, 134, 90], smooth(-1.0, -0.35, s.y));
      if (rand() < (s.y < -0.85 ? 0.22 : 0.12)) col = [236, 230, 214];
      const tA = sh > 0.35 ? 3.05 + (sh - 0.35) * 0.2 + rand() * 0.04 : 2.5 + sh * 0.4 + rand() * 0.04;
      const tB = sh > 0.35 ? 3.65 + (sh - 0.35) * 0.15 : tA + 0.5, tC = sh > 0.35 ? 4.05 + (sh - 0.35) * 0.1 : tB + 0.2;
      push(p, n, jit(col, 0.1), { tA, tB, tC, org, mid, ao: 0.85 + 0.6 * smooth(-0.3, 0.7, ridge), dk: 0.2, die: inner ? 4.15 : undefined });
    }
  }
}

// ---- the back "neck" of the bouquet ------------------------------------------------------
// Measured from the video: a rounded-square shell (width 2.0, top at y=1.27, vertical sides), only
// the back half, made of vertical columns of dots. It rises out of the bowl and stays behind the flowers.
function sphere() {
  const A = 1.02, B = 0.73, Cz = 0.85, CYc = 0.54, E = 2 / 3.0;
  const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), E);
  const surf = (th, ph) => { const cph = sp(Math.cos(ph)), sph = sp(Math.sin(ph));
    return [A * cph * sp(Math.sin(th)), CYc + B * sph, -0.1 + Cz * cph * sp(Math.cos(th))]; };
  // dart-throw evenly spaced dots over the back half of a rounded-square shell
  const MD = 0.042, cell = MD, grid = new Map(), pts = [];
  for (let k = 0; k < 26000; k++) {
    const th = rr(Math.PI * 0.5, Math.PI * 1.5), ph = rr(-0.9, Math.PI / 2);
    const p = surf(th, ph), rad = Math.hypot(p[0], p[2] + 0.1) / A;
    if (rand() > Math.max(0.06, rad) * 0.9 + 0.1 * 0) continue;
    const key = q => Math.floor(q[0] / cell) + "," + Math.floor(q[1] / cell) + "," + Math.floor(q[2] / cell);
    let ok = true;
    for (let dx = -1; dx <= 1 && ok; dx++) for (let dy = -1; dy <= 1 && ok; dy++) for (let dz = -1; dz <= 1 && ok; dz++) {
      const l = grid.get((Math.floor(p[0] / cell) + dx) + "," + (Math.floor(p[1] / cell) + dy) + "," + (Math.floor(p[2] / cell) + dz));
      if (l) for (const q of l) if (Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < MD) { ok = false; break; }
    }
    if (!ok) continue;
    const kk = key(p); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(p); pts.push([p, ph]);
  }
  for (const [p, ph] of pts) {
    const yn = clamp((ph + 0.9) / (Math.PI / 2 + 0.9)), nrm = norm([p[0] / A, (p[1] - CYc) / B, (p[2] + 0.1) / Cz]);
    const tA = 3.7 + yn * 0.85 + (1 - (p[0] + 1) / 2) * 0.12 + rand() * 0.06;
    const org = [p[0] * 0.85 + 0.3, -0.35 + (p[1] + 0.25) * 0.5, p[2] * 0.85];
    push(p, nrm, jit([255, 252, 242], 0.04), { tA, tC: tA + 0.6, org, size: 0.8, ao: 1.3 });
  }
  for (let i = 0; i < 80; i++) {            // loose dots streaming up-right off the growing shell
    const tA = rr(3.9, 4.3), p = [rr(1.0, 1.6), rr(0.65, 1.1), rr(-0.2, 0.1)];
    push(p, [0, 0, 1], [225, 225, 215], { tA, tC: tA + 0.35, org: [rr(0.6, 1.0), rr(0.2, 0.5), 0], die: tA + 1.1, size: 0.9, ao: 0.8 });
  }
}

// ---- greenery: eucalyptus garlands, centre stems, baby's breath ---------------------
function leaf(c, n, rad, birth, col, org) {
  const f = norm(n), ref = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(ref, f)), v = cross(f, u), cnt = Math.max(7, Math.round(Math.PI * rad * rad / (SP * SP * 0.6)));
  for (let i = 0; i < cnt; i++) {
    const r = rad * Math.sqrt((i + 0.5) / cnt), th = i * GOLDEN;
    const a = r * Math.cos(th), bb = r * Math.sin(th) * 1.1;
    push([c[0] + u[0] * a + v[0] * bb, c[1] + u[1] * a + v[1] * bb, c[2] + u[2] * a + v[2] * bb], f, jit(col, 0.18),
      { tA: birth, tC: birth + 0.6, org: org || c, size: 0.95, ao: 0.6 + 0.4 * (r / rad) });
  }
}
const GREENS = [[46, 128, 64], [60, 146, 76], [44, 120, 96], [34, 98, 52]];
function rAtY(y) { let b = curve[0]; for (const c of curve) if (Math.abs(c.y - y) < Math.abs(b.y - y)) b = c; return b.r; }
function bez(p0, p1, p2, t) { const a = 1 - t; return [a * a * p0[0] + 2 * a * t * p1[0] + t * t * p2[0], a * a * p0[1] + 2 * a * t * p1[1] + t * t * p2[1], a * a * p0[2] + 2 * a * t * p1[2] + t * t * p2[2]]; }
const GARL = [[74, 156, 88], [96, 172, 104], [62, 142, 112], [82, 150, 70]];
function garlands() {
  // curly strings of small leaves hanging on both sides of a wavy stem, hugging the lower rim of the ball and the paper arms
  for (let b = 0; b < 12; b++) {
    const side = b % 2 ? 1 : -1, k = b >> 1;
    const x0 = rr(1.1, 1.3), y0 = rr(0.05, 0.4), x1 = rr(0.45, 0.6), y1 = rr(-0.5, -0.4), bulge = rr(0.04, 0.16), zo = rr(0.1, 0.35);
    const n = Math.ceil(1.1 / 0.1);
    for (let i = 0; i <= n; i++) {
      const u = i / n, sn = Math.sin(Math.PI * u), wob = 0.045 * Math.sin(u * 17 + b * 2);
      const c = [side * (lerp(x0, x1, u) + bulge * sn) + wob * 0.6, lerp(y0, y1, u) - bulge * 0.5 * sn + wob, zo + 0.35 * u];
      for (const sd of [-1, 1]) {
        const out = norm([side * 0.7 + sd * 0.4, -0.5 - sd * 0.2, 0.6]);
        leaf([c[0] + sd * 0.03, c[1] - 0.01 + sd * 0.02, c[2]], out, rr(0.017, 0.025), 6.4 + u * 0.6 + k * 0.1 + rand() * 0.15, GARL[(rand() * 4) | 0], [0, -0.1, 0.3]);
      }
    }
  }
  for (let i = 0; i < 90; i++) {       // gap-filling leaves between the flower heads
    const a = rr(0, 6.283), e = Math.acos(rr(-0.2, 1)), R = rr(0.7, 1.1);
    const c = [R * Math.sin(e) * Math.cos(a), 0.3 + R * Math.cos(e) * 0.9, -0.5 + R * Math.sin(e) * Math.sin(a)];
    leaf(c, [c[0], c[1] - 0.3, c[2] + 0.5], rr(0.04, 0.058), 6.2 + rand() * 0.8, GREENS[(rand() * 4) | 0], [0, -0.2, 0.2]);
  }
}
const LEAFG = [[44, 136, 62], [60, 152, 74], [44, 124, 100]];
function centreStems() {
  for (let k = 0; k < 9; k++) {
    const x0 = rr(-0.09, 0.09), x1 = x0 + rr(-0.6, 0.6), z0 = 0.22, z1 = rr(0.1, 0.5), y0 = -0.80, y1 = rr(-0.1, 0.1);
    const n = Math.ceil((y1 - y0) / SP);
    for (const o of [-0.012, 0.012]) for (let i = 0; i < n; i++) {
      const t = i / n, tA = 6.0 + t * 0.4 + rand() * 0.1;
      push([lerp(x0, x1, t) + o, lerp(y0, y1, t), lerp(z0, z1, t)], [0, 0, 1], jit(GREENS[k % 2 ? 0 : 3], 0.15),
        { tA, tC: tA + 0.7, org: [x0, y0, z0], size: 0.95, ao: 0.8 });
    }
    for (let t = 0.25; t < 1; t += 0.25) for (const sd of [-1, 1]) {      // eucalyptus leaves along each stem
      const c = [lerp(x0, x1, t) + sd * 0.05, lerp(y0, y1, t), lerp(z0, z1, t) + 0.03];
      leaf(c, [sd * 0.6, 0.35, 1], rr(0.026, 0.036), 6.1 + t * 0.5 + rand() * 0.2, LEAFG[(rand() * 3) | 0], [x0, y0, z0]);
    }
  }
}
function babysBreath(heads) {
  // small lavender-white clusters tucked into the gaps and along the rim of the flower ball
  for (let c = 0; c < 34; c++) {
    const a = rr(-3.4, 0.25), rx = rr(0.8, 1.2), ry = rr(0.7, 1.0);
    const base = [rx * Math.cos(a), 0.5 + ry * Math.sin(a), rr(-0.1, 0.55)];
    if (base[1] < -0.3) base[1] = -0.3 + rand() * 0.2;
    const d = norm([base[0], base[1] - 0.2, 0.6]);
    const birth = 6.1 + rand() * 1.2 + 0.5 * Math.hypot(base[0], base[1] - 0.15);
    for (let i = 0; i < 20; i++)
      push([base[0] + rr(-0.07, 0.07), base[1] + rr(-0.07, 0.07), base[2] + rr(-0.07, 0.07)], d, rand() < 0.3 ? [214, 196, 236] : [236, 232, 242],
        { tA: birth, tC: birth + 0.5, org: [0, -0.1, 0.2], size: 0.75, ao: 0.85 });
  }
}

// ---- ribbon: band, bow loops and two flat tails ----------------------------------------
function ribbon() {
  const yK = -0.74, rB = rAtY(yK) + 0.05, ORG = [0, yK, rB + 0.04];
  let wv = 0;
  const orange = () => { const w = (wv++ & 1) ? 0.88 : 1.08; const c = jit(rand() < 0.2 ? [240, 175, 70] : [205, 122, 38], 0.1); return [c[0] * w, c[1] * w, c[2] * w]; };
  const nBand = Math.ceil(2 * Math.PI * rB / SP);
  for (let k = 0; k < 2; k++) for (let i = 0; i < nBand; i++) {          // band around the bundle
    const th = i / nBand * Math.PI * 2, y = yK + (k - 2.5) * SP * 0.85;
    push([rB * Math.sin(th), y, rB * Math.cos(th)], [Math.sin(th), 0, Math.cos(th)], orange(), { tA: 8.0 + rand() * 0.05, tC: 8.2, org: ORG, size: 0.95, ao: 0.9 });
  }
  for (const side of [-1, 1]) {                                        // bow loops
    const rx = 0.22, ry = 0.14, cxl = side * 0.40, tilt = -side * 0.35;
    for (let k = -5; k <= 5; k++) {
      const rowN = Math.ceil(2 * Math.PI * ((rx + k * 0.012) + (ry + k * 0.0085)) / 2 / (SP * 0.9));
      for (let i = 0; i < rowN; i++) {
        const ph = (i + (k & 1) * 0.5 + rr(-0.15, 0.15)) / rowN * Math.PI * 2, ex = (rx + k * 0.012) * Math.cos(ph), ey = (ry + k * 0.0085) * Math.sin(ph);
        const x = cxl + ex * Math.cos(tilt) - ey * Math.sin(tilt) * side, y = yK + 0.02 + ex * Math.sin(tilt) * side + ey * Math.cos(tilt);
        const tA = 8.1 + Math.abs(x) * 0.45 + rand() * 0.05;
        push([x, y, rB + 0.07 + 0.07 * Math.sin(ph) * Math.sin(ph) + 0.03 * Math.abs(k)], norm([side * 0.2, 0.2 * Math.sin(ph), 1]), orange(),
          { tA, tC: tA + 0.3, org: ORG, size: 0.95, ao: 0.85 });
      }
    }
  }
  for (const side of [-1, 1]) {                                        // tails
    const L = 0.95, nl = Math.ceil(L / (SP * 0.85));
    for (let i = 0; i < nl; i++) {
      const t = i / nl, w = 0.075 + 0.012 * t, NR = Math.ceil(w / (SP * 0.85));
      for (let row = -NR; row <= NR; row++) {
      const off = row / NR * w;
      const cx = side * (0.08 + 0.15 * t) + Math.cos(t * 5 + side) * 0.012, y = yK - 0.06 - L * t;
      const tA = 8.3 + t * 0.7 + rand() * 0.03;
      push([cx + off, y, rAtY(y) + 0.07 + Math.abs(off) * 0.4], [0, 0, 1], (t > 0.97 ? [245, 175, 40] : orange()), { tA, tC: tA + 0.35, org: ORG, size: 0.95, ao: 0.66 + 0.2 * (1 - Math.abs(row) / (NR + 1)) });
      }
    }
  }
}

// ---- build the bouquet -------------------------------------------------------------------
const C0 = [0, 0.25, -0.55], RS = 1.38;
const HS = 1.3;   // head size multiplier (measured tip radii from the video)
const HEAD_DEFS = [   // x, y, radius, birth (positions/radii/births measured from the video)
  [0.014, 0.50, 0.53, 6.10], [-0.54, 0.87, 0.40, 6.50], [0.525, 0.88, 0.40, 6.90], [-0.81, 0.40, 0.39, 7.25],
  [0.80, 0.42, 0.39, 7.55], [0.0, 1.065, 0.40, 7.88], [-0.48, 0.0, 0.41, 8.20], [0.47, 0.0, 0.41, 8.55],
];
const HEADS = HEAD_DEFS.map(([x, y, R, b]) => {
  const z = C0[2] + Math.sqrt(Math.max(0.1, RS * RS - x * x - (y - C0[1]) ** 2));
  const zb = y < 0.2 ? -0.22 : 0;   // the low heads sit slightly behind the paper arms
  return { c: [x, y, z + zb], f: [x, y - C0[1], z - C0[2]], R, b };
});
[[-1.0, 0.5, -1.15, 7.4], [1.0, 0.5, -1.15, 7.5]].slice(0, 0).forEach(([x, y, z, b]) =>
  HEADS.push({ c: [x, y, z], f: [x, y - C0[1], z - C0[2]], R: 0.44, b }));

wrap();
sphere();
centreStems();
garlands();
for (const h of HEADS) sunflower(h.c, h.f, h.R, h.b);
babysBreath(HEADS);
ribbon();
const N = S_.tgt.length / 3;

// ---- butterfly (rebuilt per frame) --------------------------------------------------------
const FORE = [[.03, .03], [.10, .16], [.24, .30], [.42, .41], [.62, .46], [.70, .37], [.66, .22], [.56, .09], [.38, .01], [.15, -.01]];
const HIND = [[.03, -.02], [.20, -.02], [.40, -.07], [.52, -.18], [.50, -.33], [.38, -.46], [.25, -.42], [.15, -.28], [.06, -.12]];
function inPoly(poly, x, y) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
  const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
function edgeDist(poly, x, y) { let best = 9, bi = 0; for (let i = 0; i < poly.length; i++) {
  const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)), d = Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
  if (d < best) { best = d; bi = i; } } return [best, bi]; }
const BF = [];   // {x, y, col, g}
(function () {
  for (const [poly, isFore] of [[FORE, true], [HIND, false]]) {
    for (let x = 0; x < 0.75; x += 0.032) for (let y = -0.5; y < 0.5; y += 0.032) {
      const px = x + rr(-0.01, 0.01), py = y + rr(-0.01, 0.01);
      if (!inPoly(poly, px, py)) continue;
      const [d, bi] = edgeDist(poly, px, py);
      let col;
      if (d < 0.026) col = isFore && bi >= 1 && bi <= 4 ? [232, 232, 222] : [240, 208, 66];
      else {
        const ang = Math.atan2(py, px), vein = (ang * 9 % 1 + 1) % 1 < 0.12;
        col = vein ? [28, 96, 112] : mix3([24, 70, 90], [64, 146, 150], smooth(0.05, 0.5, Math.hypot(px, py)));
        if (rand() < 0.08) col = [110, 205, 200];
      }
      BF.push({ x: px, y: py, col, g: nextCh() });
    }
  }
  for (const b of BF.slice()) BF.push({ x: -b.x, y: b.y, col: b.col, g: nextCh() });
  for (let i = 0; i < 26; i++) BF.push({ x: 0, y: -0.36 + i * 0.025, col: [42, 34, 40], g: nextCh(), body: 1 });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) BF.push({ x: s * (0.01 + i * 0.01), y: 0.3 + i * 0.02, col: [120, 110, 100], g: nextCh(), body: 1 });
})();
const KEYS = [
  [0.00,-0.07,0.100],[0.25,0.020,0.110],[0.50,0.095,0.099],[0.75,0.252,0.100],[1.00,0.387,0.141],[1.25,0.510,0.203],[1.50,0.620,0.285],[1.75,0.706,0.323],
  [2.00,0.742,0.342],[2.25,0.788,0.337],[2.50,0.798,0.376],[2.75,0.862,0.455],[3.00,0.868,0.441],[3.25,0.828,0.352],[3.50,0.752,0.266],[3.75,0.620,0.207],
  [4.00,0.502,0.207],[4.25,0.300,0.226],[4.50,0.189,0.272],[4.75,0.134,0.357],[5.00,0.111,0.443],[5.25,0.168,0.498],[5.50,0.345,0.470],[5.75,0.626,0.346],
  [6.00,0.746,0.238],[6.25,0.712,0.228],[6.50,0.710,0.205],[6.75,0.683,0.188],[7.00,0.649,0.179],[7.25,0.605,0.169],[7.50,0.567,0.167],[7.75,0.523,0.158],
  [8.00,0.479,0.144],[8.25,0.431,0.137],[8.50,0.376,0.146],[8.75,0.321,0.137],[9.00,0.269,0.148],[9.25,0.202,0.148],[9.50,0.195,0.152],[9.75,0.210,0.160],
  [10.00,0.260,0.160],[10.25,0.363,0.150],[10.50,0.504,0.120],[10.75,0.639,0.158],[11.00,0.700,0.186],[11.25,0.735,0.213],[11.50,0.754,0.213],[11.75,0.742,0.222],
  [12.00,0.748,0.222],[15.50,0.748,0.222]];
function bfPos(t) {
  t = clamp(t, 0, 15.4); let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= t) i++;
  const g = j => KEYS[clamp(i + j, 0, KEYS.length - 1)], f = (t - g(0)[0]) / (g(1)[0] - g(0)[0]);
  const nx = crom(g(-1)[1], g(0)[1], g(1)[1], g(2)[1], f), ny = crom(g(-1)[2], g(0)[2], g(1)[2], g(2)[2], f);
  return [(nx - 0.5) * 2.947, CY + (0.5 - ny) * 3.256, 1.7];   // KEYS are fractions of the 476x526 stage; 1.7 depth => x1.32 perspective
}

// ---- GL setup --------------------------------------------------------------------------------
const cv = document.createElement("canvas"), wc = document.createElement("canvas");
cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
wc.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;mix-blend-mode:screen;pointer-events:none";
host.append(cv, wc);
const gl = cv.getContext("webgl", { antialias: false, alpha: false });
if (!gl) { cv.remove(); wc.remove(); throw new Error("WebGL is not available"); }
const wctx = wc.getContext("2d");
const VS = `
attribute vec3 a_org, a_mid, a_tgt, a_nrm, a_col;
attribute vec4 a_tm, a_gl;
uniform float u_t, u_S, u_px, u_cy, u_fade;
uniform vec2 u_res;
uniform mat3 u_rot;
varying vec3 v_col; varying float v_alpha, v_glyph;
float eo(float x){ x = clamp(x, 0.0, 1.0); return 1.0 - pow(1.0 - x, 3.0); }
void main(){
  float tA = a_tm.x, tB = a_tm.y, tC = a_tm.z, die = a_tm.w;
  float e1 = eo((u_t - tA) / max(tB - tA, 1e-3));
  float e2 = eo((u_t - tB) / max(tC - tB, 1e-3));
  vec3 p = mix(mix(a_org, a_mid, e1), a_tgt, e2);
  float d = smoothstep(die - 1.0, die, u_t);
  p += a_nrm * 0.5 * d * d;
  float alpha = smoothstep(tA, tA + 0.2, u_t) * (1.0 - d) * u_fade;
  vec3 q = u_rot * p;
  float persp = 7.0 / (7.0 - q.z);
  vec3 n = u_rot * a_nrm;
  float lum = 1.0;
  if (a_gl.z > 0.5) {
    n = normalize(n + vec3(0.0001));
    float flip = 1.0;
    if (n.z < 0.0) { n = -n; flip = a_gl.w; }
    vec3 K = normalize(vec3(-0.46, 0.62, 0.63)), F = normalize(vec3(0.68, 0.22, 0.70)), R = normalize(vec3(0.14, 0.76, -0.63));
    lum = 0.55 + 0.9 * max(dot(n, K), 0.0) + 0.25 * max(dot(n, F), 0.0) + 0.4 * pow(max(dot(n, R), 0.0), 2.0);
    lum *= 1.12 * flip * clamp((q.z + 1.5) / 3.0, 0.0, 1.0);
  } else lum = a_gl.w;
  v_col = a_col * lum; v_alpha = alpha; v_glyph = a_gl.x;
  if (alpha < 0.02) { gl_Position = vec4(3.0, 3.0, 3.0, 1.0); gl_PointSize = 0.0; return; }
  gl_Position = vec4(q.x * u_S * persp / (u_res.x * 0.5), (q.y - u_cy) * u_S * persp / (u_res.y * 0.5), -q.z * 0.2, 1.0);
  gl_PointSize = clamp(u_px * a_gl.y * persp, 3.0, 28.0);
}`;
const FS = `
precision mediump float;
uniform sampler2D u_atlas;
varying vec3 v_col; varying float v_alpha, v_glyph;
void main(){
  float g = v_glyph, gx = mod(g, 8.0), gy = floor(g / 8.0);
  float a = texture2D(u_atlas, (vec2(gx, gy) + gl_PointCoord) / vec2(8.0, 4.0)).a;
  float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  if (a < 0.3 || v_alpha < n) discard;
  gl_FragColor = vec4(v_col * min(1.0, a * 1.3), 1.0);
}`;
function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const prog = gl.createProgram();
gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
gl.linkProgram(prog); gl.useProgram(prog);
const U = n => gl.getUniformLocation(prog, n), A = n => gl.getAttribLocation(prog, n);
const loc = { org: A("a_org"), mid: A("a_mid"), tgt: A("a_tgt"), nrm: A("a_nrm"), col: A("a_col"), tm: A("a_tm"), gl: A("a_gl") };

// glyph atlas: a-z in an 8x4 grid of 32px cells
const atlas = document.createElement("canvas"); atlas.width = 256; atlas.height = 128;
const ac = atlas.getContext("2d");
ac.fillStyle = "#fff"; ac.font = "700 24px Menlo, Consolas, ui-monospace, monospace"; ac.textAlign = "center"; ac.textBaseline = "middle";
for (let i = 0; i < 26; i++) ac.fillText(String.fromCharCode(97 + i), (i % 8) * 32 + 16, Math.floor(i / 8) * 32 + 17);
const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
gl.generateMipmap(gl.TEXTURE_2D);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.uniform1i(U("u_atlas"), 0);

function buf(data, dynamic) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, data, dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); return b; }
const stat = { org: buf(new Float32Array(S_.org)), mid: buf(new Float32Array(S_.mid)), tgt: buf(new Float32Array(S_.tgt)),
  nrm: buf(new Float32Array(S_.nrm)), col: buf(new Float32Array(S_.col)), tm: buf(new Float32Array(S_.tm)), gl: buf(new Float32Array(S_.gl)) };
const MAXD = 14000;
const D = { pos: new Float32Array(MAXD * 3), nrm: new Float32Array(MAXD * 3), col: new Float32Array(MAXD * 3), tm: new Float32Array(MAXD * 4), gl: new Float32Array(MAXD * 4), n: 0 };
const dyn = { pos: buf(D.pos, true), nrm: buf(D.nrm, true), col: buf(D.col, true), tm: buf(D.tm, true), gl: buf(D.gl, true) };
function attr(l, b, size) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); }

gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
gl.clearColor(0.02, 0.02, 0.02, 1);

let W, H, S, dpr;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = cv.width = wc.width = Math.max(1, Math.round(host.clientWidth * dpr)); H = cv.height = wc.height = Math.max(1, Math.round(host.clientHeight * dpr));
  S = Math.min(W / STAGE_W, H / (STAGE_H + 0.1));
  gl.viewport(0, 0, W, H);
}
const ro = new ResizeObserver(resize); ro.observe(host); resize();

// ---- per-frame dynamic points ------------------------------------------------------------------
function dpoint(p, c, g, size, tA, die, bright) {
  const i = D.n++; if (i >= MAXD) { D.n--; return; }
  D.pos.set(p, i * 3); D.nrm.set([0, 0, 0], i * 3); D.col.set([c[0] / 255, c[1] / 255, c[2] / 255], i * 3);
  D.tm.set([tA, tA, tA + 0.001, die], i * 4); D.gl.set([g, size, 0, bright], i * 4);
}
function butterflyState(t) {
  const p = bfPos(t), q = bfPos(t - 0.06), v = Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.06;
  const fl = smooth(0.1, 0.5, v), f = lerp(0.69, 4.5, fl), amp = lerp(0.95, 1.15, fl);
  return { p, v, fl, phi: 0.05 + amp * (0.5 + 0.5 * Math.sin(2 * Math.PI * f * t)), vx: (p[0] - q[0]) / 0.06 };
}
const HY = [[0.1, -1.46], [0.4, -1.27], [0.7, -1.12], [1.0, -0.67], [1.4, -0.30], [1.8, -0.15], [2.0, 0.0], [2.3, 0.16], [2.7, 0.45], [3.1, 0.7]];
const HX = [[0.1, 0], [0.4, 0.11], [0.7, -0.13], [1.1, -0.40], [1.45, -0.27], [1.7, 0.08], [2.0, 0.13], [2.5, 0], [2.7, -0.08], [3.0, -0.10], [3.4, -0.1]];
function keyAt(K, t) {
  t = clamp(t, K[0][0], K[K.length - 1][0]); let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
  const g = j => K[clamp(i + j, 0, K.length - 1)][1], f = (t - K[i][0]) / (K[i + 1][0] - K[i][0]);
  return crom(g(-1), g(0), g(1), g(2), f);
}
const headPos = t => [-0.04 + keyAt(HX, t), keyAt(HY, t) - 0.2];
const hash = k => ((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1;
function buildDynamic(u) {
  D.n = 0;
  // opening: a tiny glowing head winds up the stage and emits small yellow words that stay where they were emitted
  if (u < 3.2) {
    const STEPC = 0.012, LIFEC = 0.7, FADEC = 0.85;
    for (let kk = Math.floor((u - LIFEC) / STEPC); kk <= Math.floor(u / STEPC); kk++) {
      const tau = kk * STEPC + (hash(kk + 31) - 0.5) * 0.012;
      if (tau < 0.1 || tau > 2.8 || tau > u) continue;
      const age = u - tau; if (age > LIFEC) continue;
      const hp = headPos(tau), k = clamp(age / 0.6);
      for (let m = 0; m < 2; m++) {
        const wd = WORDS[Math.floor(hash(kk * 2 + m + 977) * WORDS.length)], tn = TINT[wd] || null;
        let c = mix3([255, 232, 72], [196, 124, 32], k); if (tn) c = mix3(c, tn, 0.3);
        const x0 = hp[0] + (hash(kk * 2 + m + 55) - 0.5) * 0.15 * (0.5 + 0.5 * (1 - k)) - wd.length * 0.013, y0 = hp[1] + (hash(kk * 2 + m + 66) - 0.5) * 0.05;
        for (let i = 0; i < wd.length; i++)
          dpoint([x0 + i * 0.03, y0, 0.0], c, wd.charCodeAt(i) - 97, 0.85, tau - 0.2, tau + FADEC, 1.7);
      }
    }
    if (u > 0.1 && u < 3.0) {
      const hp = headPos(Math.min(u, 2.8)), fo = 1 - smooth(2.8, 3.0, u), fi = smooth(0.1, 0.2, u);
      for (let i = 0; i < 14; i++) {
        const a = hash(i + 301) * 6.283, r = hash(i + 401) * 0.018;
        dpoint([hp[0] + Math.cos(a) * r, hp[1] + Math.sin(a) * r, 0.0], [255, 244, 140], (i * 7) % 26, 0.6, 0.02, 9999, 1.9 * fo * fi);
      }
      dpoint([hp[0], hp[1] + 0.035, 0.0], [255, 255, 255], 8, 0.5, 0.02, 9999, 2.2 * fo * fi);
    }
  }
  if (u > 0.3) {
    const st = butterflyState(u), bank = clamp(-st.vx * 0.4, -0.6, 0.6) + 0.12, cb = Math.cos(bank), sb = Math.sin(bank);
    const sc = 0.36, cp = Math.cos(st.phi), sp = Math.sin(st.phi), yaw = 0.34 + 0.1 * Math.sin(u * 0.7), cy = Math.cos(yaw), sy = Math.sin(yaw);
    for (const b of BF) {
      // three-quarter view: the whole insect is yawed, so the near wing is wide and the far wing is foreshortened
      const sgn = b.x < 0 ? -1 : 1, ax = Math.abs(b.x), lx = b.body ? b.x : sgn * ax * cp, lz = b.body ? 0 : ax * sp;
      const mx = lx * cy + lz * sy, mz = -lx * sy + lz * cy;
      const X = (mx * cb - b.y * sb) * sc, Y = (mx * sb + b.y * cb) * sc;
      dpoint([st.p[0] + X, st.p[1] + Y + 0.03 * Math.sin(u * 6) * st.fl, st.p[2] + mz * sc], b.col, b.g, 0.85, 0.3, 9999, 1.25);
    }
    // word trail behind the butterfly: words stay where they were emitted and fade with age
    const STEP = 0.05, LIFE = 2.1;
    for (let kk = Math.floor((u - LIFE) / STEP); kk <= Math.floor(u / STEP); kk++) {
      const tau = kk * STEP; if (tau < 0.5 || tau > 12.0) continue;
      const s2 = butterflyState(tau); if (s2.v < 0.3) continue;
      const h1 = hash(kk), h2 = hash(kk + 777);
      const wd = WORDS[Math.floor(hash(kk + 1313) * WORDS.length)], x0 = s2.p[0] - 0.12 + (h2 - 0.5) * 0.12, y0 = s2.p[1] - 0.1 + (h1 - 0.5) * 0.12;
      let c = h2 < 0.55 ? [90, 205, 215] : h2 < 0.85 ? [235, 205, 72] : [225, 232, 232]; if (TINT[wd]) c = mix3(c, TINT[wd], 0.25);
      for (let i = 0; i < wd.length; i++)
        dpoint([x0 + i * 0.017, y0 + (u - tau) * 0.02, 1.5], c, wd.charCodeAt(i) - 97, 0.62, tau, tau + LIFE, 0.9);
    }
  }
}

// ---- faint background words (2D layer) ------------------------------------------------------------
const BG = Array.from({ length: 70 }, () => ({ w: WORDS[(rand() * WORDS.length) | 0], x: rand(), y: rand(), vx: rr(-0.004, 0.004), vy: rr(-0.006, 0.002),
  ph: rr(0, 6.28), s: rr(0.7, 1.15), tone: rand() < 0.15 ? 1 : rand() < 0.2 ? 2 : 0 }));
const TONES = ["255,255,255", "130,210,220", "230,200,100"];
function glow(x, y, r, a) {
  const g = wctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,214,70,${a})`); g.addColorStop(1, "rgba(255,214,70,0)");
  wctx.fillStyle = g; wctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function drawWords(u) {
  wctx.clearRect(0, 0, W, H);
  if (u > 0.3) {
    const bp = bfPos(u), px = W / 2 + bp[0] * S * 1.32, py = H / 2 - (bp[1] - CY) * S * 1.32;
    const g = wctx.createRadialGradient(px, py, 0, px, py, S * 0.32);
    g.addColorStop(0, "rgba(120,210,200,0.16)"); g.addColorStop(0.5, "rgba(210,190,80,0.06)"); g.addColorStop(1, "rgba(210,190,80,0)");
    wctx.fillStyle = g; wctx.fillRect(px - S * 0.32, py - S * 0.32, S * 0.64, S * 0.64);
  }
  if (u > 0.1 && u < 3.1) {
    const fo = (1 - smooth(2.8, 3.1, u)) * smooth(0.1, 0.25, u);
    for (let a = 0; a <= 0.9; a += 0.15) {
      const t = Math.min(u, 2.8) - a; if (t < 0.1) continue;
      const hp = headPos(t); glow(W / 2 + hp[0] * S, H / 2 - (hp[1] - CY) * S, S * 0.14, 0.2 * fo * (1 - a / 1.1));
    }
    const hp = headPos(Math.min(u, 2.8)); glow(W / 2 + hp[0] * S, H / 2 - (hp[1] - CY) * S, S * 0.18, 0.36 * fo);
  }
  wctx.textBaseline = "middle"; wctx.textAlign = "center";
  // drifting background words
  const fs = Math.max(6, S * 0.018);
  for (const b of BG) {
    const x = ((b.x + b.vx * u) % 1 + 1) % 1, y = ((b.y + b.vy * u) % 1 + 1) % 1;
    wctx.fillStyle = `rgba(${TONES[b.tone]},${0.04 + 0.22 * Math.pow(0.5 + 0.5 * Math.sin(u * 1.3 + b.ph), 3)})`;
    wctx.font = `600 ${fs * b.s}px Menlo, Consolas, ui-monospace, monospace`;
    wctx.fillText(b.w, x * W, y * H);
  }
}

// ---- main loop ---------------------------------------------------------------------------------------
const fixed = opts.fixed ?? null;
let t0 = performance.now();
function frame(now) {
  const time = fixed !== null ? +fixed : (now - t0) / 1000, u = time % DURATION;
  const ang = -0.078 * Math.cos(2 * Math.PI * Math.max(0, u - 10) / 6.8), tilt = 0.02;
  const ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
  const rot = new Float32Array([ca, sa * st, -sa * ct, 0, ct, st, sa, -ca * st, ca * ct]);
  const ident = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform1f(U("u_t"), u); gl.uniform1f(U("u_S"), S); gl.uniform1f(U("u_px"), S * 0.056);
  gl.uniform1f(U("u_cy"), CY); gl.uniform2f(U("u_res"), W, H); gl.uniform1f(U("u_fade"), 1 - smooth(14.3, 14.95, u));
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);

  gl.uniformMatrix3fv(U("u_rot"), false, rot);
  attr(loc.org, stat.org, 3); attr(loc.mid, stat.mid, 3); attr(loc.tgt, stat.tgt, 3); attr(loc.nrm, stat.nrm, 3);
  attr(loc.col, stat.col, 3); attr(loc.tm, stat.tm, 4); attr(loc.gl, stat.gl, 4);
  gl.drawArrays(gl.POINTS, 0, N);

  buildDynamic(u);
  const sub = (b, a, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a.subarray(0, D.n * n)); };
  sub(dyn.pos, D.pos, 3); sub(dyn.nrm, D.nrm, 3); sub(dyn.col, D.col, 3); sub(dyn.tm, D.tm, 4); sub(dyn.gl, D.gl, 4);
  gl.uniformMatrix3fv(U("u_rot"), false, ident);
  attr(loc.org, dyn.pos, 3); attr(loc.mid, dyn.pos, 3); attr(loc.tgt, dyn.pos, 3); attr(loc.nrm, dyn.nrm, 3);
  attr(loc.col, dyn.col, 3); attr(loc.tm, dyn.tm, 4); attr(loc.gl, dyn.gl, 4);
  gl.drawArrays(gl.POINTS, 0, D.n);

  drawWords(u);
  raf = fixed === null && running && visible ? requestAnimationFrame(frame) : 0;
}
const onClick = () => { t0 = performance.now(); };
host.addEventListener("click", onClick);
// Pause while off-screen: the painting costs real GPU time.
const io = new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible && running && fixed === null && !raf) raf = requestAnimationFrame(frame);
});
io.observe(host);
raf = requestAnimationFrame(frame);

return function stop() {
  running = false;
  cancelAnimationFrame(raf);
  io.disconnect(); ro.disconnect();
  host.removeEventListener("click", onClick);
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  cv.remove(); wc.remove();
};
}
