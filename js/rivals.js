// The AI drivers you see on every stage. Kaze follows the best route found by tools/best-route.js; the others drive a fresh run now and then.
{
const R = Math.random, RIVALS = [
  { name: 'Kaze', car: 'kestrel', paint: '#19d5e8', best: true, off: -3.4 },
  { name: 'Mochi', car: 'pip', paint: '#ffc21a', off: 3.4, wait: .35, opts: () => ({ hold: true, pace: .95 + R() * .15, lane: 1.5 + R() * 2, line: -1 + R() * 2, swing: 5 + R() * 5 }) },
  { name: 'Juno', car: 'bison', paint: '#7b4dff', off: -1.2, wait: .7, opts: () => ({ pace: .85 + R() * .2, line: 2 + R() * 2.5, lane: -3 + R() * 2, early: .5 + R() * .4 }) },
  { name: 'Rook', car: 'mule', paint: '#3ddc84', off: 1.8, wait: 1.1, opts: () => ({ pace: .7 + R() * .15, line: -2 + R() * 2, lane: -1 + R() * 4, look: .15 + R() * .2 }) },
];
// Drive a stage and write down where the car was ten times a second: x, z, heading, height.
function record(stage, t, opts, spec) {
  const car = new DE.Car(t, spec), sc = new DE.Score(t), bot = new DE.Bot(opts), tape = []; let n = 0;
  while (car.f < t.finish + 20 && n < 12000) { if (n % 12 === 0) tape.push(Math.round(car.x * 10), Math.round(car.z * 10), Math.round(DE.wrap(car.h) * 100), Math.round(car.air * 10)); const i = bot.drive(car); car.step(1 / 120, i); if (car.f < t.finish) sc.step(1 / 120, car, i); n++; }
  sc.bank(); return { score: sc.total, tape };
}
const cache = {};
// The field for a stage. fresh swaps one driver's run for a new one, so no two attempts look the same.
DE.rivals = (stage, t, fresh) => {
  const key = stage.id + (stage.day || ''), had = cache[key], spec = r => DE.specOf(DE.CARS.find(c => c.id === r.car));
  if (had) { if (fresh) { const i = 1 + (R() * 3 | 0); had[i] = { ...RIVALS[i], ...record(stage, t, RIVALS[i].opts(), spec(RIVALS[i])) }; } return had; }
  return cache[key] = RIVALS.map(r => {
    if (!r.best) return { ...r, ...record(stage, t, r.opts(), spec(r)) };
    if (DE.BEST[stage.id]) return { ...r, ...DE.BEST[stage.id] };
    let top = null; for (let i = 0; i < 14; i++) { const run = record(stage, t, { hold: true, pace: .95 + R() * .3, swing: 5 + R() * 5, line: R() * 3, swap: .5 + R() * 2 }); if (!top || run.score > top.score) top = run; } return { ...r, ...top }; // the daily road is new, so look for a good run now
  });
};
}
