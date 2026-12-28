// Downtown: a wet city street at night, with lit shops, tall signs, a railway overhead and a red tower at the end of the road.
{
const T3 = THREE, C = c => new T3.Color(c), JP = '"Dela Gothic One", "Yu Gothic", "Hiragino Sans", "Noto Sans JP", sans-serif';
const SHOPS = [['ラーメン', '#ff4f5e', '#fff4e6'], ['寿司', '#fff4e6', '#1c4fd1'], ['酒場', '#ff8a1f', '#2a1740'], ['薬', '#19b56a', '#ffffff'], ['喫茶', '#ffd21f', '#5a2a1a'], ['ゲーム', '#8a3dff', '#ffffff'], ['本', '#19b5c9', '#10143a'], ['焼鳥', '#d9203c', '#ffe08a']];
const SIGNS = [['カラオケ', '#ff2f8b', '#ffffff'], ['ラーメン', '#fff4e6', '#d9203c'], ['酒場', '#ffb01f', '#2a1740'], ['時計', '#10143a', '#4fe3ff'], ['古着', '#19b5c9', '#ffffff'], ['餃子屋', '#d9203c', '#ffd21f'], ['電器', '#ffd21f', '#1c4fd1'], ['ゲーム', '#5a2fe0', '#7dffcf'], ['駐車場', '#1c4fd1', '#ffffff'], ['花屋', '#ff9ac4', '#7a1f56'], ['楽', '#0fae7a', '#ffffff'], ['湯', '#ffffff', '#1c4fd1']];
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return t; };

function windowsTexture(R) { // 8 by 8 windows, some lit; repeats up and along each building
  return tex(512, 512, g => { g.fillStyle = '#5b5688'; g.fillRect(0, 0, 512, 512); const lit = ['#ffe3a0', '#ffd07a', '#bfe6ff', '#fff2cf', '#ff9fc6'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = R() < .46 ? lit[R() * 5 | 0] : ['#26264f', '#2f3060', '#1f2147'][R() * 3 | 0]; g.fillRect(x * 64 + 9, y * 64 + 12, 46, 38); g.fillStyle = '#46417a'; g.fillRect(x * 64 + 31, y * 64 + 12, 3, 38); g.fillStyle = '#6d679c'; g.fillRect(x * 64 + 5, y * 64 + 52, 54, 5); } });
}
const shopTexture = () => tex(2048, 256, g => SHOPS.forEach(([t, bg, ink], i) => { const x = i * 256;
  g.fillStyle = '#ffe9b8'; g.fillRect(x, 0, 256, 256); g.fillStyle = bg; g.fillRect(x, 0, 256, 84); g.fillStyle = ink; g.font = `58px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, 46, 236);
  for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#fff4e6' : bg; g.beginPath(); g.moveTo(x + k * 32, 84); g.lineTo(x + k * 32 + 32, 84); g.lineTo(x + k * 32 + 32, 108); g.arc(x + k * 32 + 16, 108, 16, 0, Math.PI); g.fill(); }
  g.fillStyle = '#7a4a5c'; for (const k of [0, 84, 168, 248]) g.fillRect(x + k, 124, 8, 132); g.fillStyle = '#c98a6a'; g.fillRect(x + 8, 200, 76, 56); g.fillRect(x + 176, 200, 72, 56); g.fillStyle = '#ff9f6b'; for (let k = 0; k < 5; k++) { g.fillRect(x + 16 + k * 13, 172, 8, 28); g.fillRect(x + 184 + k * 12, 178, 7, 22); } g.fillStyle = '#fff7de'; g.fillRect(x + 98, 132, 64, 124); }));
const signTexture = () => tex(1536, 512, g => SIGNS.forEach(([t, bg, ink], i) => { const x = i * 128, n = [...t], s = Math.min(100, 440 / n.length); g.fillStyle = ink; g.fillRect(x, 0, 128, 512); g.fillStyle = bg; g.fillRect(x + 7, 7, 114, 498); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${s * .92}px ${JP}`; const top = 256 - (n.length - 1) * s / 2; n.forEach((ch, k) => { g.save(); g.translate(x + 64, top + k * s); if (ch === 'ー') g.rotate(Math.PI / 2); g.fillText(ch, 0, 4); g.restore(); }); }));

DE.downtown = (w, t, L, root, R) => {
  const X = t.WALL - 9, H = t.HALF; // how much wider this road is than a normal stage
  const at = (i, off, along = 0) => { const s = Math.sin(t.h[i]), c = Math.cos(t.h[i]); return [t.x[i] + c * off + s * along, t.y[i], t.z[i] - s * off + c * along]; };
  const batch = () => ({ p: [], uv: [], c: [] }), walls = batch(), shops = batch(), signs = batch(), solid = batch(), pools = batch();
  const quad = (b, A, B, D, E, uv, col) => { for (const [P, u] of [[A, 0], [B, 1], [D, 2], [A, 0], [D, 2], [E, 3]]) { b.p.push(...P); b.uv.push(...uv[u]); b.c.push(col.r, col.g, col.b); } };
  // A box standing on the ground: centre, half sizes and the way it faces.
  const F = (x, z, a) => (u, y, v) => [x + Math.cos(a) * u + Math.sin(a) * v, y, z - Math.sin(a) * u + Math.cos(a) * v];
  const box = (b, f, u0, u1, y0, y1, v0, v1, col, cell) => { const U = (a, c) => cell ? [[0, 0], [Math.round((a) / cell) / 8, 0], [Math.round((a) / cell) / 8, Math.round(c / cell) / 8], [0, Math.round(c / cell) / 8]] : [[.01, .01], [.01, .01], [.01, .01], [.01, .01]], k = (m) => col.clone().multiplyScalar(m), h = y1 - y0;
    quad(b, f(u0, y0, v1), f(u1, y0, v1), f(u1, y1, v1), f(u0, y1, v1), U(u1 - u0, h), k(1)); quad(b, f(u1, y0, v0), f(u0, y0, v0), f(u0, y1, v0), f(u1, y1, v0), U(u1 - u0, h), k(1));
    quad(b, f(u1, y0, v1), f(u1, y0, v0), f(u1, y1, v0), f(u1, y1, v1), U(v1 - v0, h), k(.74)); quad(b, f(u0, y0, v0), f(u0, y0, v1), f(u0, y1, v1), f(u0, y1, v0), U(v1 - v0, h), k(.74)); quad(b, f(u0, y1, v1), f(u1, y1, v1), f(u1, y1, v0), f(u0, y1, v0), U(0, 0), k(.55)); };
  const roadGap = (x, z) => { let m = 1e9; for (let q = 0; q < t.n; q += 2) m = Math.min(m, (t.x[q] - x) ** 2 + (t.z[q] - z) ** 2); return Math.sqrt(m); };
  const lines = t.bridges.map(i => [t.x[i], t.z[i], Math.sin(t.h[i]), Math.cos(t.h[i])]), underLine = (x, z, r) => lines.some(([a, b, s, c]) => Math.abs((x - a) * s + (z - b) * c) < 5 + r && Math.abs((x - a) * c - (z - b) * s) < 130);
  const placed = [], tints = ['#c9b8ff', '#ffc4d8', '#a8c8ff', '#ffd9b0', '#b0f0e4', '#e0d4ff'].map(C), dark = C('#2a1740'), W = C('#ffffff');
  const fits = (f, hw, d, gap) => { for (const u of [-hw, 0, hw]) for (const v of [-d, -d / 2, 0]) { const p = f(u, 0, v); if (roadGap(p[0], p[2]) < gap || underLine(p[0], p[2], 1)) return false; } const p = f(0, 0, -d / 2), r = Math.hypot(hw, d / 2) * .84; if (placed.some(q => Math.hypot(q[0] - p[0], q[1] - p[2]) < q[2] + r)) return false; placed.push([p[0], p[2], r]); return true; };
  const glowPool = (i, s, col) => { const a = at(i, s * (H - .1), -1.7), b = at(i, s * (H - .1), 1.7), c = at(i, s * .6, 1.2), d = at(i, s * .6, -1.2); for (const p of [a, b, c, d]) p[1] += .028; quad(pools, a, b, c, d, [[0, 1], [1, 1], [1, 0], [0, 0]], col); };
  // Front row: shops on the ground floor, windows above, signs hanging over the pavement.
  for (const s of [1, -1]) for (let i = 4; i < t.n - 4; i += 2) {
    const hw = 4.5 + (R() * 4 | 0), d = 11 + R() * 5, p = at(i, s * (15.2 + X)), a = Math.atan2(t.x[i] - p[0], t.z[i] - p[2]), f = F(p[0], p[2], a); if (!fits(f, hw, d, 14 + X)) continue;
    const y = t.y[i] - .7, h = 13 + R() * R() * 34, tint = tints[R() * 6 | 0], n = R() * 8 | 0, wide = Math.max(1, Math.round(hw / 3.4));
    box(walls, f, -hw, hw, y, y + h, -d, 0, tint, 3);
    for (let q = 0; q < wide; q++) { const u0 = -hw + q * 2 * hw / wide + .15, u1 = -hw + (q + 1) * 2 * hw / wide - .15, m = (n + q * 3) % 8; quad(shops, f(u0, y, .12), f(u1, y, .12), f(u1, y + 4.4, .12), f(u0, y + 4.4, .12), [[m / 8 + .001, 0], [(m + 1) / 8 - .001, 0], [(m + 1) / 8 - .001, 1], [m / 8 + .001, 1]], W); }
    glowPool(i, s, C(SHOPS[n][1]).lerp(C('#ffb060'), .35)); box(solid, f, -hw, hw, y + 4.4, y + 4.75, -.2, .9, C('#6a4f8c'));
    for (const e of R() < .75 ? [1, -1] : [1]) { const m = R() * 12 | 0, u = e * (hw - .5), y0 = y + 5.6, hh = Math.min(h - 6.5, 6.4), uv = [[m / 12, 0], [(m + 1) / 12, 0], [(m + 1) / 12, 1], [m / 12, 1]]; if (hh < 4) continue;
      for (const q of [.09, -.09]) { const A = f(u + q, y0, .25), B = f(u + q, y0, .25 + hh * .25), D = f(u + q, y0 + hh, .25 + hh * .25), E = f(u + q, y0 + hh, .25); q > 0 ? quad(signs, B, A, E, D, uv, W) : quad(signs, A, B, D, E, uv, W); }
      if (R() < .5) glowPool(Math.min(t.n - 3, i + (e > 0 ? 1 : 0)), s, C(SIGNS[m][1])); }
    if (R() < .4) { box(solid, f, -1.2, 1.2, y + h, y + h + 2, -6, -3.6, C('#4a4478')); }
    if (h > 26 && R() < .8) { const m = R() * 8 | 0; quad(shops, f(-hw + .4, y + h - 4.8, .16), f(hw - .4, y + h - 4.8, .16), f(hw - .4, y + h - 1, .16), f(-hw + .4, y + h - 1, .16), [[m / 8 + .001, .68], [(m + 1) / 8 - .001, .68], [(m + 1) / 8 - .001, 1], [m / 8 + .001, 1]], W); }
    if (R() < .22) { const c = R() < .5 ? C('#e0263f') : C('#f4f0ff'); box(solid, f, -hw + .4, -hw + 1.6, y, y + 2.1, .5, 1.3, c); quad(solid, f(-hw + .52, y + .9, 1.32), f(-hw + 1.48, y + .9, 1.32), f(-hw + 1.48, y + 1.95, 1.32), f(-hw + .52, y + 1.95, 1.32), [[0, 0], [0, 0], [0, 0], [0, 0]], C('#dff6ff')); }
  }
  // Taller blocks behind.
  for (const off of [34 + X, 56 + X, 84 + X]) for (const s of [1, -1]) for (let i = 2; i < t.n; i += 5) { const hw = 7 + R() * 5, d = 16, p = at(i, s * off), f = F(p[0], p[2], Math.atan2(t.x[i] - p[0], t.z[i] - p[2])); if (fits(f, hw, d, 24 + X)) box(walls, f, -hw, hw, t.y[i] - 1, t.y[i] + 24 + R() * 46, -d, 0, tints[R() * 6 | 0].clone().multiplyScalar(.8), 3); }
  // Scramble crossings: stripes across both ways, and an X through the middle.
  for (const i of t.crossings) for (const [cx, turn, len] of [[-7 - X, 0, H * 2 - 2], [7 + X, 0, H * 2 - 2], [0, .62, H * 2], [0, -.62, H * 2]]) for (let q = -len / 2; q < len / 2; q += 1.25) { const off = q * Math.cos(turn), al = cx + q * Math.sin(turn); if (Math.abs(off) > H - .9) continue; const o = [at(i, off - .32, al - 1.7), at(i, off + .32, al - 1.7), at(i, off + .32, al + 1.7), at(i, off - .32, al + 1.7)]; for (const p of o) p[1] += .036; quad(solid, ...o, [[0, 0], [0, 0], [0, 0], [0, 0]], C('#e9e2ff')); }
  // Railway bridges, each with a train going over.
  w.trains = []; for (const i of t.bridges) { const f = F(t.x[i], t.z[i], t.h[i]), y = t.y[i], steel = C('#3f6f7c'); box(solid, f, -115, 115, y + 8.2, y + 9.4, -3, 3, steel); for (const v of [-3.1, 3]) box(solid, f, -115, 115, y + 9.4, y + 10.2, v, v + .15, C('#6fb0b8')); for (let u = -108; u <= 108; u += 24) { const p = f(u, 0, 0); if (roadGap(p[0], p[2]) > 13 + X) box(solid, f, u - .8, u + .8, y - 1, y + 8.2, -2.2, 2.2, steel); }
    const car = batch(), g0 = (u, yy, v) => [u, yy, v]; for (const k of [-1, 0, 1]) { box(car, g0, k * 17 - 8, k * 17 + 8, 0, 3.4, -1.5, 1.5, C('#dfe6f5')); for (const v of [-1.52, 1.52]) { const strip = (y0, y1, c) => quad(car, g0(k * 17 - 7.4, y0, v), g0(k * 17 + 7.4, y0, v), g0(k * 17 + 7.4, y1, v), g0(k * 17 - 7.4, y1, v), [[0, 0], [0, 0], [0, 0], [0, 0]], c); strip(1.5, 2.7, C('#ffeeb0')); strip(.7, 1.1, C('#19b56a')); } }
    const m = mesh(car, null), h = new T3.Group(); h.position.set(t.x[i], y + 9.5, t.z[i]); h.rotation.y = t.h[i]; h.add(m); root.add(h); w.trains.push({ m, o: R() * 200 }); }
  // Lanterns strung over the road, people on the pavement, railings.
  const lamp = [], folk = []; for (const z of t.zones) { const i = z.from; for (let q = -5; q <= 5; q++) lamp.push(at(i, q * 2.4).map((v, k) => k === 1 ? v + 7.4 + q * q * .055 : v)); const a = at(i, 12.4), b = at(i, -12.4); for (const p of [a, b]) box(solid, F(p[0], p[2], 0), -.1, .1, p[1] - 1, p[1] + 9, -.1, .1, dark); }
  for (let i = 6; i < t.n - 6; i++) for (const s of [1, -1]) if (R() < .3) { const p = at(i, s * (11.6 + X + R() * 2)); if (roadGap(p[0], p[2]) > 11 + X) folk.push([...p, R()]); }
  const o = new T3.Object3D(), inst = (g, m, list, put, col) => { if (!list.length) return; const q = new T3.InstancedMesh(g, m, list.length); list.forEach((p, i) => { o.rotation.set(0, 0, 0); o.scale.setScalar(1); put(p); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (col) q.setColorAt(i, C(col[(p[3] * 97 | 0) % col.length])); }); q.frustumCulled = false; root.add(q); };
  inst(new T3.SphereGeometry(.55, 10, 8), new T3.MeshBasicMaterial({ color: '#ff6a4a' }), lamp, p => { o.position.set(...p); o.scale.y = 1.2; });
  inst(new T3.CylinderGeometry(.26, .32, 1.25, 7), new T3.MeshLambertMaterial(), folk, p => o.position.set(p[0], p[1] - .05, p[2]), ['#ff4f5e', '#19b5c9', '#ffd21f', '#f4f0ff', '#5a2fe0', '#26264f']); inst(new T3.SphereGeometry(.23, 8, 6), new T3.MeshLambertMaterial({ color: '#e8b89a' }), folk, p => o.position.set(p[0], p[1] + .82, p[2]));
  // The tower stands in view of the start, wherever there is room.
  let spot = null; for (const dist of [230, 280, 330]) for (const turn of [0, .18, -.18, .36, -.36, .55, -.55]) { const a = t.h[t.start] + turn, x = t.x[t.start] + Math.sin(a) * dist, z = t.z[t.start] + Math.cos(a) * dist; if (!spot && roadGap(x, z) > 55) spot = [x, z]; }
  if (spot) { const g = new T3.Group(), red = new T3.MeshBasicMaterial({ color: '#ff5638', fog: false }), pale = new T3.MeshBasicMaterial({ color: '#ffe6cf', fog: false }), half = y => 1.2 + 19 * (1 - y / 118) ** 2.1, bar = (A, B, r, m) => { const a = new T3.Vector3(...A), b = new T3.Vector3(...B), q = new T3.Mesh(new T3.CylinderGeometry(r, r, a.distanceTo(b), 5), m); q.position.copy(a).add(b).multiplyScalar(.5); q.quaternion.setFromUnitVectors(new T3.Vector3(0, 1, 0), b.sub(a).normalize()); g.add(q); };
    for (let k = 0; k < 11; k++) { const y0 = k * 10, y1 = y0 + 10, a = half(y0), b = half(y1), m = k % 3 === 2 ? pale : red, c0 = [[-a, y0, -a], [a, y0, -a], [a, y0, a], [-a, y0, a]], c1 = [[-b, y1, -b], [b, y1, -b], [b, y1, b], [-b, y1, b]]; for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; bar(c0[q], c1[q], .75, m); bar(c0[q], c1[n], .4, m); bar(c0[n], c1[q], .4, m); bar(c1[q], c1[n], .45, m); } }
    for (const [y, r, h] of [[50, 9.5, 5], [90, 4, 4]]) { const q = new T3.Mesh(new T3.BoxGeometry(r * 2, h, r * 2), pale); q.position.y = y; g.add(q); } bar([0, 108, 0], [0, 136, 0], .7, red); g.position.set(spot[0], t.y[0] - 1, spot[1]); root.add(g); }

  function mesh(b, map, o = {}) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(b.uv, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(b.c, 3)); return new T3.Mesh(g, new T3.MeshBasicMaterial({ map, vertexColors: true, side: T3.DoubleSide, ...o })); }
  const win = windowsTexture(R); win.wrapS = win.wrapT = T3.RepeatWrapping; root.add(mesh(walls, win), mesh(shops, shopTexture()), mesh(signs, signTexture()), mesh(solid, null));
  // Light from the shops lying on the wet road.
  const fade = tex(32, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 32, 128); g.globalCompositeOperation = 'multiply'; const s = g.createLinearGradient(0, 0, 32, 0); s.addColorStop(0, '#000'); s.addColorStop(.5, '#fff'); s.addColorStop(1, '#000'); g.fillStyle = s; g.fillRect(0, 0, 32, 128); });
  if (pools.p.length) root.add(mesh(pools, fade, { transparent: true, blending: T3.AdditiveBlending, depthWrite: false, opacity: .55 }));
};
}
