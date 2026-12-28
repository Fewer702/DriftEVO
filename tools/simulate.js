// node tools/simulate.js : checks that no road runs into itself, then drives every stage and suggests badge scores.
for (const f of ['tracks', 'cars', 'car', 'score', 'bot', 'challenges', 'daily']) require('../js/' + f + '.js');
function run(stage, opts) {
  const t = DE.build(stage), car = new DE.Car(t, opts.spec), sc = new DE.Score(t), bot = new DE.Bot(opts);
  const late = []; const lag = Math.round((opts.lag || 0) * 120); let inp, time = 0, hits = 0, lost = 0, vsum = 0, ticks = 0, slid = 0, maxAng = 0;
  while (car.f < t.finish && time < 200) {
    inp = bot.drive(car);
    if (opts.keys) { // keyboard hands: all-or-nothing keys, pressed a moment late
      inp.steer = Math.abs(inp.steer - car.steer * .5) < .22 ? 0 : Math.sign(inp.steer - car.steer * .5); inp.brake = inp.brake ? 1 : 0; inp.gas = inp.brake ? 0 : 1;
      late.push(inp); inp = late.length > lag ? late.shift() : { steer: 0, gas: 1, brake: 0, hand: false };
    }
    car.step(1 / 120, inp); sc.step(1 / 120, car, inp); time += 1 / 120;
    if (car.hit > 1.2) hits++; vsum += car.v; ticks++; if (sc.drifting) slid++;
    maxAng = Math.max(maxAng, Math.abs(car.beta) / DE.RAD);
    for (const e of sc.events.splice(0)) if (e.type === 'lost') lost++;
  }
  sc.bank();
  return { sc, score: sc.total, air: sc.air, time, hits, lost, kmh: vsum / ticks * 3.6, slid: slid / ticks, zones: sc.zonesClean + '/' + t.zones.length, maxAng };
}
function clearance(t) {
  let min = 1e9, at = 0;
  for (let i = 0; i < t.n; i += 2) for (let j = i + 40; j < t.n; j += 2) {
    const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]); if (d < min) { min = d; at = [i, j]; } }
  return [min, at];
}
module.exports = { run, clearance };
if (require.main === module) for (const s of DE.stages) {
  const t = DE.build(s), [gap, at] = clearance(t);
  const a = run(s, {}), b = run(s, { hold: true, pace: 1.05 }), h = run(s, { keys: true, lag: .1, pace: .85 }), h2 = run(s, { keys: true, lag: .2, pace: .75 });
  const f = r => `${r.score}`.padStart(6) + ` ${r.time.toFixed(0)}s ${r.kmh.toFixed(0)}km/h slide ${(r.slid * 100).toFixed(0)}% ang ${r.maxAng.toFixed(0)} zones ${r.zones} air ${r.air} hits ${r.hits}/${r.lost}`;
  console.log(s.id, s.name.padEnd(13), `${t.length}m gap ${gap.toFixed(0)}${gap < 24 ? ' TOO CLOSE ' + at : ''}\n   steady ${f(a)}\n   linker ${f(b)}\n   keys   ${f(h)}\n   slow   ${f(h2)}`);
}
// Every challenge must have been beaten by at least one driver in the free car.
if (require.main === module) for (const s of DE.stages) {
  const runs = [{}, { hold: true, pace: 1.05 }, { keys: true, lag: .1, pace: .85 }, { pace: 1.15 }, { dab: true }, { trick: 'spin' }, { trick: 'reverse' }, { trick: 'spin', pace: .8 }].map(o => { const r = run(s, o); r.sc.time = r.time; return r.sc; });
  for (const c of DE.challenges(s)) { const n = runs.filter(r => DE.check(c, r, s, true).done).length; console.log(n ? 'ok        ' : 'IMPOSSIBLE', s.id, c.text, `(${n} of 8 drivers)`); }
}
