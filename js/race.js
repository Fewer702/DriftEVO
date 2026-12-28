// The 100-car race: a closed city circuit, 99 AI drivers, contact between cars, and places.
{
const { clamp, wrap } = DE, STEP = 2;
const CIRCUIT = { id: 'race', name: 'Neon 100', world: 'downtown', race: true, laps: 2, field: 100, badges: [51, 81, 91, 100], // badge score is 101 minus your place
  tasks: [{ kind: 'place', n: 50 }, { kind: 'boosts', n: 10 }, { kind: 'place', n: 10 }],
  // Corners of the circuit in metres, joined with a smooth closed curve. It starts at the first point and heads for the second.
  points: [[0, 0], [0, 170], [0, 340], [55, 440], [170, 470], [290, 440], [390, 470], [450, 570], [570, 600], [670, 520], [660, 390], [560, 320], [430, 310], [350, 220], [400, 110], [530, 90], [630, 10], [610, -120], [490, -190], [360, -150], [270, -60], [170, -80], [140, -200], [50, -240], [0, -160]],
  crossings: [.055, .52], bridges: [.3, .72], boosts: [.02, .4, .62, .86], half: 13, wall: 15 };
function buildCircuit(c) {
  const P = c.points, N = P.length, fine = [], at = i => P[(i + N) % N];
  for (let i = 0; i < N; i++) { const [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let q = 0; q < 60; q++) { const t = q / 60, f = k => .5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t ** 3); fine.push([f(0), f(1)]); } }
  const M = fine.length; for (let r = 0; r < 260; r++) { const o = fine.map(p => [...p]); for (let i = 0; i < M; i++) for (const k of [0, 1]) fine[i][k] = (o[(i + M - 1) % M][k] + 2 * o[i][k] + o[(i + 1) % M][k]) / 4; }
  const d = [0]; for (let i = 0; i < M; i++) d.push(d[i] + Math.hypot(fine[(i + 1) % M][0] - fine[i][0], fine[(i + 1) % M][1] - fine[i][1]));
  const m = Math.round(d[M] / STEP), px = [], pz = []; for (let i = 0, q = 0; i < m; i++) { const s = i / m * d[M]; while (d[q + 1] < s) q++; const u = (s - d[q]) / (d[q + 1] - d[q]), a = fine[q], b = fine[(q + 1) % M]; px.push(a[0] + (b[0] - a[0]) * u); pz.push(a[1] + (b[1] - a[1]) * u); }
  const hh = [], kk = []; let h = 0; for (let i = 0; i <= m; i++) { const a = (i + m - 1) % m, b = (i + 1) % m, x = Math.atan2(px[b] - px[a], pz[b] - pz[a]); h = i ? h + wrap(x - h) : x; hh.push(h); } const turn = hh[m] - hh[0]; for (let i = 0; i < m; i++) kk.push(wrap(hh[(i + 1) % m] + (i === m - 1 ? turn : 0) - hh[i]) / STEP);
  // The road is unrolled lap after lap, so a place in the race is simply how far along you are.
  const lead = 110, make = (from, n) => { const a = { x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n), k: new Float32Array(n), g: new Float32Array(n), surf: Array(n).fill('a'), zone: Array(n).fill(-1), n };
    for (let i = 0; i < n; i++) { const j = i + from, q = ((j % m) + m) % m; a.x[i] = px[q]; a.z[i] = pz[q]; a.h[i] = hh[q] + turn * Math.floor(j / m); a.k[i] = (kk[q] + kk[(q + 1) % m] + kk[(q + m - 1) % m]) / 3; } return a; };
  const spots = l => l.map(f => Math.round(f * m)), base = { stage: c, STEP, HALF: c.half, WALL: c.wall, zones: [], jumps: [], gaps: [], cuts: [], cps: [], length: m * STEP * c.laps, lap: m };
  const t = { ...base, ...make(-lead, lead + m * (c.laps + 1)), start: lead, finish: lead + m * c.laps, crossings: [], bridges: [], boosts: [] };
  for (let l = -1; l <= c.laps; l++) for (const i of spots(c.boosts)) if (lead + l * m + i > 0) t.boosts.push({ i: lead + l * m + i, super: false });
  t.view = { ...base, ...make(0, m + 1), start: 0, finish: 0, loop: true, crossings: spots(c.crossings), bridges: spots(c.bridges), boosts: spots(c.boosts).map(i => ({ i, super: false })) };
  return t;
}
const plain = DE.build; DE.build = s => s.race ? buildCircuit(s) : plain(s);

const A = ['Kaze', 'Mochi', 'Rook', 'Juno', 'Pixel', 'Tanuki', 'Vega', 'Biscuit', 'Nova', 'Oni', 'Dash', 'Miso', 'Echo', 'Wasabi', 'Flint', 'Koi', 'Zuri', 'Bolt', 'Sora', 'Gizmo'], B = ['', 'san', ' GT', ' 9', ' Jr'];
const NAMES = B.flatMap((b, i) => A.map((a, k) => (i ? A[(k * 7 + i * 3) % 20] : a) + b)); // 100 different made-up names
const COLOURS = ['#ff4f5e', '#ffc21a', '#12a5b8', '#f4eee4', '#7b4dff', '#ff3d8b', '#3ddc84', '#ff8a1f', '#4fa3ff', '#2f2a55'];

const PACE = DE.RACE_PACE || [.58, .58]; // engine and cornering of the slowest AI driver; raise both for a harder race
class Race {
  constructor(track, player) {
    this.t = track; this.player = player; this.time = 0; this.done = []; const R = Math.random, n = track.stage.field;
    this.cars = Array.from({ length: n }, (_, i) => {
      const slot = i, me = i === n - 1, def = DE.CARS[i % 7 === 6 ? 6 : (i * 3 + (R() * 2 | 0)) % 6], skill = 1 - i / n; // quicker drivers start nearer the front
      const spec = { power: PACE[0] + skill * .16 + R() * .04, grip: .93 + skill * .12 + R() * .05, angle: 1, turbo: 1, loose: 1 }, car = me ? player : new DE.Car(track, spec), idx = track.start - 5 - (slot / 5 | 0) * 4, off = (slot % 5 - 2) * 4.1;
      car.reset(idx); car.x += Math.cos(car.h) * off; car.z -= Math.sin(car.h) * off; car.off = off; car.span = 5;
      return { car, me, def, name: me ? 'You' : NAMES[i], colour: COLOURS[(i * 7 + 3) % 10], wait: R() * .5, lane: off, home: off * .8, charge: 0, boosts: 0, slideNext: -1, bot: me ? null : new DE.Bot({ grip: true, pace: PACE[1] + skill * .24 + R() * .06, lane: off, line: 1, early: .8 }), late: 0 };
    });
    this.me = this.cars[n - 1]; this.order = this.cars.slice(); this.place = n; this.tick = 0;
  }
  // Drifting fills a boost. Straighten up and it fires.
  charge(c, dt) { const b = Math.abs(c.car.beta); if (c.car.slide && b > .22 && c.car.v > 11) c.charge = Math.min(1, c.charge + dt * (.35 + b * .75)); else if (c.charge && !c.car.slide) { if (c.charge > .3) { c.car.boost = .5 + c.charge * 1.7; c.car.superB = c.charge > .95; c.boosts++; if (c.me) c.car.boosted = true; } c.charge = 0; } }
  step(dt, inp) {
    const t = this.t; this.time += dt; this.tick++; this.charge(this.me, dt);
    if (this.tick & 1) return; const d = dt * 2, o = this.order; // the AI field runs at half the rate of the player's car
    o.sort((a, b) => b.car.f - a.car.f);
    for (let i = 0; i < o.length; i++) {
      const c = o[i], k = c.car; if (c.me) continue; if (this.time < c.wait) continue;
      // Look for a slower car just ahead in the same lane, and pick the side with more room.
      let block = 0; for (let j = i - 1; j >= 0 && j > i - 14; j--) { const q = o[j].car, gap = (q.f - k.f) * STEP; if (gap > 26) break; if (Math.abs(q.off - k.off) < 2.5 && q.v < k.v + 2 && gap > 1) { block = q.off > 0 ? -1 : 1; if (q.off * block > 7) block = -block; c.lane = clamp(q.off + block * 4.2, -10.5, 10.5); c.late = .9; if (gap < 9 && Math.abs(q.off - k.off) < 1.9) c.slow = q.v; break; } }
      if ((c.late -= d) < 0) c.lane += (c.home - c.lane) * d * .5; c.bot.lane = clamp(c.lane, -10.5, 10.5);
      // Now and then a driver throws a corner into a drift for the boost.
      const s = Math.floor(k.f / 60); if (s !== c.slideNext) { c.slideNext = s; c.bot.grip = Math.random() > .3; }
      const inp = c.bot.drive(k); if (c.slow !== undefined) { if (k.v > c.slow) { inp.gas = 0; } c.slow = undefined; } k.step(d, inp); this.charge(c, d);
      if (k.v < 3 && this.time > 4) { c.stuck = (c.stuck || 0) + d; if (c.stuck > 2.5) { k.reset(Math.min(t.n - 5, k.idx), 14); c.stuck = 0; } } else c.stuck = 0;
      if (!c.end && k.f >= t.finish) { c.end = this.time; this.done.push(c); }
    }
    this.contact(o, d); if (!this.me.end) this.place = 1 + o.filter(c => !c.me && (c.end || c.car.f > this.me.car.f)).length;
  }
  contact(o, d) {
    for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) {
      const a = o[i].car, b = o[j].car, gap = (a.f - b.f) * STEP; if (gap > 4.3) break; const side = a.off - b.off, w = 1.95 - Math.abs(side); if (w <= 0) continue;
      const len = 4.3 - gap, s = side >= 0 ? 1 : -1, h = a.roadH, cx = Math.cos(h), cz = -Math.sin(h);
      if (w < len) { a.x += cx * s * w * .3; a.z += cz * s * w * .3; b.x -= cx * s * w * .3; b.z -= cz * s * w * .3; a.off += s * w * .3; b.off -= s * w * .3; } // side by side: nudge apart
      else { const v = (a.v + b.v) / 2, hard = b.v - a.v; if (hard > 0) { a.v = v + hard * .3; b.v = v - hard * .3; if ((o[i].me || o[j].me) && hard > 3) this.bump = hard; } a.x += Math.sin(h) * len * .25; a.z += Math.cos(h) * len * .25; b.x -= Math.sin(h) * len * .25; b.z -= Math.cos(h) * len * .25; }
    }
  }
  finish() { this.me.end = this.time; this.done.push(this.me); return this.place = this.done.length; }
}
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
Object.assign(DE, { CIRCUIT, Race, nth });
}
