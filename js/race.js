// The 100-car race: a closed city circuit, 99 AI drivers, contact between cars, and places.
{
const { clamp, wrap } = DE, STEP = 2;
const CIRCUIT = { id: 'race', name: 'Neon 100', world: 'downtown', race: true, laps: 2, field: 100, badges: [51, 81, 91, 100], // badge score is 101 minus your place
  tasks: [{ kind: 'place', n: 50 }, { kind: 'boosts', n: 6 }, { kind: 'place', n: 10 }],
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

const SKILL = DE.RACE_SKILL || [1.02, .02]; // how good the AI is: the spread from last to first, and how good the last one is. Raise the second for a harder race
const SLIDE = DE.RACE_SLIDE || 1.65; // slides keep more speed in the race, so drifting a corner beats gripping it
class Race {
  constructor(track, player) {
    this.t = track; this.player = player; this.time = 0; this.done = []; const R = Math.random, n = track.stage.field;
    this.cars = Array.from({ length: n }, (_, i) => {
      const slot = i, me = i === n - 1, def = DE.CARS[i % 7 === 6 ? 6 : (i * 3 + (R() * 2 | 0)) % 6], skill = 1 - i / n; // quicker drivers start nearer the front
      // Good drivers have better cars, brake later, cut closer to the inside and drift more corners for the boost.
      const s = clamp(skill * SKILL[0] + SKILL[1] + (R() - .5) * .16, 0, 1.05), lv = Math.round(s * 4), spec = DE.specOf(def, { power: lv, grip: lv, angle: lv, turbo: lv }), car = me ? player : new DE.Car(track, spec), idx = track.start - 5 - (slot / 5 | 0) * 5, off = (slot % 5 - 2) * 4.1;
      car.race = SLIDE; car.reset(idx); car.x += Math.cos(car.h) * off; car.z -= Math.sin(car.h) * off; car.off = off; car.span = 5;
      return { car, me, def, name: me ? 'You' : NAMES[i], colour: COLOURS[(i * 7 + 3) % 10], wait: R() * (.5 - s * .4), lane: off, home: -9 + 18 * ((i * .618 + R() * .15) % 1), amp: 1 + R() * 3.5, wave: 40 + R() * 90, phase: R() * 6.3, flair: .25 + s * .7, think: R() * .2, charge: 0, boosts: 0, slideNext: -1, bot: me ? null : new DE.Bot({ grip: true, pace: .95 + s * .75 + R() * .1, lane: off, line: 1 + s * 3.5 + R() * 1.5, early: .6 + R() * .25, look: .16 + R() * .12, laneGain: .16, limit: 11.2 }), late: 0 };
    });
    this.me = this.cars[n - 1]; this.order = this.cars.slice(); this.place = n; this.tick = 0;
  }
  // Drifting fills a boost. Straighten up and it fires.
  charge(c, dt) { const b = Math.abs(c.car.beta); if (c.car.slide && b > .22 && c.car.v > 11) c.charge = Math.min(1, c.charge + dt * (.55 + b * 1.1)); else if (c.charge && !c.car.slide) { if (c.charge > .25) { c.car.boost = .7 + c.charge * 2.1; c.car.superB = c.charge > .95; c.boosts++; if (c.me) c.car.boosted = true; } c.charge = 0; } }
  step(dt, inp) {
    const t = this.t; this.time += dt; this.tick++; this.charge(this.me, dt);
    if (this.tick & 1) return; const d = dt * 2, o = this.order; // the AI field runs at half the rate of the player's car
    o.sort((a, b) => b.car.f - a.car.f);
    for (let i = 0; i < o.length; i++) {
      const c = o[i], k = c.car; if (c.me) continue; if (this.time < c.wait) continue;
      // Every driver has their own line across the road, drifting slowly from side to side as the lap goes on.
      const mine = clamp(c.home + c.amp * Math.sin(k.f / c.wave + c.phase), -9.6, 9.6); let follow = 1e9, tight = false;
      // A few times a second, look at the cars around and pick the clearest strip of road near that line.
      if ((c.think -= d) < 0) {
        c.think = .12 + Math.random() * .1; const near = []; for (const w of [-1, 1]) for (let j = i + w; j >= 0 && j < o.length; j += w) { const q = o[j].car, gap = (q.f - k.f) * STEP; if (gap > 46 || gap < -30) break; near.push([gap, q, o[j].me ? q.off : o[j].lane]); }
        let best = 1e9, lane = c.lane; for (let y = -9.6; y <= 9.7; y += 1.2) {
          let cost = Math.abs(y - mine) * .16 + Math.abs(y - k.off) * .2 + Math.abs(y - c.lane) * .12;
          for (const [gap, q, to] of near) { const lo = Math.min(y, k.off) - 2.7, hi = Math.max(y, k.off) + 2.7, aside = Math.abs(gap) < 7.5; if (aside ? (q.off > lo && q.off < hi && Math.abs(q.off - k.off) > .4) || Math.abs(to - y) < 2.5 : Math.abs(q.off - y) < (q.slide ? 3.8 : 2.9) || Math.abs(to - y) < 2.4) cost += aside ? 9 : gap > 0 ? clamp(3 + (k.v - q.v) * .5, .6, 7) * (1 - gap / 48) : gap > -13 ? 1.6 : 0; }
          if (cost < best) { best = cost; lane = y; } }
        c.lane = lane; c.crowd = near.some(([gap, q]) => gap > -32 && gap < 16 && Math.abs(q.off - k.off) < 6);
      }
      // Someone right alongside: give them room now rather than at the next look around.
      for (const w of [-1, 1]) for (let j = i + w; j >= 0 && j < o.length; j += w) { const q = o[j].car; if (Math.abs(q.f - k.f) * STEP > 5.5) break; const gap = k.off - q.off; if (Math.abs(gap) < 2.9 && Math.abs(gap) > .3) { const y = q.off + Math.sign(gap) * 3.3; c.lane = Math.abs(y) < 11.4 ? y : k.off; } }
      c.bot.lane = c.lane;
      // Leave room for whoever is ahead in the same strip.
      for (let j = i - 1; j >= 0; j--) { const q = o[j].car, gap = (q.f - k.f) * STEP; if (gap > 48) break; const w = q.slide ? 3.6 : 2.5; if (Math.abs(q.off - k.off) < w || (gap < 9 && Math.abs(q.off - c.lane) < 2.1)) { const room = gap - (q.slide ? 11 : 6.8) - Math.max(0, k.v - q.v) * 1.05; if (room < 1.5) follow = Math.min(follow, q.v + room * 1.4); } }
      // Now and then a driver throws a corner into a drift for the boost, but only with space around.
      const s = Math.floor(k.f / 60); if (s !== c.slideNext) { c.slideNext = s; c.want = Math.random() < c.flair; } c.bot.grip = !(c.want && !c.crowd) && !k.slide;
      const inp = c.bot.drive(k); if (k.v > follow) { inp.gas = 0; if (k.v > follow + 1.2) inp.brake = Math.min(1, (k.v - follow) * .3); } k.step(d, inp); this.charge(c, d);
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
      else { const v = (a.v + b.v) / 2, hard = b.v - a.v, mine = o[i].me || o[j].me; if (hard > 0 && !mine) b.v = a.v; else if (hard > 0) { a.v = v + hard * .3; b.v = v - hard * .3; if ((o[i].me || o[j].me) && hard > 3) this.bump = hard; } a.x += Math.sin(h) * len * .25; a.z += Math.cos(h) * len * .25; b.x -= Math.sin(h) * len * .25; b.z -= Math.cos(h) * len * .25; }
    }
  }
  finish() { this.me.end = this.time; this.done.push(this.me); return this.place = this.done.length; }
}
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
Object.assign(DE, { CIRCUIT, Race, nth });
}
