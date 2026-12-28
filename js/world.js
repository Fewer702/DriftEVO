// Everything you see: sky, land, road, scenery, cars, smoke and tyre marks.
{
const T3 = THREE, { clamp } = DE, C = c => new T3.Color(c);
const LOOKS = {
  coast: { top: '#3a2f86', mid: '#f0667a', low: '#ffc27a', fog: '#f59a86', sun: '#ffd9a0', sunAt: [-60, 34, 70], hemi: ['#c9a8ff', '#5b4a63'], light: 2, amb: 1.7,
    ground: ['#3f7f72', '#5c9a72', '#2f6470'], rock: '#7a5b7d', road: '#5a5474', water: '#4a5fb8', hills: 16, rail: '#fff4e6', railZone: '#ffd21f', kerb: ['#ff4f5e', '#fff4e6'] },
  island: { top: '#1482d4', mid: '#62cbe8', low: '#fff0c4', fog: '#c4ebe6', sun: '#fff3d0', sunAt: [40, 75, 45], hemi: ['#dff6ff', '#c9b27a'], light: 1.75, amb: 1.2,
    ground: ['#4fae5c', '#7cc35a', '#c9a86a'], rock: '#8a7a6a', road: '#5f5a68', water: '#18aebf', hills: 15, rail: '#fff4e6', railZone: '#ffd21f', kerb: ['#ff7a2f', '#fff4e6'], drop: 3.4 },
  downtown: { top: '#0b0f38', mid: '#3a2b80', low: '#d24f9a', fog: '#41296f', sun: '#ffd9ef', sunAt: [-40, 70, -50], hemi: ['#c9b6ff', '#8a3f86'], light: 1.1, amb: 1.5, near: 70, far: 430,
    ground: ['#4a4274', '#524a7e', '#3f3868'], rock: '#4a4274', road: '#3e3a66', water: null, hills: 0, rail: '#e9e2ff', railZone: '#ffd21f', kerb: ['#ff3d8b', '#fff4e6'] },
  canyon: { top: '#1c8fc4', mid: '#7fd0dc', low: '#ffe6b8', fog: '#f8d3a4', sun: '#fff0cf', sunAt: [50, 70, 30], hemi: ['#d8f2ff', '#c4703a'], light: 1.7, amb: 1.1,
    ground: ['#d97a3e', '#e89650', '#b95a32'], rock: '#b34f2e', road: '#5d5560', water: null, hills: 26, rail: '#fff4e6', railZone: '#ffd21f', kerb: ['#1496a8', '#fff4e6'] },
  summit: { top: '#14235c', mid: '#3f7fc0', low: '#c9f0ee', fog: '#a4cfe4', sun: '#e6f4ff', sunAt: [40, 48, -60], hemi: ['#d4ecff', '#7f9cc4'], light: 1.25, amb: 1.15,
    ground: ['#eef7fb', '#d6e9f4', '#b7d3e8'], rock: '#6a7fa6', road: '#4b5675', water: null, hills: 34, rail: '#ff6a3d', railZone: '#ffd21f', kerb: ['#ff6a3d', '#ffffff'] },
  arena: { top: '#0e1140', mid: '#3b2f9e', low: '#e85fa8', fog: '#5a3f9c', sun: '#fff6e8', sunAt: [30, 80, -40], hemi: ['#c8c4ff', '#3d5a6e'], light: 1.75, amb: 1.35,
    ground: ['#2f8f5a', '#3aa566', '#237048'], rock: '#3a3f74', road: '#565a86', water: null, hills: 5, rail: '#fff4e6', railZone: '#ffd21f', kerb: ['#19b5c9', '#fff4e6'] },
};
const ROAD = { d: '#b5713f', i: '#a9e4f2', g: '#4fae5c', p: '#f7a52b' };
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
    const a = sides(i), b = sides(i + 1) || a; if (!a || (t.gaps.length && t.gaps.some(g => i > g.from - .7 && i < g.to))) continue;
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

// The wrap is an SVG, so it arrives a moment after the car does. Body coordinates are in metres, which sets the pattern's size.
function wrapTexture(i, paint) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = paint; g.fillRect(0, 0, 256, 256);
  const t = new T3.CanvasTexture(c), img = new Image(); t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(1 / .7, 1 / .7); t.anisotropy = 8;
  img.onload = () => { g.drawImage(img, 0, 0, 256, 256); t.needsUpdate = true; }; img.src = DE.wrapUrl(i, paint); return t;
}
const ARCH = .075; // gap between tyre and body
function makeCar(def, paint, ghost, wrap = 0) {
  const g = new T3.Group(), body = new T3.Group(); g.add(body);
  const see = ghost && new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, depthWrite: false });
  const mat = (c, o = {}) => see || new T3.MeshPhongMaterial({ color: c, flatShading: true, shininess: 60, specular: '#555555', ...o }), lamp = c => see || new T3.MeshBasicMaterial({ color: c });
  const au = wrap === DE.GOLD && !ghost && mat('#ffffff', { map: wrapTexture(wrap, paint), shininess: 70, specular: '#fff6d0', emissive: '#6b3c00' }), skin = au || (wrap && !ghost ? mat('#ffffff', { map: wrapTexture(wrap, paint) }) : null), M = { P: au || mat(paint), D: mat('#1b1626'), W: mat('#fff4e6'), H: lamp('#fff7d0'), R: lamp('#a3142c') }, glass = mat('#2b2f55', { shininess: 140, specular: '#aaccff' });
  const side = (pts, width, m, arches) => {
    const s = new T3.Shape(); pts.forEach(([x, h], i) => i ? s.lineTo(x, h) : s.moveTo(x, h));
    // Cut a wheel arch out of the underside at each axle, front first, so the wheels never touch the body.
    if (arches) { const [nx, ny] = pts[pts.length - 1], [tx, ty] = pts[0], R = def.r + ARCH; for (const c of def.axles) { const y = ny + (ty - ny) * (nx - c) / (nx - tx), a = Math.asin(clamp((y - def.r) / R, -.95, .95)); s.lineTo(c + Math.cos(a) * R, def.r + Math.sin(a) * R); s.absarc(c, def.r, R, a, Math.PI - a, false); } }
    const e = new T3.ExtrudeGeometry(s, { depth: width - .12, curveSegments: 10, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelOffset: -.05, bevelSegments: 1 });
    e.translate(0, 0, -(width - .12) / 2); e.rotateY(-Math.PI / 2); const o = new T3.Mesh(e, m); o.castShadow = !ghost; body.add(o);
  };
  const box = (w, h, d, x, y, z, m) => { const o = new T3.Mesh(new T3.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = !ghost; body.add(o); return o; };
  side(def.body, def.w, skin || M.P, !def.track); if (!def.track) for (const c of def.axles) box(def.w - .94, def.r + ARCH, (def.r + ARCH) * 2 + .1, 0, def.r * .5 + .32, c, M.D); side(def.glass, def.gw, glass); side(def.roof, def.gw - .08, skin || M.P);
  for (const [w, h, d, x, y, z, c] of def.boxes) box(w, h, d, x, y, z, M[c]);
  const [hx, hy, hz] = def.head, [tx, ty, tz] = def.tail, brake = [];
  for (const q of [-1, 1]) { box(def.track ? .12 : .38, .13, .08, hx * q, hy, hz, M.H); box(def.track ? .14 : .42, .14, .08, tx * q, ty, tz, M.R); } brake.push(M.R);
  const r = def.r, wide = def.track ? .4 : .28, wheels = [], tyre = new T3.CylinderGeometry(r, r, wide, 14).rotateZ(Math.PI / 2), rim = new T3.CylinderGeometry(r * .6, r * .6, wide + .02, def.rim).rotateZ(Math.PI / 2), x = def.track || def.w / 2 - .13;
  for (const [q, z] of [[-x, def.axles[0]], [x, def.axles[0]], [-x, def.axles[1]], [x, def.axles[1]]]) {
    const w = new T3.Group(), spin = new T3.Group(), a = new T3.Mesh(tyre, M.D); a.castShadow = !ghost; spin.add(a, new T3.Mesh(rim, M.W)); w.add(spin); w.position.set(q, r, z); g.add(w); wheels.push({ w, spin });
  }
  return { group: g, body, wheels, brake, paint: M.P, def, ghost };
}
function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 8, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#ffffff99'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T3.CanvasTexture(c);
}

DE.makeCar = makeCar;
class World {
  constructor(canvas) {
    this.r = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T3.PCFSoftShadowMap;
    this.cam = new T3.PerspectiveCamera(62, 1, .3, 1400); this.scene = new T3.Scene();
    this.hemi = new T3.HemisphereLight(); this.sun = new T3.DirectionalLight();
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .05;
    Object.assign(this.sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 260 });
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.car = makeCar(DE.CARS[0], '#ff4f5e'); this.ghost = makeCar(DE.CARS[0], '#ffffff', true); this.ghost.group.visible = false;
    this.scene.add(this.car.group, this.ghost.group); this.smoke = null;
    this.glow = new T3.Mesh(new T3.PlaneGeometry(4.6, 7.4).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: T3.AdditiveBlending })); this.glow.position.y = .06; this.glow.visible = false; this.car.group.add(this.glow);
    this.initSmoke(); this.initMarks(); this.initNotes(); this.pitch = 0; this.roll = 0; this.shake = 0; this.camDir = null;
  }
  size(w, h, dockPx = 0) {
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75)); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.tall = w < h;
    if (dockPx) this.cam.setViewOffset(w, h, 0, dockPx / 2, w, h); else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }
  // Swap the car, its paint, smoke colour and underglow. smoke, glow and marks may be null.
  dress(def, paint, smoke, glow, marks, wrap = 0) {
    this.marks = marks; this.markMesh.material.opacity = marks ? .8 : .42;
    const skin = def.id + wrap + (wrap ? paint : ''); // the paint is part of the texture, so a wrapped car is rebuilt when it changes
    if (this.skin !== skin) { this.skin = skin; for (const k of ['car', 'ghost']) {
      const old = this[k]; old.group.remove(this.glow); this.scene.remove(old.group); old.group.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      this[k] = makeCar(def, k === 'car' ? paint : '#ffffff', k === 'ghost', wrap); this[k].group.visible = k === 'car'; this.scene.add(this[k].group); if (k === 'car') this.car.group.add(this.glow);
    } }
    if (wrap !== DE.GOLD) this.car.paint.color.set(paint); this.smoke = smoke; this.glow.visible = !!glow; if (glow) this.glow.material.color.set(glow);
  }
  load(t) {
    t = t.view || t; // the race circuit is drawn once, however many laps it has
    this.clearField();
    if (this.stageRoot) { this.scene.remove(this.stageRoot); this.stageRoot.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
    const L = this.look = LOOKS[t.stage.world], root = this.stageRoot = new T3.Group(); this.t = t; this.scene.add(root);
    this.scene.fog = new T3.Fog(L.fog, L.near || 90, L.far || 560);
    this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.amb * 1.6; this.sun.color.set(L.sun); this.sun.intensity = L.light * 1.6;
    this.floats = []; this.sky(L, root); this.land(t, L, root); this.road(t, L, root); this.scenery(t, L, root);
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
    const hs = this.hs = new Float32Array((nx + 1) * (nz + 1)), ds = new Float32Array(hs.length), sea = lowest - (L.drop || 7);
    for (let j = 0, q = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, q++) {
      const x = x0 + i * cell, z = z0 + j * cell; let near = 1e9, sw = 0, sh = 0, low = 1e9;
      for (let k = 0; k < t.n; k += 3) { const d = (t.x[k] - x) ** 2 + (t.z[k] - z) ** 2, w = 1 / (d * d + 1); sw += w; sh += w * t.y[k]; if (d < near) near = d; if (d < 400) low = Math.min(low, t.y[k]); }
      const d = ds[q] = Math.sqrt(near); let h = sh / sw;
      if (d < 11 + t.WALL) h = Math.min(h, low) - .7;
      const e = clamp((d - 8 - t.WALL) / 75, 0, 1), far = clamp((d - 60) / 110, 0, 1), n = noise(x / 46, z / 46) * .7 + noise(x / 17, z / 17) * .3;
      if (L.water) h += e * ((n - .5) * L.hills) - far * 14 + noise(x / 120 + 9, z / 120) * 26 * far;
      else h += e * (n - .25) * L.hills + far * far * noise(x / 70 + 5, z / 70) * L.hills * 2.2;
      // Cut a channel to the sea through each gap in the road.
      for (const q of t.gaps) { const i = Math.round((q.from + q.to) / 2), s = Math.sin(t.h[i]), c = Math.cos(t.h[i]), dx = x - t.x[i], dz = z - t.z[i], al = Math.abs(dx * s + dz * c), ac = Math.abs(dx * c - dz * s); let own = true; if (ac > 22) for (let k = 0; k < t.n && own; k += 5) if (Math.abs(k - i) > 14 && (t.x[k] - x) ** 2 + (t.z[k] - z) ** 2 < 900) own = false; if (own) h -= clamp((13 - al) / 5, 0, 1) * clamp((170 - ac) / 40, 0, 1) * 11; }
      if (t.stage.world === 'canyon') { const s = Math.round(h / 5) * 5; h += (s - h) * e * .75; }
      hs[q] = h;
    }
    const pos = [], col = [], cs = L.ground.map(C), tmp = new T3.Color();
    const at = (i, j) => hs[j * (nx + 1) + i];
    const tri = (a, b, c) => { const m = noise((a[0]) / 22, a[1] / 22), s = Math.abs(at(...a) - at(...b)) + Math.abs(at(...a) - at(...c));
      tmp.lerpColors(cs[0], cs[1], m); if (L.drop && Math.min(at(...a), at(...b), at(...c)) < sea + 3.4) tmp.set('#f4dfa6'); else if (s > 6) tmp.lerp(cs[2], clamp((s - 6) / 5, 0, 1)); tmp.offsetHSL(0, 0, (hash(a[0], b[1] + c[0]) - .5) * .025);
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
    const base = { a: C(L.road), d: C(ROAD.d), i: C(ROAD.i), g: C(ROAD.g), p: C(ROAD.p) }, tmp = new T3.Color(), shade = i => tmp.copy(base[t.surf[i]]).offsetHSL(0, 0, (hash(i, 3) - .5) * .012);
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
    const hot = C('#ffb01f'), red = C('#ff2f4e'), hot2 = C('#fff4e6');
    for (const b of t.boosts) { const bs = b.super; add(strip(t, () => [H - 1, .03, -H + 1, .03], () => bs ? red : hot, b.i, b.i + 4), flatM()); ap = []; ac = []; for (const o of [-3.6, 0, 3.6]) for (const q of [0, 1, 2]) { const [p, c] = arrow(b.i + q, o, 1.4, hot2); ap = ap.concat(p); ac = ac.concat(c); } const m = add(geo(ap, ac), flatM()); m.position.y = .02; }
    // Ramps, and the pads that cut the engine for a moment.
    for (const j of t.jumps) { const top = t.gaps.some(g => g.j === j) ? 1.36 : .9, up = i => clamp(i - j, 0, 3) / 3 * top + .01, end = j + 3;
      add(strip(t, i => [H - .6, up(i), -H + .6, up(i)], i => (i - j) % 2 ? yel : C('#2a1740'), j, end), lit(), true);
      for (const s of [1, -1]) add(strip(t, i => [s * (H - .6), up(i), s * (H - .6), 0], () => K[0], j, end)); 
      const x = t.x[end], z = t.z[end], c = Math.cos(t.h[end]) * (H - .6), q = Math.sin(t.h[end]) * (H - .6), y = t.y[end], hi = top + .01; add(geo([x + c, y + hi, z - q, x - c, y + hi, z + q, x + c, y, z - q, x - c, y + hi, z + q, x - c, y, z + q, x + c, y, z - q], Array.from({ length: 6 }, () => [K[0].r, K[0].g, K[0].b]).flat())); }
    for (const g of t.gaps) this.gap(t, g, L, root);
    for (const c of t.cuts) add(strip(t, () => [H - 1, .03, -H + 1, .03], i => (i - c) % 2 ? white : C('#19b5c9'), c, c + 3), flatM());
    // Start line, finish line and gates.
    for (const i of new Set([t.start, t.finish])) for (let c = 0; c < 12; c++) for (let r = 0; r < 2; r++) { const w = (H - .8) / 6, o = -H + .8 + c * w, g = strip(t, () => [o + w, .04, o, .04], () => (c + r) % 2 ? white : C('#2a1740'), i + r, i + r + 1); add(g); }
    const post = flat('#2a1740'), gate = (i, text, bg, ink) => { const g = new T3.Group(); for (const s of [-1, 1]) { const p = new T3.Mesh(new T3.BoxGeometry(.7, 9, .7), post); p.position.set(s * (W + .7), 3.5, 0); p.castShadow = true; g.add(p); }
      const b = banner(text, bg, ink, (W + 1) * 2); b.position.y = 7; b.rotation.y = Math.PI; g.add(b); g.position.set(t.x[i], t.y[i], t.z[i]); g.rotation.y = t.h[i]; root.add(g); };
    gate(t.start + 3, t.loop ? 'NEON 100' : 'START', '#fff4e6', '#2a1740'); if (!t.loop) gate(t.finish, 'FINISH', '#ff4f5e', '#fff4e6'); t.cps.forEach((i, n) => gate(i, 'CHECK ' + (n + 1), '#1496a8', '#fff4e6'));
  }
  // The ends of a broken road, and whatever is floating in the gap.
  gap(t, g, L, root) {
    const a = Math.ceil(g.from - .7), b = Math.ceil(g.to), W = t.WALL + .5, face = C(L.rock);
    for (const i of [a, b]) { const c = Math.cos(t.h[i]) * W, s = Math.sin(t.h[i]) * W, x = t.x[i], y = t.y[i], z = t.z[i]; root.add(new T3.Mesh(geo([x + c, y, z - s, x - c, y, z + s, x + c, y - 12, z - s, x - c, y, z + s, x - c, y - 12, z + s, x + c, y - 12, z - s], Array.from({ length: 6 }, () => [face.r, face.g, face.b]).flat()), new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }))); }
    const i = Math.round((g.from + g.to) / 2), o = new T3.Group(), box = (w, h, d, x, y, z, c) => { const m = new T3.Mesh(new T3.BoxGeometry(w, h, d), flat(c)); m.position.set(x, y, z); m.castShadow = true; o.add(m); return m; }, kind = (g.j + t.stage.id.charCodeAt(1)) % 3;
    if (kind === 0) { // a fishing boat
      const hull = new T3.Mesh(new T3.CylinderGeometry(3.4, 2, 2.6, 4, 1).rotateY(Math.PI / 4).scale(2.1, 1, .95), flat('#ff4f5e')); hull.position.y = .5; o.add(hull); box(9.4, .35, 4.2, 0, 1.9, 0, '#fff4e6'); box(3, 1.9, 2.6, -1.6, 2.9, 0, '#fff4e6'); box(3.4, .3, 3, -1.6, 4, 0, '#12a5b8'); box(1.2, .8, 1, 2.6, 2.4, .6, '#ffb01f'); box(1.2, .8, 1, 3.4, 2.4, -.8, '#ffb01f');
    } else if (kind === 1) { // a whale
      const m = flat('#3f6f9c'), body = new T3.Mesh(new T3.IcosahedronGeometry(3, 1).scale(2.1, .85, 1.05), m); body.position.y = .6; o.add(body); const belly = new T3.Mesh(new T3.IcosahedronGeometry(2.9, 1).scale(2, .6, 1), flat('#d6ecf5')); belly.position.y = -.2; o.add(belly);
      for (const s of [1, -1]) { const f = box(1.2, .3, 2.6, -7.4, 2.4, s * 1.2, '#3f6f9c'); f.rotation.y = s * .6; const e = new T3.Mesh(new T3.SphereGeometry(.24, 8, 6), new T3.MeshBasicMaterial({ color: '#2a1740' })); e.position.set(4.6, 1.2, s * 2.1); o.add(e); } box(2.6, .8, .8, -6.4, 1.6, 0, '#3f6f9c').rotation.z = -.5; const spout = new T3.Mesh(new T3.ConeGeometry(.9, 2, 7).rotateX(Math.PI), new T3.MeshBasicMaterial({ color: '#e9fbff', transparent: true, opacity: .8 })); spout.position.set(2, 4, 0); o.add(spout);
    } else { // a raft with a hut
      for (let q = -2; q <= 2; q++) { const l = new T3.Mesh(new T3.CylinderGeometry(.55, .55, 11, 7).rotateZ(Math.PI / 2), flat('#a8703f')); l.position.set(0, .3, q * 1.15); o.add(l); } box(3.6, 2.2, 3.4, -1.4, 2, 0, '#e6c07a'); const r = new T3.Mesh(new T3.ConeGeometry(3.4, 1.7, 4).rotateY(Math.PI / 4), flat('#c98a3f')); r.position.set(-1.4, 3.9, 0); o.add(r); box(1, 1.4, 1, 3, 1.4, 1, '#d9203c');
    }
    o.position.set(t.x[i], this.sea, t.z[i]); o.rotation.y = t.h[i]; root.add(o); (this.floats ||= []).push({ o, y: this.sea, p: g.j });
  }
  scenery(t, L, root) {
    const R = rng(t.stage.id.charCodeAt(0) * 91 + t.stage.id.charCodeAt(1)), [x0, z0, w, d] = this.box, o = new T3.Object3D(), kind = t.stage.world;
    this.trains = []; if (!t.gaps.length) this.floats = []; if (kind === 'downtown') { DE.downtown(this, t, L, root, R); }
    const spots = []; for (let i = 0; kind !== 'downtown' && i < 2600 && spots.length < 850; i++) { const x = x0 + R() * w, z = z0 + R() * d, g = this.ground(x, z); if (g && g.d > 19 && g.h > this.sea + 1.5 && (g.d < 110 || R() < .35)) spots.push([x, g.h, z, g.d, R()]); }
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
    } else if (kind === 'island') {
      const palms = rest.filter((s, i) => i % 5 < 3), k = s => .8 + s[4] * .6; inst(new T3.CylinderGeometry(.18, .34, 7, 6).translate(0, 3.5, 0).rotateZ(.14), flat('#b08050'), palms, (s, o) => at(o, s, -.4, k(s)));
      const leaf = new T3.ConeGeometry(.75, 4, 4).scale(1, 1, .22).translate(0, 2, 0), crown = []; for (let q = 0; q < 7; q++) { const g = leaf.clone().rotateX(1.95 + (q % 2) * .2).rotateY(q / 7 * 6.283).toNonIndexed(); crown.push(...g.attributes.position.array); } inst(geo(crown), vary(flat('#2fa85a', { side: T3.DoubleSide })), palms, (s, o) => { at(o, s, 6.5, k(s)); const a = s[4] * 40, r = -.95 * k(s); o.position.x += Math.cos(a) * r; o.position.z -= Math.sin(a) * r; });
      const huts = rest.filter((s, i) => i % 11 === 4 && s[3] > 24 && s[3] < 90); inst(new T3.CylinderGeometry(2.8, 2.8, 3.4, 8), vary(flat('#f0d59a')), huts, (s, o) => at(o, s, 1.2, 1)); inst(new T3.ConeGeometry(4.3, 3.4, 8), flat('#c98a3f'), huts, (s, o) => at(o, s, 4.6, 1));
      const bush = rest.filter((s, i) => i % 5 === 3); inst(new T3.IcosahedronGeometry(1.3), vary(flat('#3f9e4c')), bush, (s, o) => { at(o, s, .4, k(s)); o.scale.y *= .7; });
      const shades = rest.filter((s, i) => i % 5 === 4 && s[1] < this.sea + 6); inst(new T3.CylinderGeometry(.06, .06, 2.6, 5), flat('#fff4e6'), shades, (s, o) => at(o, s, 1.2, 1)); inst(new T3.ConeGeometry(1.9, .9, 8), new T3.MeshLambertMaterial({ flatShading: true }), shades, (s, o) => { at(o, s, 2.8, 1); }); { const m = root.children[root.children.length - 1]; if (m.isInstancedMesh) shades.forEach((s, i) => m.setColorAt(i, C(['#ff4f5e', '#ffd21f', '#19b5c9', '#ff8a1f'][i % 4]))); }
      const boats = []; for (let i = 0; i < 400 && boats.length < 26; i++) { const x = x0 + R() * w, z = z0 + R() * d, g = this.ground(x, z); if (g && g.h < this.sea - 1 && g.d > 45) boats.push([x, this.sea, z, 0, R()]); }
      inst(new T3.CylinderGeometry(1.7, 1, 1.2, 4).rotateY(Math.PI / 4).scale(2, 1, .8), flat('#fff4e6'), boats, (s, o) => at(o, s, .4, 1)); inst(new T3.BufferGeometry().copy(geo([-.2, 1, 0, -.2, 8, 0, 2.8, 1.6, 0, -.5, 1.4, 0, -.5, 6.5, 0, -2.4, 1.6, 0])), new T3.MeshLambertMaterial({ side: T3.DoubleSide, color: '#ff6f61' }), boats, (s, o) => at(o, s, 0, 1));
    } else if (kind === 'canyon') {
      const cactus = rest.filter((s, i) => i % 3 === 0), mesa = rest.filter((s, i) => i % 9 === 1 && s[3] > 55), bush = rest.filter((s, i) => i % 3 === 2), k = s => .7 + s[4] * .8;
      const cm = vary(flat('#3f8f6a')); inst(new T3.CylinderGeometry(.42, .5, 5, 7), cm, cactus, (s, o) => at(o, s, 2.3, k(s)));
      inst(new T3.BoxGeometry(2.8, .5, .5), cm, cactus, (s, o) => at(o, s, 2.4, k(s))); inst(new T3.BoxGeometry(.5, 1.9, .5).translate(1.3, 0, 0), cm, cactus, (s, o) => at(o, s, 3.3, k(s)));
      inst(new T3.IcosahedronGeometry(1), vary(flat('#c9b04a')), bush, (s, o) => { at(o, s, .3, k(s)); o.scale.y *= .6; });
      for (const [r, h, y, c] of [[9, 26, 11, '#c65f35'], [8.2, 9, 28, '#e88a4c'], [8.8, 5, 34, '#a84728']]) inst(new T3.CylinderGeometry(r * .86, r, h, 8), vary(flat(c)), mesa, (s, o) => at(o, s, y, .7 + s[4] * .9));
    } else if (kind === 'arena') {
      // Grandstands full of people, floodlights and flags.
      const pos = [], col = [], cube = (x, y, z, w, h, d, c) => { const b = new T3.BoxGeometry(w, h, d).toNonIndexed(); b.translate(x, y, z); pos.push(...b.attributes.position.array); for (let i = 0; i < 36; i++) col.push(c.r, c.g, c.b); };
      const crowd = ['#ff4f5e', '#ffd21f', '#19b5c9', '#fff4e6', '#ff3d8b', '#7b4dff'].map(C), step = [C('#4a4f8c'), C('#5b61a3')];
      for (let r = 0; r < 6; r++) { cube(0, r * .55, r * 1.5, 26, 2 + r * 1.1, 1.5, step[r % 2]); for (let i = 0; i < 17; i++) if (R() < .8) cube(-12 + i * 1.5, 1.5 + r * 1.1, r * 1.5, .6, 1, .5, crowd[R() * 6 | 0]); }
      cube(0, 11, 5, 27, .4, 11, C('#fff4e6')); for (const x of [-12.5, 12.5]) cube(x, 5.5, 9, .5, 11, .5, C('#2a1740'));
      const g = geo(pos, col), stands = [], towers = [];
      for (let i = 14; i < t.n - 20; i += 9) for (const s of [1, -1]) { const x = t.x[i] + Math.cos(t.h[i]) * s * 21, z = t.z[i] - Math.sin(t.h[i]) * s * 21, a = Math.atan2(x - t.x[i], z - t.z[i]);
        let near = 1e9; for (let q = 0; q < t.n; q += 2) for (const w of [-13, 0, 13]) for (const u of [0, 10]) near = Math.min(near, Math.hypot(t.x[q] - (x + Math.cos(a) * w + Math.sin(a) * u), t.z[q] - (z - Math.sin(a) * w + Math.cos(a) * u)));
        if (near < 14 || stands.some(p => Math.hypot(p[0] - x, p[2] - z) < 32)) continue; (stands.length % 3 === 2 ? towers : stands).push([x, t.y[i] - .6, z, a]); if (stands.length % 3 === 2 && towers.length) stands.push([x, -999, z, a]); }
      const sm = new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true }); inst(g, sm, stands, (s, o) => { o.rotation.y = s[3]; at(o, s, 0, 1); });
      inst(new T3.CylinderGeometry(.4, .7, 26, 6), flat('#8a8fc4'), towers, (s, o) => { o.rotation.y = s[3]; at(o, s, 13, 1); }); inst(new T3.BoxGeometry(9, 4.5, .6), new T3.MeshBasicMaterial({ color: '#fffbe6' }), towers, (s, o) => { o.rotation.y = s[3]; at(o, s, 27, 1); });
      const flags = rest.filter((s, i) => i % 5 === 0); inst(new T3.CylinderGeometry(.1, .1, 9, 5), flat('#fff4e6'), flags, (s, o) => { o.rotation.y = 0; at(o, s, 4.5, 1); }); inst(new T3.BoxGeometry(2.6, 1.6, .08).translate(1.3, 0, 0), flat('#ff3d8b'), flags, (s, o) => { o.rotation.y = 0; at(o, s, 8.1, 1); });
      const trees = rest.filter((s, i) => i % 5 === 2); inst(new T3.CylinderGeometry(.25, .4, 3, 5), flat('#5a3f66'), trees, (s, o) => at(o, s, 1.3, 1)); inst(new T3.IcosahedronGeometry(2.4), vary(flat('#3fb877')), trees, (s, o) => at(o, s, 4, .8 + s[4] * .5));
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
  // Banknotes for the money trail: they fly up behind the tyres and flutter down.
  initNotes() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#2fae5f'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#d6f7dc'; g.lineWidth = 4; g.strokeRect(6, 6, 116, 52); g.fillStyle = '#d6f7dc'; g.beginPath(); g.arc(64, 32, 18, 0, 7); g.fill(); g.strokeStyle = '#1d7a41'; g.lineWidth = 5; g.beginPath(); g.arc(70, 38, 12, Math.PI, Math.PI * 1.5); g.stroke(); g.fillStyle = '#d6f7dc'; for (const x of [18, 100]) g.fillRect(x, 27, 10, 10);
    const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const N = 140; this.notes = Array.from({ length: N }, () => ({ life: 0 })); this.noteI = 0; this.noteO = new T3.Object3D(); this.noteO.scale.setScalar(0); this.noteO.updateMatrix();
    const m = this.noteMesh = new T3.InstancedMesh(new T3.PlaneGeometry(.62, .31), new T3.MeshBasicMaterial({ map: t, side: T3.DoubleSide }), N); for (let i = 0; i < N; i++) m.setMatrixAt(i, this.noteO.matrix); m.frustumCulled = false; this.scene.add(m);
  }
  throwNote(x, y, z, car) { const r = () => Math.random() - .5; Object.assign(this.notes[this.noteI++ % this.notes.length], { life: 1.9, x, y, z, vx: Math.sin(car.dir) * car.v * .3 + r() * 5, vy: 2.5 + Math.random() * 3.5, vz: Math.cos(car.dir) * car.v * .3 + r() * 5, a: r() * 6, b: r() * 6, s: 4 + Math.random() * 7, floor: car.y + .06 }); }
  moveNotes(dt) {
    let any = false; const o = this.noteO; this.notes.forEach((n, i) => { if (n.life <= 0) return; any = true; n.life -= dt; n.vx *= 1 - 1.6 * dt; n.vz *= 1 - 1.6 * dt; n.vy = Math.max(-1.5, n.vy - 7 * dt); const down = n.y <= n.floor && n.vy < 0; if (!down) { n.x += n.vx * dt; n.y += n.vy * dt; n.z += n.vz * dt; n.a += n.s * dt; n.b += n.s * .6 * dt; }
      o.position.set(n.x, Math.max(n.y, n.floor), n.z); down ? o.rotation.set(-Math.PI / 2, 0, n.b) : o.rotation.set(n.a, n.b, 0); o.scale.setScalar(n.life <= 0 ? 0 : Math.min(1, n.life * 3)); o.updateMatrix(); this.noteMesh.setMatrixAt(i, o.matrix); }); if (any) this.noteMesh.instanceMatrix.needsUpdate = true;
  }
  puff(x, y, z, vx, vz, s) { const p = this.puffs[this.nextPuff++ % this.puffs.length]; Object.assign(p, { x, y, z, vx, vz, s, life: 1 }); }
  initMarks() {
    const N = this.markN = 1600, g = this.markG = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(N * 12), 3)); g.setAttribute('color', new T3.BufferAttribute(new Float32Array(N * 12), 3)); const idx = []; for (let i = 0; i < N; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(idx);
    const m = this.markMesh = new T3.Mesh(g, new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .42, depthWrite: false, side: T3.DoubleSide })); m.frustumCulled = false; this.scene.add(m); this.markI = 0; this.lastMark = [null, null];
  }
  clearMarks() { this.markG.attributes.position.array.fill(0); this.markG.attributes.position.needsUpdate = true; this.lastMark = [null, null]; }
  cut() { this.camDir = null; this.lastMark = [null, null]; }
  effects(dt, car, inp) {
    const s = Math.sin(car.h), c = Math.cos(car.h), slip = Math.abs(car.beta), hot = car.slide && !car.fly && slip > .12, surf = car.surf;
    this.smokeM.uniforms.c.value.set(this.smoke && surf !== 'd' ? this.smoke : surf === 'd' ? '#e0a878' : surf === 'i' ? '#e8f8ff' : '#fff6f0');
    [.8, -.8].forEach((side, w) => {
      const x = car.x + c * side - s * 1.3, z = car.z - s * side - c * 1.3, y = car.y;
      if (!hot) { this.lastMark[w] = null; return; }
      if (Math.random() < dt * 60 * .55) this.puff(x, y + .3, z, Math.sin(car.dir) * car.v * .25 + (Math.random() - .5) * 2, Math.cos(car.dir) * car.v * .25 + (Math.random() - .5) * 2, .6 + slip);
      const l = this.lastMark[w], px = Math.cos(car.dir) * .15, pz = -Math.sin(car.dir) * .15, now = [x - px, y + .045, z - pz, x + px, y + .045, z + pz];
      if (l && Math.hypot(now[0] - l[0], now[2] - l[2]) < .5) return;
      if (l) { const a = this.markG.attributes.position, q = (this.markI++ % this.markN) * 12; a.array.set(l, q); a.array.set(now, q + 6); a.needsUpdate = true; const k = this.markG.attributes.color, m = this.markC ||= new T3.Color(); this.marks === 'money' ? m.set(this.markI % 6 < 4 ? '#2fae5f' : '#c9f5d2') : this.marks === 'rainbow' ? m.setHSL(this.markI / 90 % 1, .95, .6) : m.set(this.marks || '#1b1626'); for (let n = 0; n < 12; n += 3) m.toArray(k.array, q + n); k.needsUpdate = true; }
      this.lastMark[w] = now;
    });
    if (this.marks === 'money' && hot && Math.random() < dt * 34) this.throwNote(car.x + c * (Math.random() < .5 ? .8 : -.8) - s * 1.6, car.y + .4, car.z - s * .8 - c * 1.6, car);
    if (car.wet) { this.cut(); for (let i = 0; i < 30; i++) this.puff(car.x + (Math.random() - .5) * 6, car.y + Math.random() * 3, car.z + (Math.random() - .5) * 6, (Math.random() - .5) * 12, (Math.random() - .5) * 12, 1.4); }
    if (car.landed > .3) { this.shake = .5; for (let i = 0; i < 10; i++) this.puff(car.x + (Math.random() - .5) * 2, car.y + .2, car.z + (Math.random() - .5) * 2, (Math.random() - .5) * 8, (Math.random() - .5) * 8, 1); }
    if (car.hit > 1.5) { this.shake = Math.min(1, car.hit / 9); for (let i = 0; i < 6; i++) this.puff(car.x, car.y + .5, car.z, (Math.random() - .5) * 9, (Math.random() - .5) * 9, .5); }
  }
  pose(m, x, y, z, h, grade = 0) { m.group.position.set(x, y, z); m.group.rotation.set(-Math.atan(grade) * Math.cos(0), h, 0, 'YXZ'); }
  frame(dt, car, inp, menu) {
    const m = this.car, t = this.t; this.time = (this.time || 0) + dt;
    this.pose(m, car.x, car.y + car.air, car.z, car.h, car.grade * Math.cos(car.h - car.roadH));
    const acc = (inp.gas ? -.014 : .006) + (inp.brake ? .025 : 0), lean = car.fly ? -car.vy * .025 : car.air ? -.14 : 0;
    this.tilt = (this.tilt || 0) + (lean - (this.tilt || 0)) * Math.min(1, 8 * dt); m.group.rotation.x += this.tilt; this.pitch += (acc - this.pitch) * Math.min(1, 8 * dt); this.roll += (clamp(car.beta * .08 + car.yaw * .01, -.05, .05) - this.roll) * Math.min(1, 9 * dt);
    m.body.rotation.set(this.pitch, 0, this.roll);
    m.wheels.forEach(({ w, spin }, i) => { spin.rotation.x += (i > 1 && car.slide ? car.v * 1.5 + 8 : car.v) * dt / m.def.r; if (i < 2) w.rotation.y = clamp(car.slide ? -car.beta * .85 + car.steer * .15 : car.steer * .45, -.7, .7); });
    m.brake.forEach(b => b.color.set(inp.brake || inp.hand ? '#ff3048' : '#a3142c'));
    this.moveNotes(dt);
    const pa = this.smokeG.attributes.position, aa = this.smokeG.attributes.a;
    this.puffs.forEach((p, i) => { if (p.life > 0) { p.life -= dt / 1.15; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * 1.1; p.vx *= 1 - dt * 2; p.vz *= 1 - dt * 2; } pa.setXYZ(i, p.x, p.y, p.z); aa.setXY(i, p.s * (1 + (1 - p.life) * 2.6), Math.max(0, p.life) ** 1.3 * .3); }); pa.needsUpdate = aa.needsUpdate = true;
    const cam = this.cam; let fov = 60;
    if (menu) {
      const a = this.time * .22 + 2.4; cam.position.set(car.x + Math.sin(a) * 9.5, car.y + 3.4, car.z + Math.cos(a) * 9.5); cam.lookAt(car.x, car.y + .9, car.z); fov = this.tall ? 66 : 46;
    } else {
      const want = car.v > 3 ? car.dir + Math.sin(car.beta) * (car.style === 'aggressive' ? .3 : .55) : car.h; if (this.camDir === null) this.camDir = want;
      this.camDir += DE.wrap(want - this.camDir) * Math.min(1, (car.style === 'aggressive' ? 5 : 6.5) * dt); this.shake = Math.max(0, this.shake - dt * 3);
      const back = 7.2 + car.v * .035, s = Math.sin(this.camDir), c = Math.cos(this.camDir), j = this.reduced ? 0 : this.shake * .35;
      this.lift = (this.lift || 0) + (car.air * .6 - (this.lift || 0)) * Math.min(1, 7 * dt);
      cam.position.set(car.x - s * back + (Math.random() - .5) * j, car.y + this.lift + 3.1 + (Math.random() - .5) * j - car.grade * back * .7, car.z - c * back);
      cam.lookAt(car.x + s * 5, car.y + this.lift + 1.1 + car.grade * 5, car.z + c * 5); fov = (this.tall ? 74 : 60) + clamp(car.v - 15, 0, 32) * .45 + (car.boost > 0 ? 5 : 0);
    }
    this.fov = this.fov ? this.fov + (fov - this.fov) * Math.min(1, 5 * dt) : fov; cam.fov = this.fov; cam.updateProjectionMatrix();
    this.smokeM.uniforms.h.value = this.r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360));
    for (const q of this.floats) { q.o.position.y = q.y + Math.sin(this.time * 1.4 + q.p) * .18; q.o.rotation.z = Math.sin(this.time * 1.1 + q.p) * .03; }
    for (const q of this.trains) { q.m.position.x = (this.time * 26 + q.o) % 360 - 180; q.m.visible = Math.abs(q.m.position.x) < 96; }
    this.skyMesh.position.copy(cam.position);
    const L = this.look.sunAt, n = 110 / Math.hypot(...L); this.sun.target.position.set(car.x, car.y, car.z); this.sun.position.set(car.x + L[0] * n, car.y + L[1] * n, car.z + L[2] * n);
    this.r.render(this.scene, cam);
  }
}
DE.World = World;
}
