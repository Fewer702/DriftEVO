// Stage definitions and the track builder. No rendering here, so tools/simulate.js can run it in Node.
globalThis.DE = globalThis.DE || {};
{
// Each stage is a string of road pieces:
//   S80        80 m straight            L30x90   left corner, 30 m radius, 90 degrees (R = right)
//   ^5 / v5    climb / descend at 5%
//   z drift zone    ! boost pad    !! super boost    j jump    e engine-off pad    c checkpoint
//   J big jump over a gap in the road: put it on a straight of 130 m or more, with a boost
//   x scramble crossing    b railway bridge overhead
//   a/d/i/g/p       asphalt, dirt, ice, grass or plastic from here on
// badges = score needed for bronze, silver, gold, evo. Run `node tools/simulate.js` after changing a road.
const WORLDS = [
  { id: 'coast', name: 'Coast', need: 0, stages: [
    { id: 'c1', name: 'Slipway', road: 'S90 R45x80z S50 L40x95zc S60 R34x120z S45c L48x90z S70' },
    { id: 'c2', name: 'Ferry road', road: 'S80 L38x75z R38x75z S60c R30x130z S40! L55x110z S30c L32x70 R32x115z S60' },
    { id: 'c3', name: 'Breakwater', road: 'S70^3 R60x140z S30c L28x100^3 L45x60z S50v4 R26x150zc S40v4 L50x120z S30c R36x70z L36x70z S60' },
    { id: 'c4', name: 'Lighthouse', road: 'S60^5 L26x165z^5 S55^5c R26x165z^5 S45^3 L40x80z S30c R70x100z! S20v5 L30x140zv5 S40c R42x90z L30x60 S60' } ] },
  { id: 'downtown', name: 'Downtown', need: 0, stages: [
    { id: 't1', name: 'Scramble', road: 'S110x R34x90z S50 L34x90zc S80b R42x90z L32x100zc S70x R45x110z S70' },
    { id: 't2', name: 'Neon alley', road: 'S80 L28x90z S40 R28x90zc S40 L32x120z R32x120zc S80x L26x150z S70b R50x70zc L40x80z S60' },
    { id: 't3', name: 'Under the tracks', road: 'S100b R48x110z L36x90zc S110!j R30x90z S60x L30x90zc R40x70z S60b L45x120z S60' },
    { id: 't4', name: 'Last train', road: 'S110!x L32x90z S50 R32x90zc L60x100z S70b R26x150zc S110!j L36x80z R36x80zc S80x L30x120z R50x90z S70' } ] },
  { id: 'island', name: 'Island', need: 0, stages: [
    { id: 'i1', name: 'Palm run', road: 'S80 R55x80z S140!Jc L50x100z S50 R40x90zc L44x80z S60' },
    { id: 'i2', name: 'Boat hop', road: 'S140!J L60x90z S40 R36x110zc S140!J L45x90zc R50x70z S60' },
    { id: 'i3', name: 'Lagoon', road: 'S70 L38x90z R35x100zc S140!J R60x80z S50 L48x70zc S140!J L30x130z S60' },
    { id: 'i4', name: 'Volcano', road: 'S60^4 L30x150z^4 S50^4c R34x140z S140!J L50x100zcv3 S50v4 R30x110z S140!Jc L60x80z R40x100z S60' } ] },
  { id: 'canyon', name: 'Canyon', need: 5, stages: [
    { id: 'd1', name: 'Dry wash', road: 'S80d L55x90z S50 R48x120zc S60 L60x70 R60x100z S40c L46x130z S70' },
    { id: 'd2', name: 'Red cut', road: 'S70a R34x90z S40 L30x100zc S50d! R58x130z S30 L50x90zc S30a R28x110z L34x80z S60' },
    { id: 'd3', name: 'Hairpin mesa', road: 'S60a^4 R26x170z^4 S70c L26x170z^4 S60d R48x100zc S40v4 L55x140zv4 S40a!c R32x80z L32x90z S60' },
    { id: 'd4', name: 'Rattlesnake', road: 'S60d L46x70z R46x100z L46x100zc R46x100z S40a! L30x150z S40c R40x60z L40x60 R28x140zc S30d L60x120z S60' } ] },
  { id: 'summit', name: 'Summit', need: 13, stages: [
    { id: 's1', name: 'First frost', road: 'S80a R40x80z S50i L75x90zc S60 R70x100z S40ac L34x110z S70' },
    { id: 's2', name: 'Glass lake', road: 'S70i L80x110z R80x90zc S60a! R32x120z S40i L75x120zc S50 R70x60z S60' },
    { id: 's3', name: 'Switchback', road: 'S50av5 R24x172zv5 S80v5c L24x172zv5 S70v5 R24x172zv5c S60iv3 L70x120z S50a!c R36x90z L30x70z S60' },
    { id: 's4', name: 'Evolution', road: 'S60a^4 L30x120z^4 R34x100z^4 S40c! L55x80zd R50x110z S40c R70x60zi L70x130z S50ac R26x150zv5 S30v5 L30x100zv5 R40x90zc L28x60z S70' } ] },
  { id: 'arena', name: 'Arena', need: 22, stages: [
    { id: 'a1', name: 'Opening night', road: 'S110a!j R48x100z S60c L40x120z S100j R44x90zc L44x90z S70' },
    { id: 'a2', name: 'Turf war', road: 'S80a L50x90z S50g R52x130zc S60 L46x100z S100pj R40x110zc L36x70z S60' },
    { id: 'a3', name: 'Toy road', road: 'S70p R40x90z L40x90zc S130!!j R55x140z S40ac L30x160z S60pe R60x70zc S30 L45x80z S60' },
    { id: 'a4', name: 'Grand final', road: 'S110a!j L45x110z S40c R30x150z S110p!!j L60x100zc S50g R48x110z S60ae L34x80zc R34x120z S100j L40x100zc R52x60z S70' } ] },
];
// bronze, silver, gold, evo
const BADGES = {
  c1: [5250, 9750, 14250, 17500],
  c2: [6250, 11500, 16750, 20500],
  c3: [7750, 14250, 20750, 25500],
  c4: [8750, 15750, 23000, 28250],
  d1: [8000, 14750, 21750, 26500],
  d2: [7750, 14250, 20750, 25250],
  d3: [8500, 15250, 22250, 27500],
  d4: [11500, 21250, 31000, 37750],
  s1: [7000, 13000, 19000, 23250],
  s2: [11750, 21500, 31250, 38250],
  s3: [9000, 16500, 24000, 29500],
  s4: [13750, 25250, 36500, 44750],
  t1: [6000, 11250, 16250, 19750],
  t2: [8250, 15250, 22250, 27250],
  t3: [7500, 14000, 20250, 24750],
  t4: [10000, 18250, 26250, 32250],
  i1: [6000, 11250, 16250, 20000],
  i2: [6000, 11250, 16250, 20000],
  i3: [8500, 15500, 22500, 27500],
  i4: [10750, 19750, 28500, 35000],
  a1: [6000, 10750, 15750, 19250],
  a2: [8250, 15250, 22250, 27250],
  a3: [9750, 18000, 26250, 32000],
  a4: [11500, 21250, 31000, 38000],
};

const STEP = 2, HALF = 7.5, WALL = 9;
const SURF = {
  a: { name: 'Asphalt', lat: 24, grip: 23, drive: 1, scrub: 1 },
  d: { name: 'Dirt', lat: 18.5, grip: 15, drive: .92, scrub: .82 },
  i: { name: 'Ice', lat: 13, grip: 9, drive: .74, scrub: .62 },
  g: { name: 'Grass', lat: 16.5, grip: 13, drive: .9, scrub: .78 },
  p: { name: 'Plastic', lat: 21, grip: 18, drive: 1.22, scrub: 1.05 },
};
function smooth(a, w) {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) {
    let s = 0;
    for (let j = -w; j <= w; j++) s += a[Math.max(0, Math.min(a.length - 1, i + j))];
    out[i] = s / (2 * w + 1);
  }
  return out;
}
function build(stage) {
  const k = [], g = [], surf = [], zone = [], boosts = [], cps = [], zones = [], jumps = [], gaps = [], cuts = [], crossings = [], bridges = [];
  let sf = 'a';
  const add = (len, kk, gg, z) => {
    for (let i = 0, n = Math.round(len / STEP); i < n; i++) { k.push(kk); g.push(gg); surf.push(sf); zone.push(z); }
  };
  const tokens = stage.road.split(' ').map(t => t.match(/^([SLR])(\d+)(?:x(\d+))?(.*)$/));
  const first = tokens[0][4].match(/[adigp]/); if (first) sf = first[0];
  add(30, 0, 0, -1);
  const start = k.length;
  let inZone = false;
  for (const [, type, a, deg, rest] of tokens) {
    const s = rest.match(/[adigp]/); if (s) sf = s[0];
    const gr = rest.match(/([v^])(\d+)/), grade = gr ? (gr[1] === 'v' ? -1 : 1) * gr[2] / 100 : 0;
    if (rest.includes('c')) cps.push(k.length);
    if (rest.includes('!')) boosts.push({ i: k.length + 3, super: rest.includes('!!') });
    if (rest.includes('J')) { const j = k.length + 14; jumps.push(j); gaps.push({ j, from: j + 3.6, to: j + 14 }); }
    if (rest.includes('j')) jumps.push(k.length + (rest.includes('!') ? 14 : 8));
    if (rest.includes('e')) cuts.push(k.length + 4);
    if (rest.includes('x')) crossings.push(k.length + Math.round(a / STEP * .6));
    if (rest.includes('b')) bridges.push(k.length + Math.round(a / STEP * .55));
    const z = rest.includes('z');
    if (z && !inZone) zones.push({ from: k.length, to: 0 });
    inZone = z;
    if (type === 'S') add(+a, 0, grade, z ? zones.length - 1 : -1);
    else add(a * deg * Math.PI / 180, (type === 'L' ? 1 : -1) / a, grade, z ? zones.length - 1 : -1);
    if (z) zones[zones.length - 1].to = k.length;
  }
  const finish = k.length;
  add(130, 0, 0, -1);
  const n = k.length, K = smooth(smooth(k, 3), 3), G = smooth(smooth(g, 8), 8);
  const x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n), h = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    h[i] = h[i - 1] + K[i - 1] * STEP;
    const m = (h[i] + h[i - 1]) / 2;
    x[i] = x[i - 1] + Math.sin(m) * STEP; z[i] = z[i - 1] + Math.cos(m) * STEP; y[i] = y[i - 1] + G[i - 1] * STEP;
  }
  return { crossings, bridges, jumps, gaps, cuts, stage, n, x, y, z, h, k: K, g: G, surf, zone, zones, boosts, cps, start, finish, STEP, HALF, WALL, length: (finish - start) * STEP };
}
// Nearest point on the road, searched around the last known index. off > 0 is left of centre.
function locate(t, px, pz, hint, span = 14) {
  let best = 1e9, bi = hint;
  for (let i = Math.max(0, hint - span), e = Math.min(t.n - 1, hint + span); i <= e; i++) {
    const d = (t.x[i] - px) ** 2 + (t.z[i] - pz) ** 2;
    if (d < best) { best = d; bi = i; }
  }
  const s = Math.sin(t.h[bi]), c = Math.cos(t.h[bi]), dx = px - t.x[bi], dz = pz - t.z[bi];
  const along = (dx * s + dz * c) / STEP, f = Math.max(0, Math.min(t.n - 1.001, bi + along)), i = f | 0, u = f - i;
  return { i: bi, f, off: dx * c - dz * s, y: t.y[i] + (t.y[i + 1] - t.y[i]) * u, h: t.h[i] + (t.h[i + 1] - t.h[i]) * u, g: t.g[i] };
}
const stages = WORLDS.flatMap(w => w.stages.map(s => Object.assign(s, { world: w.id })));
for (const s of stages) s.badges = BADGES[s.id] || [1, 2, 3, 4];
Object.assign(DE, { WORLDS, stages, SURF, build, locate });
}
