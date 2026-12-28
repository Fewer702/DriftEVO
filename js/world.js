// Everything you see: sky, land, road, scenery, cars, smoke and tyre marks.
{
const T3 = THREE, { clamp } = DE, C = c => new T3.Color(c);
const LOOKS = {
  coast: { top: '#3a2f86', mid: '#f0667a', low: '#ffc27a', fog: '#f59a86', sun: '#ffd9a0', sunAt: [-60, 34, 70], hemi: ['#c9a8ff', '#5b4a63'], light: 2, amb: 1.7,
    ground: ['#3f7f72', '#5c9a72', '#2f6470'], rock: '#7a5b7d', road: '#5a5474', water: '#4a5fb8', hills: 16, rail: '#fff4e6', railZone: '#ffd21f', kerb: ['#ff4f5e', '#fff4e6'] },
  canyon: { top: '#1c8fc4', mid: '#7fd0dc', low: '#ffe6b8', fog: '#f8d3a4', sun: '#fff0cf', sunAt: [50, 70, 30], hemi: ['#d8f2ff', '#c4703a'], light: 1.7, amb: 1.1,
    ground: ['#d97a3e', '#e89650', '#b95a32'], rock: '#b34f2e', road: '#5d5560', water: null, hills: 26, rail: '#fff4e6', railZone: '#ffd21f', kerb: ['#1496a8', '#fff4e6'] },
  summit: { top: '#14235c', mid: '#3f7fc0', low: '#c9f0ee', fog: '#a4cfe4', sun: '#e6f4ff', sunAt: [40, 48, -60], hemi: ['#d4ecff', '#7f9cc4'], light: 1.25, amb: 1.15,
    ground: ['#eef7fb', '#d6e9f4', '#b7d3e8'], rock: '#6a7fa6', road: '#4b5675', water: null, hills: 34, rail: '#ff6a3d', railZone: '#ffd21f', kerb: ['#ff6a3d', '#ffffff'] },
};
const ROAD = { d: '#b5713f', i: '#a9e4f2' };
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
const flat = (color, o = {}) => new T3.MeshLambertMaterial({ color, flatShading: true, ...o });

function geo(pos, col, idx) {
  const g = new T3.BufferGeometry();
  g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new T3.Float32BufferAttribute(col, 3));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals(); return g;
}
// A strip that follows the road. sides(i) gives [offsetA, liftA, offsetB, liftB] or null for a gap; color(i) gives its colour.
function strip(t, sides, color, from = 0, to = t.n - 1) {
  const pos = [], col = [], idx = [];
  const put = (i, o, l, c) => { pos.push(t.x[i] + Math.cos(t.h[i]) * o, t.y[i] + l, t.z[i] - Math.sin(t.h[i]) * o); col.push(c.r, c.g, c.b); };
  for (let i = from; i < to; i++) {
    const a = sides(i), b = sides(i + 1) || a; if (!a) continue;
    const c = color(i), n = pos.length / 3;
    put(i, a[0], a[1], c); put(i, a[2], a[3], c); put(i + 1, b[0], b[1], c); put(i + 1, b[2], b[3], c);
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  return geo(pos, col, idx);
}

function banner(text, bg, ink, w = 15) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 6; i++) { g.fillStyle = ink; for (const x of [i * 32, 1024 - 192 + i * 32]) if (i % 2 === 0) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 32, 0); g.lineTo(x + 64, 0); g.lineTo(x + 32, 128); g.fill(); } }
  g.fillStyle = bg; g.fillRect(226, 0, 572, 128);
  g.fillStyle = ink; g.font = '84px "Dela Gothic One", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 70, 550);
  const tex = new T3.CanvasTexture(c); tex.colorSpace = T3.SRGBColorSpace; tex.anisotropy = 4;
  return new T3.Mesh(new T3.PlaneGeometry(w, w / 8), new T3.MeshBasicMaterial({ map: tex, side: T3.DoubleSide }));
}

function makeCar(paint, ghost) {
  const g = new T3.Group(), body = new T3.Group(); g.add(body);
  const mat = (c, o = {}) => ghost ? new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, depthWrite: false }) : new T3.MeshPhongMaterial({ color: c, flatShading: true, shininess: 60, specular: '#555555', ...o });
  const paintM = mat(paint), dark = mat('#1b1626'), glass = mat('#2b2f55', { shininess: 140, specular: '#aaccff' });
  const side = (pts, width, m, y = 0) => {
    const s = new T3.Shape(); pts.forEach(([x, h], i) => i ? s.lineTo(x, h) : s.moveTo(x, h));
    const e = new T3.ExtrudeGeometry(s, { depth: width - .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 1 });
    e.translate(0, y, -(width - .12) / 2); e.rotateY(-Math.PI / 2); const o = new T3.Mesh(e, m); o.castShadow = !ghost; body.add(o); return o;
  };
  const box = (w, h, d, x, y, z, m) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = !ghost; body.add(o); return o; };
  side([[-2.05, .34], [-2.12, .78], [-1.95, .92], [-1.2, .95], [.75, .86], [1.95, .7], [2.15, .55], [2.12, .3]], 1.78, paintM);
  side([[-1.55, .9], [-.95, 1.3], [.05, 1.34], [.85, .86]], 1.42, glass);
  side([[-1.02, 1.3], [-.95, 1.37], [.03, 1.4], [.16, 1.31]], 1.34, paintM);
  for (const x of [-.92, .92]) { box(.1, .16, 2.1, x, .3, 0, dark); }
  box(1.7, .06, .4, 0, 1.24, -2.0, paintM); for (const x of [-.6, .6]) box(.07, .3, .2, x, 1.08, -1.95, dark);
  box(1.8, .1, .35, 0, .27, 2.12, dark); box(1.5, .14, .1, 0, .34, -2.15, dark);
  box(.34, 1e-2 + .02, 1.6, 0, .87, 1.1, mat('#fff4e6')).rotation.x = .13;
  const lamp = c => ghost ? mat(c) : new T3.MeshBasicMaterial({ color: c });
  for (const x of [-.62, .62]) { box(.38, .13, .06, x, .6, 2.17, lamp('#fffbe0')); }
  const brake = []; for (const x of [-.6, .6]) brake.push(box(.42, .14, .06, x, .73, -2.16, lamp('#a3142c')));
  const wheels = [], tyre = new T3.CylinderGeometry(.36, .36, .28, 14).rotateZ(Math.PI / 2), rim = new T3.CylinderGeometry(.21, .21, .3, 5).rotateZ(Math.PI / 2);
  for (const [x, z] of [[-.84, 1.32], [.84, 1.32], [-.86, -1.3], [.86, -1.3]]) {
    const w = new T3.Group(), spin = new T3.Group(); const a = new T3.Mesh(tyre, dark); a.castShadow = !ghost;
    spin.add(a, new T3.Mesh(rim, mat('#fff4e6'))); w.add(spin); w.position.set(x, .36, z); g.add(w); wheels.push({ w, spin });
  }
  return { group: g, body, wheels, brake, paint: paintM };
}

class World {
  constructor(canvas) {
    this.r = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T3.PCFSoftShadowMap;
    this.cam = new T3.PerspectiveCamera(62, 1, .3, 1400); this.scene = new T3.Scene();
    this.hemi = new T3.HemisphereLight(); this.sun = new T3.DirectionalLight();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .05;
    Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 });
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.car = makeCar('#ff4f5e'); this.ghost = makeCar('#ffffff', true); this.ghost.group.visible = false;
    this.scene.add(this.car.group, this.ghost.group);
    this.initSmoke(); this.initMarks(); this.pitch = 0; this.roll = 0; this.shake = 0; this.camDir = null;
  }
  size(w, h, dockPx = 0) {
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.tall = w < h;
    if (dockPx) this.cam.setViewOffset(w, h, 0, dockPx / 2, w, h); else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }
  load(t) {
    if (this.stageRoot) { this.scene.remove(this.stageRoot); this.stageRoot.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
    const L = this.look = LOOKS[t.stage.world], root = this.stageRoot = new T3.Group(); this.t = t; this.scene.add(root);
    this.scene.fog = new T3.Fog(L.fog, 90, 560);
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.amb * 1.6; this.sun.color.set(L.sun); this.sun.intensity = L.light * 1.6;
    this.sky(L, root); this.land(t, L, root); this.road(t, L, root); this.scenery(t, L, root);
    this.clearMarks(); for (const p of this.puffs) p.life = 0; this.camDir = null;
  }
  sky(L, root) {
    const g = new T3.SphereGeometry(1100, 24, 24), p = g.attributes.position, col = [], a = C(L.low), b = C(L.mid), c = C(L.top), m = new T3.Color();
    for (let i = 0; i < p.count; i++) { const e = p.getY(i) / 1100; if (e < .16) m.lerpColors(a, b, clamp(e / .16, 0, 1)); else m.lerpColors(b, c, clamp((e - .16) / .45, 0, 1)); col.push(m.r, m.g, m.b); }
    g.setAttribute('color', new T3.Float32BufferAttribute(col, 3));
    const s = this.skyMesh = new T3.Mesh(g, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.BackSide, fog: false, depthWrite: false })); s.renderOrder = -2;
    const d = new T3.Mesh(new T3.CircleGeometry(62, 40), new T3.MeshBasicMaterial({ color: L.sun, fog: false, depthWrite: false }));
    d.position.set(L.sunAt[0], L.sunAt[1] * .45, L.sunAt[2]).normalize().multiplyScalar(1000); d.lookAt(0, 0, 0); d.renderOrder = -1; s.add(d); root.add(s);
  }
  land(t, L, root) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, lowest = 1e9;
    for (let i = 0; i < t.n; i++) { x0 = Math.min(x0, t.x[i]); x1 = Math.max(x1, t.x[i]); z0 = Math.min(z0, t.z[i]); z1 = Math.max(z1, t.z[i]); lowest = Math.min(lowest, t.y[i]); }
    const pad = 170, cell = 6; x0 -= pad; z0 -= pad; const nx = Math.ceil((x1 + pad - x0) / cell), nz = Math.ceil((z1 + pad - z0) / cell);
    const hs = this.hs = new Float32Array((nx + 1) * (nz + 1)), ds = new Float32Array(hs.length), sea = lowest - 7;
    for (let j = 0, q = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, q++) {
      const x = x0 + i * cell, z = z0 + j * cell; let near = 1e9, sw = 0, sh = 0, low = 1e9;
      for (let k = 0; k < t.n; k += 3) { const d = (t.x[k] - x) ** 2 + (t.z[k] - z) ** 2, w = 1 / (d * d + 1); sw += w; sh += w * t.y[k]; if (d < near) near = d; if (d < 400) low = Math.min(low, t.y[k]); }
      const d = ds[q] = Math.sqrt(near); let h = sh / sw;
      if (d < 20) h = Math.min(h, low) - .7;
      const e = clamp((d - 17) / 75, 0, 1), far = clamp((d - 60) / 110, 0, 1), n = noise(x / 46, z / 46) * .7 + noise(x / 17, z / 17) * .3;
      if (L.water) h += e * ((n - .5) * L.hills) - far * 14 + noise(x / 120 + 9, z / 120) * 26 * far;
      else h += e * (n - .25) * L.hills + far * far * noise(x / 70 + 5, z / 70) * L.hills * 2.2;
      if (t.stage.world === 'canyon') { const s = Math.round(h / 5) * 5; h += (s - h) * e * .75; }
      hs[q] = h;
    }
    const pos = [], col = [], cs = L.ground.map(C), tmp = new T3.Color();
    const at = (i, j) => hs[j * (nx + 1) + i];
    const tri = (a, b, c) => { const m = noise((a[0]) / 22, a[1] / 22), s = Math.abs(at(...a) - at(...b)) + Math.abs(at(...a) - at(...c));
      tmp.lerpColors(cs[0], cs[1], m); if (s > 6) tmp.lerp(cs[2], clamp((s - 6) / 5, 0, 1)); tmp.offsetHSL(0, 0, (hash(a[0], b[1] + c[0]) - .5) * .025);
      for (const p of [a, b, c]) { pos.push(x0 + p[0] * cell, at(...p), z0 + p[1] * cell); col.push(tmp.r, tmp.g, tmp.b); } };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { tri([i, j], [i, j + 1], [i + 1, j]); tri([i + 1, j], [i, j + 1], [i + 1, j + 1]); }
    const m = new T3.Mesh(geo(pos, col), new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide })); m.receiveShadow = true; root.add(m);
    const floor = new T3.Mesh(new T3.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new T3.MeshLambertMaterial({ color: L.water || L.ground[0] }));
    floor.position.set((x0 + x1) / 2, L.water ? sea : lowest - 6, (z0 + z1) / 2); root.add(floor);
    this.sea = L.water ? sea : -1e9; this.ground = (x, z) => { const u = (x - x0) / cell, v = (z - z0) / cell, i = u | 0, j = v | 0; if (i < 0 || j < 0 || i >= nx || j >= nz) return null;
      return { h: Math.min(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)), d: ds[j * (nx + 1) + i] }; }; this.box = [x0, z0, nx * cell, nz * cell];
  }
  road(t, L, root) {
    const H = t.HALF, W = t.WALL, lit = o => new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide, ...o });
    const add = (g, m = lit(), sh) => { const o = new T3.Mesh(g, m); o.receiveShadow = true; o.castShadow = !!sh; root.add(o); return o; };
    const base = { a: C(L.road), d: C(ROAD.d), i: C(ROAD.i) }, tmp = new T3.Color(), shade = i => tmp.copy(base[t.surf[i]]).offsetHSL(0, 0, (hash(i, 3) - .5) * .012);
    add(strip(t, () => [H, 0, -H, 0], shade));
    const shoulder = C(L.road).multiplyScalar(.72); add(strip(t, () => [W + .5, -.02, H, -.02], () => shoulder)); add(strip(t, () => [-H, -.02, -W - .5, -.02], () => shoulder));
    const skirt = C(L.rock); add(strip(t, () => [W + 3.2, -5, W + .5, -.02], () => skirt)); add(strip(t, () => [-W - .5, -.02, -W - 3.2, -5], () => skirt));
    const K = L.kerb.map(C), white = C('#fff4e6'), yel = C(L.railZone), rail = C(L.rail);
    for (const s of [1, -1]) {
      add(strip(t, i => t.k[i] * s > .008 || t.k[i] * s < -.012 ? s > 0 ? [H + .55, .07, H - .5, .03] : [-H + .5, .03, -H - .55, .07] : null, i => K[(i >> 1) % 2]));
      add(strip(t, i => s > 0 ? [H - .55, .02, H - .75, .02] : [-H + .75, .02, -H + .55, .02], () => white));
      const zoned = i => t.zone[i] >= 0;
      add(strip(t, () => [s * W, .32, s * W, .85], i => zoned(i) ? ((i >> 1) % 3 ? yel : C('#2a1740')) : (i >> 2) % 6 ? rail : K[0]), lit(), true);
    }
    add(strip(t, i => i % 6 < 3 && t.zone[i] < 0 && t.surf[i] === 'a' ? [.09, .02, -.09, .02] : null, () => white));
    // Drift zones: a yellow line across the road at each end, and arrows along it.
    const flatM = () => new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide, transparent: true, opacity: .82, depthWrite: false });
    for (const z of t.zones) for (const i of [z.from, z.to]) add(strip(t, () => [H - .8, .035, -H + .8, .035], () => yel, i, i + 1), flatM());
    const arrow = (i, off, len, c) => { const p = [], put = (a, o) => { const h = t.h[i], s = Math.sin(h), q = Math.cos(h); p.push(t.x[i] + s * a + q * (off + o), t.y[i] + t.g[i] * a + .04, t.z[i] + q * a - s * (off + o)); };
      for (const s of [1, -1]) { const w = len > 2 ? 2.2 : 1.5, v = [[0, s * w], [len, 0], [len * 1.5, 0], [len * .5, s * w]]; for (const k of [0, 1, 2, 0, 2, 3]) put(...v[k]); } const col = []; for (let k = 0; k < p.length; k += 3) col.push(c.r, c.g, c.b); return [p, col]; };
    let ap = [], ac = []; for (const z of t.zones) for (let i = z.from + 4; i < z.to - 3; i += 8) { const [p, c] = arrow(i, 0, 4, yel); ap = ap.concat(p); ac = ac.concat(c); }
    if (ap.length) add(geo(ap, ac), flatM());
    const hot = C('#ff3d8b'), hot2 = C('#fff4e6');
    for (const b of t.boosts) { add(strip(t, () => [H - 1, .03, -H + 1, .03], () => hot, b, b + 4), flatM()); ap = []; ac = []; for (const o of [-3.6, 0, 3.6]) for (const q of [0, 1, 2]) { const [p, c] = arrow(b + q, o, 1.4, hot2); ap = ap.concat(p); ac = ac.concat(c); } const m = add(geo(ap, ac), flatM()); m.position.y = .02; }
    // Start line, finish line and gates.
    for (const i of [t.start, t.finish]) for (let c = 0; c < 12; c++) for (let r = 0; r < 2; r++) { const w = (H - .8) / 6, o = -H + .8 + c * w, g = strip(t, () => [o + w, .04, o, .04], () => (c + r) % 2 ? white : C('#2a1740'), i + r, i + r + 1); add(g); }
    const post = flat('#2a1740'), gate = (i, text, bg, ink) => { const g = new T3.Group(); for (const s of [-1, 1]) { const p = new T3.Mesh(new T3.BoxGeometry(.7, 9, .7), post); p.position.set(s * (W + .7), 3.5, 0); p.castShadow = true; g.add(p); }
      const b = banner(text, bg, ink, (W + 1) * 2); b.position.y = 7; b.rotation.y = Math.PI; g.add(b); g.position.set(t.x[i], t.y[i], t.z[i]); g.rotation.y = t.h[i]; root.add(g); };
    gate(t.start + 3, 'START', '#fff4e6', '#2a1740'); gate(t.finish, 'FINISH', '#ff4f5e', '#fff4e6'); t.cps.forEach((i, n) => gate(i, 'CHECK ' + (n + 1), '#1496a8', '#fff4e6'));
  }
  scenery(t, L, root) {
    const R = rng(t.stage.id.charCodeAt(0) * 91 + t.stage.id.charCodeAt(1)), [x0, z0, w, d] = this.box, o = new T3.Object3D(), kind = t.stage.world;
    const spots = []; for (let i = 0; i < 2600 && spots.length < 850; i++) { const x = x0 + R() * w, z = z0 + R() * d, g = this.ground(x, z); if (g && g.d > 19 && g.h > this.sea + 1.5 && (g.d < 110 || R() < .35)) spots.push([x, g.h, z, g.d, R()]); }
    const inst = (geom, mat, list, place) => { if (!list.length) return; const m = new T3.InstancedMesh(geom, mat, list.length); list.forEach((s, i) => { o.rotation.set(0, s[4] * 40, 0); place(s, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (s[4] !== undefined && mat.userData.vary) m.setColorAt(i, C('#ffffff').offsetHSL(0, 0, -s[4] * .22)); }); m.castShadow = true; m.frustumCulled = false; root.add(m); };
    const vary = m => { m.userData.vary = true; return m; }, at = (o, s, y, k) => { o.position.set(s[0], s[1] + y * k, s[2]); o.scale.setScalar(k); };
    const rocks = spots.filter((s, i) => i % 5 === 0), rest = spots.filter((s, i) => i % 5);
    inst(new T3.DodecahedronGeometry(1.6), vary(flat(L.rock)), rocks, (s, o) => { at(o, s, .3, .5 + s[4] * 2.2); o.scale.y *= .7; });
    if (kind === 'coast') {
      const pines = rest.filter((s, i) => i % 4), k = s => .8 + s[4] * .9;
      inst(new T3.CylinderGeometry(.22, .4, 5, 5), flat('#6b4560'), pines, (s, o) => at(o, s, 2.3, k(s)));
      inst(new T3.IcosahedronGeometry(2.3), vary(flat('#2f8578')), pines, (s, o) => { at(o, s, 5.4, k(s)); o.scale.y *= .6; });
      inst(new T3.IcosahedronGeometry(1.5), vary(flat('#47a381')), pines, (s, o) => { at(o, s, 6.8, k(s)); o.scale.y *= .6; });
      const huts = rest.filter((s, i) => i % 13 === 0 && s[3] > 26 && s[3] < 80);
      inst(new T3.BoxGeometry(8, 7, 6), vary(flat('#fff0dc')), huts, (s, o) => at(o, s, 2.5, 1)); inst(new T3.ConeGeometry(6.6, 3.4, 4).rotateY(Math.PI / 4), flat('#ff6f61'), huts, (s, o) => at(o, s, 7.7, 1));
    } else if (kind === 'canyon') {
      const cactus = rest.filter((s, i) => i % 3 === 0), mesa = rest.filter((s, i) => i % 9 === 1 && s[3] > 55), bush = rest.filter((s, i) => i % 3 === 2), k = s => .7 + s[4] * .8;
      const cm = vary(flat('#3f8f6a')); inst(new T3.CylinderGeometry(.42, .5, 5, 7), cm, cactus, (s, o) => at(o, s, 2.3, k(s)));
      inst(new T3.BoxGeometry(2.8, .5, .5), cm, cactus, (s, o) => at(o, s, 2.4, k(s))); inst(new T3.BoxGeometry(.5, 1.9, .5).translate(1.3, 0, 0), cm, cactus, (s, o) => at(o, s, 3.3, k(s)));
      inst(new T3.IcosahedronGeometry(1), vary(flat('#c9b04a')), bush, (s, o) => { at(o, s, .3, k(s)); o.scale.y *= .6; });
      for (const [r, h, y, c] of [[9, 26, 11, '#c65f35'], [8.2, 9, 28, '#e88a4c'], [8.8, 5, 34, '#a84728']]) inst(new T3.CylinderGeometry(r * .86, r, h, 8), vary(flat(c)), mesa, (s, o) => at(o, s, y, .7 + s[4] * .9));
    } else {
      const k = s => .8 + s[4] * 1.1; inst(new T3.CylinderGeometry(.3, .4, 2, 5), flat('#4b3f5c'), rest, (s, o) => at(o, s, .8, k(s)));
      for (const [r, h, y, c] of [[2.6, 3.4, 3.1, '#2d6b80'], [2, 3, 5, '#3b8193'], [1.3, 2.6, 6.8, '#f4fbff']]) inst(new T3.ConeGeometry(r, h, 7), vary(flat(c)), rest, (s, o) => at(o, s, y, k(s)));
    }
    // Lamps line the outside of the road and help you read the corner ahead.
    const lamps = []; for (let i = 10; i < t.n - 10; i += 14) { const s = t.k[i] > 0 ? -1 : 1, q = s * (t.WALL + .9); lamps.push([t.x[i] + Math.cos(t.h[i]) * q, t.y[i], t.z[i] - Math.sin(t.h[i]) * q]); }
    inst(new T3.CylinderGeometry(.09, .13, 5, 5), flat('#2a1740'), lamps, (s, o) => { o.rotation.y = 0; at(o, s, 2, 1); }); inst(new T3.SphereGeometry(.42, 8, 6), new T3.MeshBasicMaterial({ color: kind === 'canyon' ? '#fff4e6' : '#fff0a8' }), lamps, (s, o) => { o.rotation.y = 0; at(o, s, 4.7, 1); });
  }
  initSmoke() {
    const N = 220; this.puffs = Array.from({ length: N }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0, s: 1 })); this.nextPuff = 0;
    const g = this.smokeG = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('a', new T3.BufferAttribute(new Float32Array(N * 2), 2));
    this.smokeM = new T3.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: C('#ffffff') }, h: { value: 800 } },
      vertexShader: 'attribute vec2 a;varying float o;uniform float h;void main(){o=a.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=a.y>0.?a.x*h/-p.z:0.;p.xyz*=1.-min(.4,a.x*.35/-p.z);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float o;uniform vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float s=smoothstep(1.,.25,d);if(s*o<.01)discard;gl_FragColor=vec4(c,s*o);\n#include <colorspace_fragment>\n}' });
    const p = new T3.Points(g, this.smokeM); p.frustumCulled = false; this.scene.add(p);
  }
  puff(x, y, z, vx, vz, s) { const p = this.puffs[this.nextPuff++ % this.puffs.length]; Object.assign(p, { x, y, z, vx, vz, s, life: 1 }); }
  initMarks() {
    const N = this.markN = 1600, g = this.markG = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(N * 12), 3)); const idx = []; for (let i = 0; i < N; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(idx);
    const m = this.markMesh = new T3.Mesh(g, new T3.MeshBasicMaterial({ color: '#1b1626', transparent: true, opacity: .42, depthWrite: false, side: T3.DoubleSide })); m.frustumCulled = false; this.scene.add(m); this.markI = 0; this.lastMark = [null, null];
  }
  clearMarks() { this.markG.attributes.position.array.fill(0); this.markG.attributes.position.needsUpdate = true; this.lastMark = [null, null]; }
  cut() { this.camDir = null; this.lastMark = [null, null]; }
  effects(dt, car, inp) {
    const s = Math.sin(car.h), c = Math.cos(car.h), slip = Math.abs(car.beta), hot = car.slide && slip > .12, surf = car.surf;
    this.smokeM.uniforms.c.value.set(surf === 'd' ? '#e0a878' : surf === 'i' ? '#e8f8ff' : '#fff6f0');
    [.8, -.8].forEach((side, w) => {
      const x = car.x + c * side - s * 1.3, z = car.z - s * side - c * 1.3, y = car.y;
      if (!hot) { this.lastMark[w] = null; return; }
      if (Math.random() < dt * 60 * .55) this.puff(x, y + .3, z, Math.sin(car.dir) * car.v * .25 + (Math.random() - .5) * 2, Math.cos(car.dir) * car.v * .25 + (Math.random() - .5) * 2, .6 + slip);
      const l = this.lastMark[w], px = Math.cos(car.dir) * .15, pz = -Math.sin(car.dir) * .15, now = [x - px, y + .045, z - pz, x + px, y + .045, z + pz];
      if (l && Math.hypot(now[0] - l[0], now[2] - l[2]) < .5) return;
      if (l) { const a = this.markG.attributes.position, q = (this.markI++ % this.markN) * 12; a.array.set(l, q); a.array.set(now, q + 6); a.needsUpdate = true; }
      this.lastMark[w] = now;
    });
    if (car.hit > 1.5) { this.shake = Math.min(1, car.hit / 9); for (let i = 0; i < 6; i++) this.puff(car.x, car.y + .5, car.z, (Math.random() - .5) * 9, (Math.random() - .5) * 9, .5); }
  }
  pose(m, x, y, z, h, grade = 0) { m.group.position.set(x, y, z); m.group.rotation.set(-Math.atan(grade) * Math.cos(0), h, 0, 'YXZ'); }
  frame(dt, car, inp, menu) {
    const m = this.car, t = this.t; this.time = (this.time || 0) + dt;
    this.pose(m, car.x, car.y, car.z, car.h, car.grade * Math.cos(car.h - car.roadH));
    const acc = (inp.gas ? -.025 : .01) + (inp.brake ? .05 : 0); this.pitch += (acc - this.pitch) * Math.min(1, 8 * dt); this.roll += (clamp(car.beta * .16 + car.yaw * .02, -.12, .12) - this.roll) * Math.min(1, 9 * dt);
    m.body.rotation.set(this.pitch, 0, this.roll);
    m.wheels.forEach(({ w, spin }, i) => { spin.rotation.x += (i > 1 && car.slide ? car.v * 1.5 + 8 : car.v) * dt / .36; if (i < 2) w.rotation.y = clamp(car.slide ? -car.beta * .85 + car.steer * .15 : car.steer * .45, -.7, .7); });
    m.brake.forEach(b => b.material.color.set(inp.brake || inp.hand ? '#ff3048' : '#a3142c'));
    const pa = this.smokeG.attributes.position, aa = this.smokeG.attributes.a;
    this.puffs.forEach((p, i) => { if (p.life > 0) { p.life -= dt / 1.15; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * 1.1; p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2; } pa.setXYZ(i, p.x, p.y, p.z); aa.setXY(i, p.s * (1 + (1 - p.life) * 2.6), Math.max(0, p.life) ** 1.3 * .3); }); pa.needsUpdate = aa.needsUpdate = true;
    const cam = this.cam; let fov = 60;
    if (menu) {
      const a = this.time * .22 + 2.4; cam.position.set(car.x + Math.sin(a) * 9.5, car.y + 3.4, car.z + Math.cos(a) * 9.5); cam.lookAt(car.x, car.y + .9, car.z); fov = this.tall ? 66 : 46;
    } else {
      const want = car.v > 3 ? car.dir + car.beta * .4 : car.h; if (this.camDir === null) this.camDir = want;
      this.camDir += DE.wrap(want - this.camDir) * Math.min(1, 6.5 * dt); this.shake = Math.max(0, this.shake - dt * 3);
      const back = 7.2 + car.v * .035, s = Math.sin(this.camDir), c = Math.cos(this.camDir), j = this.reduced ? 0 : this.shake * .35;
      cam.position.set(car.x - s * back + (Math.random() - .5) * j, car.y + 3.1 + (Math.random() - .5) * j - car.grade * back * .7, car.z - c * back);
      cam.lookAt(car.x + s * 5, car.y + 1.1 + car.grade * 5, car.z + c * 5); fov = (this.tall ? 74 : 60) + clamp(car.v - 15, 0, 32) * .45 + (car.boost > 0 ? 5 : 0);
    }
    this.fov = this.fov ? this.fov + (fov - this.fov) * Math.min(1, 5 * dt) : fov; cam.fov = this.fov; cam.updateProjectionMatrix();
    this.smokeM.uniforms.h.value = this.r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
    this.skyMesh.position.copy(cam.position);
    const L = this.look.sunAt, n = 110 / Math.hypot(...L); this.sun.target.position.set(car.x, car.y, car.z); this.sun.position.set(car.x + L[0] * n, car.y + L[1] * n, car.z + L[2] * n);
    this.r.render(this.scene, cam);
  }
}
DE.World = World;
}
