// Draws the AI drivers: four full cars on the stages, or a hundred simple ones in the race, with name tags.
{
const T3 = THREE, C = c => new T3.Color(c), { clamp } = DE;
function tag(name, colour) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56; const g = c.getContext('2d'); g.font = '700 32px Barlow, sans-serif'; const w = g.measureText(name).width, x = 128 - (w + 70) / 2;
  g.fillStyle = '#2a1740d9'; g.fillRect(x, 4, w + 70, 46); g.fillStyle = colour; g.fillRect(x, 4, 7, 46); g.fillStyle = '#fff4e6'; g.textBaseline = 'middle'; g.fillText(name, x + 18, 29); g.font = '700 20px Barlow, sans-serif'; g.fillStyle = '#ffd21f'; g.fillText('AI', x + w + 33, 30);
  const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; const s = new T3.Sprite(new T3.SpriteMaterial({ map: t, depthTest: true, fog: false })); s.scale.set(4.6, 1, 1); return s;
}
const drop = o => o.traverse(q => { q.geometry?.dispose(); if (q.material) { q.material.map?.dispose(); q.material.dispose(); } });
Object.assign(DE.World.prototype, {
  // How far in front of the camera a point is; negative when it is behind.
  eye(x, z) { const e = this.cam.matrixWorld.elements; return (x - e[12]) * -e[8] + (z - e[14]) * -e[10]; },
  clearField() { if (this.fieldRoot) { this.scene.remove(this.fieldRoot); drop(this.fieldRoot); } this.fieldRoot = null; this.rivals = null; this.pack = null; },
  // Stage rivals: they pass through each other and you, and fade when they get close so they never hide the road.
  showRivals(list, t) {
    this.clearField(); const root = this.fieldRoot = new T3.Group(); this.scene.add(root);
    this.rivals = list.map(r => { const m = DE.makeCar(DE.CARS.find(c => c.id === r.car), r.paint), mats = new Set(); m.group.traverse(o => { if (o.material) { o.material.transparent = true; mats.add(o.material); } }); const s = tag(r.name, r.paint); root.add(m.group, s); return { r, m, s, mats, idx: t.start }; });
  },
  poseRivals(clock, dt, me) {
    if (!this.rivals) return;
    const on = [];
    for (const q of this.rivals) {
      const { r, m, s } = q, time = Math.max(0, clock - (r.wait || 0)), f = time * 10, i = (f | 0) * 4, g = r.tape; q.on = i + 7 < g.length; m.group.visible = s.visible = q.on; if (!q.on) continue;
      const u = f % 1, l = k => g[i + k] + (g[i + k + 4] - g[i + k]) * u, h = g[i + 2] / 100 + DE.wrap((g[i + 6] - g[i + 2]) / 100) * u, x = l(0) / 10, z = l(1) / 10, dx = (g[i + 4] - g[i]) / 10, dz = (g[i + 5] - g[i + 1]) / 10;
      const p = DE.locate(this.t, x, z, q.idx, clock < .2 ? 60 : 14); q.idx = p.i; Object.assign(q, { h, x, z, p, dx, dz, air: l(3) / 10, grid: (r.off || 0) * clamp(1 - time / 5, 0, 1) }); q.want = p.off + q.grid; on.push(q);
    }
    // Where two of them would share the same bit of road, the later one in the list moves over. The best-route driver never has to.
    const lim = this.t.WALL - 1.3; on.forEach((q, n) => { let y = q.want; for (let pass = 0; pass < 3; pass++) for (const o of on.slice(0, n)) { const gap = Math.abs(o.p.f - q.p.f) * 2; if (gap < 9 && Math.abs(o.at - y) < 2.7) { const side = y >= o.at ? 1 : -1, to = o.at + side * 2.7; y = Math.abs(to) > lim ? o.at - side * 2.7 : to; } }
      const k = clamp(y, -lim, lim) - q.want; q.shift = q.shift === undefined || !dt ? k : q.shift + (k - q.shift) * Math.min(1, 5 * dt); q.at = q.want + q.shift; });
    for (const q of on) {
      const { m, s, h, p, dx, dz } = q, side = q.grid + q.shift, x = q.x + Math.cos(p.h) * side, z = q.z - Math.sin(p.h) * side, y = p.y + q.air, v = Math.hypot(dx, dz) * 10, slip = v > 4 ? DE.wrap(h - Math.atan2(dx, dz)) : 0;
      this.pose(m, x, y, z, h, p.g); m.wheels.forEach(({ w, spin }, k) => { spin.rotation.x += v * dt / m.def.r; if (k < 2) w.rotation.y = clamp(-slip * .85, -.7, .7); });
      const d = Math.hypot(x - me.x, z - me.z), eye = this.eye(x, z), a = clamp((d - 2.5) / 9, .22, 1) * clamp((eye - 3) / 5, 0, 1); m.group.visible = a > .02; for (const o of q.mats) o.opacity = a; s.position.set(x, y + 2.6, z); s.material.opacity = clamp((eye - 11) / 6, 0, 1) * clamp((150 - d) / 40, 0, 1); s.visible = s.material.opacity > .02; const k = clamp(d / 22, .8, 2.4); s.scale.set(4.6 * k, k, 1);
      if (Math.abs(slip) > .2 && d < 90 && y - p.y < .2 && Math.random() < dt * 26) this.puff(x - Math.sin(h) * 1.4 + (Math.random() - .5) * 1.4, y + .3, z - Math.cos(h) * 1.4, dx * 2, dz * 2, .8 + Math.abs(slip));
    }
  },
  // The race pack: one shared mesh per car model, tinted per driver.
  showPack(race) {
    this.clearField(); const root = this.fieldRoot = new T3.Group(); this.scene.add(root); const others = race.cars.filter(c => !c.me); this.pack = { sets: [], tags: new Map(), root };
    for (const def of DE.CARS) {
      const mine = others.filter(c => c.def === def); if (!mine.length) continue; const src = DE.makeCar(def, '#ffffff'); src.group.updateMatrixWorld(true); const parts = [[], []], cols = [[], []];
      src.group.traverse(o => { if (!o.isMesh) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), k = o.material === src.paint ? 0 : 1, c = o.material.color, a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { parts[k].push(a[i], a[i + 1], a[i + 2]); cols[k].push(c.r, c.g, c.b); } g.dispose(); }); drop(src.group);
      const mesh = [0, 1].map(k => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(parts[k], 3)); g.setAttribute('color', new T3.Float32BufferAttribute(cols[k], 3)); g.computeVertexNormals(); const m = new T3.InstancedMesh(g, new T3.MeshLambertMaterial({ vertexColors: true, flatShading: true }), mine.length); m.frustumCulled = false; if (!k) mine.forEach((c, i) => m.setColorAt(i, C(c.colour))); root.add(m); return m; });
      this.pack.sets.push({ mine, mesh });
    }
    const b = this.pack.shade = new T3.InstancedMesh(new T3.PlaneGeometry(2.5, 5).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ color: '#140c2e', transparent: true, opacity: .45, depthWrite: false }), others.length); b.frustumCulled = false; root.add(b); this.pack.others = others;
  },
  posePack(dt, me) {
    const P = this.pack; if (!P) return; const o = this.packO ||= new T3.Object3D(); o.rotation.order = 'YXZ';
    for (const { mine, mesh } of P.sets) { mine.forEach((c, i) => { const k = c.car; o.position.set(k.x, k.y, k.z); o.rotation.set(0, k.h, clamp(k.beta * .08, -.05, .05)); o.updateMatrix(); mesh[0].setMatrixAt(i, o.matrix); mesh[1].setMatrixAt(i, o.matrix); }); mesh.forEach(m => m.instanceMatrix.needsUpdate = true); }
    const near = []; P.others.forEach((c, i) => { const k = c.car, d = Math.hypot(k.x - me.x, k.z - me.z); o.position.set(k.x, k.y + .05, k.z); o.rotation.set(0, k.h, 0); o.updateMatrix(); P.shade.setMatrixAt(i, o.matrix); if (d < 60) near.push([d, c]); if (d < 70 && k.slide && Math.abs(k.beta) > .25 && Math.random() < dt * 14) this.puff(k.x - Math.sin(k.h) * 1.4, k.y + .3, k.z - Math.cos(k.h) * 1.4, 0, 0, 1); }); P.shade.instanceMatrix.needsUpdate = true;
    near.sort((a, b) => a[0] - b[0]); const show = new Set(near.slice(0, 6).map(q => q[1])); for (const [c, s] of P.tags) if (!show.has(c)) s.visible = false;
    for (const [d, c] of near.slice(0, 6)) { let s = P.tags.get(c); if (!s) { s = tag(c.name, c.colour); P.tags.set(c, s); P.root.add(s); } s.visible = true; s.position.set(c.car.x, c.car.y + 2.5, c.car.z); s.material.opacity = clamp((this.eye(c.car.x, c.car.z) - 11) / 5, 0, .95); s.visible = s.material.opacity > .02; const k = clamp(d / 24, .75, 1.7); s.scale.set(4.6 * k, k, 1); }
  },
});
}
