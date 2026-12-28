// One new road per date. Everyone who plays on the same date gets the same one.
{
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const today = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return today(d); };
const SURFACES = { coast: 'aaa', downtown: 'aaa', island: 'aaa', canyon: 'add', summit: 'aii', arena: 'agp' };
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
    if (q < .26) out.push(world === 'island' ? 'S140!J' : 'S110!j'); else if (q < .7) out.push(`S${30 + (R() * 5 | 0) * 10}${pick(SURFACES[world])}${R() < .25 ? '!' : ''}${R() < .35 && world !== 'downtown' ? pick(['v4', '^4']) : ''}`);
  }
  return out.concat('S70').join(' ');
}
let made = null;
function daily(day = today()) {
  if (made?.day === day) return made;
  const R = rng(day), world = ['coast', 'downtown', 'island', 'canyon', 'summit', 'arena'][R() * 6 | 0];
  for (let i = 0; i < 80; i++) {
    const s = { id: 'daily', day, name: 'Daily road', world, daily: true, road: road(R, world), badges: [1, 2, 3, 4] }; if (!clear(DE.build(s))) continue;
    const a = DE.trial(s, {}), b = DE.trial(s, { hold: true, pace: 1.05 }); if (a.lost || a.time > 60 || a.time < 18) continue;
    s.badges = DE.badgesFrom(Math.max(a.score, b.score)); s.tasks = DE.dailyTasks(a, b, day); return made = s;
  }
  const f = DE.stages[day % DE.stages.length]; return made = { ...f, tasks: DE.challenges(f), id: 'daily', day, name: 'Daily road', daily: true };
}
Object.assign(DE, { daily, today, yesterday, clearRoad: clear });
}
