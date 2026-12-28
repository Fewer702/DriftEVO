// node tools/best-route.js [stage ids] : searches for the best run on each stage in the free car and saves it to js/best.js.
// It tries thousands of slightly different drives and keeps what scores more. Run it again after changing a road, the handling or the scoring.
for (const f of ['tracks', 'cars', 'car', 'score', 'bot', 'challenges', 'daily']) require('../js/' + f + '.js');
const fs = require('fs'), path = require('path'), out = path.join(__dirname, '../js/best.js'), { clamp } = DE, R = Math.random, g = () => (R() + R() + R() - 1.5) * .8;
function drive(stage, t, o, tape) {
  const car = new DE.Car(t), sc = new DE.Score(t), bot = new DE.Bot(o); let n = 0, lost = 0;
  while (car.f < t.finish && n < 9000) { if (tape && n % 12 === 0) tape.push(Math.round(car.x * 10), Math.round(car.z * 10), Math.round(DE.wrap(car.h) * 100), Math.round(car.air * 10)); const i = bot.drive(car); car.step(1 / 120, i); sc.step(1 / 120, car, i); n++; for (const e of sc.events.splice(0)) if (e.type === 'lost') lost++; if (lost) break; }
  sc.bank(); return { score: lost || n >= 9000 ? 0 : sc.total, time: n / 120, sc };
}
function search(stage, tries) {
  const t = DE.build(stage), P = Math.round(t.length / 70), mk = () => ({ hold: true, line: 1.5, swing: 4 + R() * 8, swap: .4 + R() * 3, straight: 80 + R() * 120, look: .12 + R() * .25, early: .45 + R() * .5, lane: 0, parts: Array.from({ length: P }, () => [.95 + R() * .35, R() * 3]) });
  let best = null, top = 0; const pool = [];
  for (let i = 0; i < tries * .3; i++) { const o = mk(), s = drive(stage, t, o).score; pool.push([s, o]); }
  pool.sort((a, b) => b[0] - a[0]);
  for (const [s0, o0] of pool.slice(0, 4)) { let cur = o0, cs = s0; for (let i = 0; i < tries * .7 / 4; i++) { const o = { ...cur, parts: cur.parts.map(p => [...p]) }, w = R() < .3 ? 1 : .35; if (R() < .4) { o.swing = clamp(o.swing + g() * 4 * w, 2, 16); o.swap = clamp(o.swap + g() * 2 * w, .2, 5); o.straight = clamp(o.straight + g() * 60 * w, 50, 320); o.look = clamp(o.look + g() * .1 * w, .05, .5); o.early = clamp(o.early + g() * .3 * w, .3, 1.2); }
      for (let k = 0; k < 1 + R() * 3; k++) { const q = o.parts[R() * P | 0]; q[0] = clamp(q[0] + g() * .4 * w, .7, 1.7); q[1] = clamp(q[1] + g() * 5 * w, -3, 7); } const s = drive(stage, t, o).score; if (s > cs) { cs = s; cur = o; } }
    if (cs > top) { top = cs; best = cur; } }
  const tape = [], r = drive(stage, t, best, tape); return { score: r.score, time: +r.time.toFixed(2), links: r.sc.links, tape };
}
module.exports = { search };
if (require.main === module) {
  globalThis.DE.BEST = {}; try { require(out); } catch {}
  const ids = process.argv.slice(2), n = +process.env.TRIES || 2400;
  for (const s of DE.stages.filter(s => !ids.length || ids.includes(s.id))) { const r = search(s, n), old = DE.BEST[s.id]; console.log(s.id, s.name, r.score, r.time + 's', 'evo badge', s.badges[3]); if (!old || process.env.FORCE || r.score > old.score) DE.BEST[s.id] = { score: r.score, time: r.time, tape: r.tape };
    if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(DE.BEST)); }
  if (!process.env.OUT) fs.writeFileSync(out, 'globalThis.DE = globalThis.DE || {};\n// Made by tools/best-route.js. Ten samples a second of x, z, heading and height.\nDE.BEST = {\n' + Object.entries(DE.BEST).map(([k, v]) => k + ':' + JSON.stringify(v)).join(',\n') + '\n};\n');
}
