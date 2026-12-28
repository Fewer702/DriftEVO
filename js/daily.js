// One new road and three quests per date. Everyone who plays on the same date gets the same ones.
{
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };
const SURFACES = { coast: 'aaa', canyon: 'add', summit: 'aii', arena: 'agp' };
function clear(t) { // no part of the road comes near another part
  for (let i = 0; i < t.n; i += 3) for (let j = i + 40; j < t.n; j += 3) if ((t.x[i] - t.x[j]) ** 2 + (t.z[i] - t.z[j]) ** 2 < 1300) return false;
  return true;
}
function road(R, world) {
  const pick = a => a[R() * a.length | 0], out = [`S${80 + (R() * 4 | 0) * 10}a`]; let dir = R() < .5 ? 'L' : 'R', turned = 0; const corners = 6 + (R() * 3 | 0);
  for (let i = 0; i < corners; i++) {
    const deg = 60 + (R() * 9 | 0) * 10, rad = 30 + (R() * 7 | 0) * 5; if (R() < .15) dir = dir === 'L' ? 'R' : 'L';
    out.push(`${dir}${rad}x${deg}z${i % 2 ? 'c' : ''}`); turned += deg; dir = dir === 'L' ? 'R' : 'L';
    if (i === corners - 1) break; const q = R();
    if (q < .22) out.push('S110!j'); else if (q < .7) out.push(`S${30 + (R() * 5 | 0) * 10}${pick(SURFACES[world])}${R() < .25 ? '!' : ''}${R() < .35 ? pick(['v4', '^4']) : ''}`);
  }
  return out.concat('S70').join(' ');
}
let made = null;
function daily(day = today()) {
  if (made?.day === day) return made;
  const R = rng(day), world = ['coast', 'canyon', 'summit', 'arena'][R() * 4 | 0];
  for (let i = 0; i < 80; i++) {
    const s = { id: 'daily', day, name: 'Daily road', world, daily: true, road: road(R, world), badges: [1, 2, 3, 4] }; if (!clear(DE.build(s))) continue;
    const a = DE.trial(s, {}), b = DE.trial(s, { hold: true, pace: 1.05 }); if (a.lost || a.time > 60 || a.time < 18) continue;
    s.badges = DE.badgesFrom(Math.max(a.score, b.score)); return made = s;
  }
  const f = DE.stages[day % DE.stages.length]; return made = { ...f, id: 'daily', day, name: 'Daily road', daily: true };
}
// best: true means the best single run counts; otherwise runs add up over the day.
const QUESTS = [
  { id: 'links', goals: [6, 10, 15], text: n => `Link ${n} drifts` },
  { id: 'zones', goals: [6, 9, 12], text: n => `Drive ${n} clean zones` },
  { id: 'coins', goals: [40, 60, 90], text: n => `Pick up ${n} coins on the road` },
  { id: 'chain', goals: [6000, 9000, 12000], best: true, text: n => `Bank a chain of ${n.toLocaleString('en-US')}` },
  { id: 'edge', goals: [80, 120, 200], text: n => `Drift ${n} m along the edge` },
  { id: 'runs', goals: [4, 6, 8], text: n => `Finish ${n} runs` },
  { id: 'daily', goals: [1, 2, 3], text: n => n > 1 ? `Finish the daily road ${n} times` : 'Finish the daily road' },
];
function quests(day = today()) {
  const R = rng(day * 7 + 3), pool = QUESTS.slice(), out = [];
  for (let i = 0; i < 3; i++) { const q = pool.splice(R() * pool.length | 0, 1)[0], goal = q.goals[R() * 3 | 0]; out.push({ id: q.id, goal, best: !!q.best, text: q.text(goal), pay: 300 + 150 * q.goals.indexOf(goal) }); }
  return out;
}
Object.assign(DE, { daily, quests, today, yesterday, clearRoad: clear });
}
