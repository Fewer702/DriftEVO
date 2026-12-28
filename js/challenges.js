// Three challenges per stage. They are the only way to earn coins.
{
const num = n => Math.round(n).toLocaleString('en-US');
// at(run) is how far along you are. end: true means it can only be judged at the finish line.
const KINDS = {
  zones: { text: n => `Drive ${n} clean zones`, at: r => r.zonesClean },
  links: { text: n => `Link ${n} drifts`, at: r => r.links },
  chain: { text: n => `Score ${num(n)} in one chain`, at: r => r.topChain },
  edge: { text: n => `Drift ${n} m along the edge`, at: r => Math.floor(r.edgeM) },
  air: { text: n => `Spend ${n} s in the air`, at: r => +r.airTime.toFixed(1) },
  hold: { text: n => `Hold a 45° slide for ${n} s`, at: r => +r.bestHold.toFixed(1) },
  speed: { text: n => `Reach ${n} km/h`, at: r => Math.floor(r.top) },
  time: { text: n => `Finish within ${n} s`, end: true, ok: (r, n) => r.time <= n, spoilt: (r, n) => r.time > n },
  place: { text: n => n === 1 ? 'Win the race' : `Finish in the top ${n}`, end: true, ok: (r, n) => r.place <= n, spoilt: () => false },
  boosts: { text: n => `Fire ${n} drift boosts`, at: r => r.boosts || 0 },
  spins: { text: n => n > 1 ? `Spin ${n} full 360s` : 'Spin a full 360', at: r => r.spins },
  reverse: { text: n => n > 1 ? `Make ${n} reverse entries` : 'Make a reverse entry', at: r => r.reverses },
  walls: { text: () => 'Win bronze without hitting a wall', end: true, ok: (r, n, s) => !r.walls && r.total >= s.badges[0], spoilt: r => r.walls > 0 },
  nohand: { text: () => 'Win bronze without the handbrake', end: true, ok: (r, n, s) => !r.hand && r.total >= s.badges[0], spoilt: r => r.hand },
};
// Easy, medium, hard. Every one has been beaten by a test driver in the free car (tools/simulate.js checks this).
const LIST = {
  c1: 'zones 4, links 3, time 22.5', c2: 'zones 4, nohand, links 6', c3: 'chain 10000, walls, hold 1', c4: 'links 4, zones 6, chain 24000',
  t1: 'zones 4, links 5, chain 18000', t2: 'links 4, nohand, hold 1.5', t3: 'air 0.8, speed 160, links 8', t4: 'zones 5, edge 40, chain 26000',
  i1: 'air 1, reverse 1, chain 14000', i2: 'zones 3, spins 1, links 6', i3: 'air 2, reverse 2, chain 18000', i4: 'air 2, spins 2, zones 5',
  d1: 'zones 4, time 30, edge 45', d2: 'links 3, nohand, speed 148', d3: 'chain 12000, links 6, time 31.5', d4: 'links 6, hold 1, chain 33000',
  s1: 'speed 135, zones 4, chain 21000', s2: 'zones 4, hold 1.2, edge 40', s3: 'links 5, nohand, time 33.2', s4: 'zones 5, links 9, chain 38000',
  a1: 'air 1.5, walls, chain 18000', a2: 'links 4, time 28.6, chain 25000', a3: 'speed 170, hold 1.5, edge 45', a4: 'air 2.5, zones 6, links 10',
};
const PAY = [300, 600, 1200], DAILY = [300, 600, 900], AGAIN = .2; // beating one again pays a fifth
const parse = s => s.split(', ').map(p => { const [kind, n] = p.split(' '); return { kind, n: +n || 0 }; });
function challenges(stage) {
  const list = stage.tasks ? stage.tasks : parse(LIST[stage.id]), pay = stage.daily ? DAILY : PAY;
  return list.map((c, i) => ({ ...c, text: KINDS[c.kind].text(c.n), pay: pay[i], again: pay[i] * AGAIN }));
}
// run is the Score object plus time. finished is true once the car is over the line.
function check(c, run, stage, finished) {
  const k = KINDS[c.kind]; if (k.end) return { done: finished && k.ok(run, c.n, stage), spoilt: k.spoilt(run, c.n), at: null };
  const at = k.at(run); return { done: at >= c.n, spoilt: false, at: Math.min(at, c.n) };
}
// The daily road's challenges come from what two test drivers managed on it.
function dailyTasks(a, b, day) {
  const links = Math.max(a.sc.links, b.sc.links), zones = Math.max(a.sc.zonesClean, b.sc.zonesClean), chain = Math.max(a.sc.topChain, b.sc.topChain);
  return [{ kind: 'zones', n: Math.max(1, zones - 1) }, day % 2 && !a.sc.walls ? { kind: 'walls', n: 0 } : { kind: 'links', n: Math.max(2, Math.floor(links * .7)) },
    day % 3 ? { kind: 'chain', n: Math.floor(chain * .85 / 500) * 500 } : { kind: 'time', n: Math.ceil(Math.min(a.time, b.time) * 1.01 * 2) / 2 }];
}
Object.assign(DE, { challenges, check, dailyTasks });
}
