// Menus, input, the main loop and saved progress.
{
const { WORLDS, stages, RAD, clamp } = DE, $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const TIERS = ['Bronze', 'Silver', 'Gold', 'Evo'], TINT = ['--bronze', '--silver', '--gold', '--evo'];
const { PAINTS, SMOKES, GLOWS, coinIcon } = DE, PAY = [100, 200, 400, 800], ROAD_COIN = 10; // coins for each badge, and for each coin on the road
// A shield with a tyre mark sweeping across it.
const badge = (tier, on) => `<svg class="badge${on ? '' : ' off'}" viewBox="0 0 26 28" role="img" aria-label="${TIERS[tier]}${on ? '' : ' not earned'}"><path d="M13 1 25 5v10c0 6-5 10-12 12C6 25 1 21 1 15V5z" fill="var(${TINT[tier]})" stroke="#2a1740" stroke-width="2" stroke-linejoin="round"/><path d="M6 19c1-7 5-10 14-10M10.500 21c1-5 4-7 9.500-7.500" fill="none" stroke="#2a1740" stroke-width="2.200" stroke-linecap="round"/></svg>`;

// Progress lives in this browser. The game still runs when storage is blocked.
let save = { best: {}, ghost: {}, paint: 0, mute: false, stage: 'c1', cars: { kestrel: {} }, car: 'kestrel', smoke: 0, glow: 0, own: { smoke: [0], glow: [0] }, streak: 0, lastDay: 0, day: 0, quest: [0, 0, 0] };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('driftevo') || '{}')); } catch {}
const store = () => { try { localStorage.setItem('driftevo', JSON.stringify(save)); } catch {} };
const earned = s => DE.badgeFor(s, save.best[s.id] || 0), badges = () => stages.reduce((n, s) => n + earned(s), 0), worldOf = s => WORLDS.find(w => w.id === s.world), open = s => s.daily || badges() >= worldOf(s).need;
// Badges won before there was a shop still pay out.
if (save.coins === undefined) { save.coins = stages.reduce((n, s) => n + PAY.slice(0, earned(s)).reduce((a, b) => a + b, 0), 0); }
if (!DE.CARS.some(c => c.id === save.car) || !save.cars[save.car]) save.car = 'kestrel';
const newDay = () => { if (save.day === DE.today()) return false; save.day = DE.today(); delete save.best.daily; delete save.ghost.daily; save.quest = [0, 0, 0]; store(); return true; };
const myCar = () => DE.CARS.find(c => c.id === save.car), mySpec = () => DE.specOf(myCar(), save.cars[save.car]), streak = () => save.lastDay === DE.today() || save.lastDay === DE.yesterday() ? save.streak : 0;

const built = {}, trackOf = s => built[s.id + (s.day || '')] ||= DE.build(s);
function route(t) { // the road as an SVG path in a 100 by 100 box
  if (t.svg) return t.svg;
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = t.start; i <= t.finish; i++) { a = Math.min(a, t.x[i]); b = Math.max(b, t.x[i]); c = Math.min(c, t.z[i]); d = Math.max(d, t.z[i]); }
  const k = 88 / Math.max(b - a, d - c), at = (x, z) => [50 - (x - (a + b) / 2) * k, 50 - (z - (c + d) / 2) * k];
  const line = (f, e) => { let s = ''; for (let i = f; i <= e; i += 3) s += (s ? 'L' : 'M') + at(t.x[i], t.z[i]).map(v => v.toFixed(1)); return s; };
  return t.svg = { at, road: line(t.start, t.finish), zones: t.zones.map(z => line(z.from, z.to)).join('') };
}

let world; try { world = new DE.World($('view')); } catch (e) { console.error(e); }
newDay();
let stage = stages.find(s => s.id === save.stage) || stages[0]; if (!open(stage)) stage = stages[0];
let view = stage.world, mode = 'menu', track, car, score, bot, clock = 0, wait = 0, tape = [], ghost = null, splits = [], cp = null, shown = 0, toastT = 0, tipT = 0, result = null, finishBadge = 0;

/* input */
const keys = {}, touch = {}, MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'hand', ShiftLeft: 'hand', ShiftRight: 'hand' };
let padWas = {};
const useTouch = on => { if (document.body.classList.toggle('touch', on) !== undefined) fit(); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = MAP[e.code];
  if (mode === 'drive' && k) { keys[k] = true; e.preventDefault(); }
  if (e.repeat) { if (mode === 'pause' || mode === 'done') e.preventDefault(); return; } // a held key must not press the results buttons
  if (e.code === 'KeyM') { save.mute = !save.mute; DE.Sound.mute(save.mute); store(); if (mode === 'drive') say(save.mute ? 'Sound off' : 'Sound on'); }
  if (mode === 'menu') {
    if (e.target.id !== 'drive' && k && k !== 'hand') { const all = stages, i = stage.daily ? 0 : all.indexOf(stage) + ({ left: -1, up: -4, right: 1, down: 4 })[k]; if (all[i]) choose(all[i]); e.preventDefault(); }
    if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') go();
    if (e.code === 'KeyG') garage();
  } else if (mode === 'garage') { if (e.code === 'Escape' || e.code === 'KeyG') home(); }
  else if (e.code === 'KeyR' || e.code === 'Backspace') { e.preventDefault(); begin(true); }
  else if (e.code === 'KeyC' && mode === 'drive') respawn();
  else if (e.code === 'Escape' || e.code === 'KeyP') mode === 'drive' ? pause() : mode === 'pause' ? resume() : home();
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (mode === 'drive') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'drive') pause(); });
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { if (!document.body.classList.contains('touch')) useTouch(true); } else if (e.pointerType === 'mouse' && document.body.classList.contains('touch')) useTouch(false); });
document.querySelectorAll('#touch button').forEach(b => {
  const set = v => { touch[b.dataset.k] = v; b.classList.toggle('on', v); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); set(true); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => set(false));
});
document.addEventListener('contextmenu', e => { if (mode === 'drive') e.preventDefault(); });
function read() {
  const on = k => keys[k] || touch[k], isTouch = document.body.classList.contains('touch');
  const inp = { steer: (on('left') ? 1 : 0) - (on('right') ? 1 : 0), gas: on('up') || (isTouch && !on('down')) ? 1 : 0, brake: on('down') ? 1 : 0, hand: !!on('hand') };
  const p = pad(); if (p) {
    const x = p.axes[0] || 0, b = i => p.buttons[i]?.value || 0; if (Math.abs(x) > .12) inp.steer = -Math.sign(x) * (Math.abs(x) - .12) / .88; if (b(14)) inp.steer = 1; if (b(15)) inp.steer = -1;
    inp.gas = Math.max(inp.gas, b(7)); inp.brake = Math.max(inp.brake, b(6)); inp.hand ||= b(0) > .5 || b(5) > .5;
  }
  return inp;
}
const pad = () => { try { return [...navigator.getGamepads()].find(p => p && p.connected); } catch { return null; } };
function padButtons() { // A to go, B to go back, Y to restart, Start to pause, d-pad to choose
  const p = pad(); if (!p) return; const hit = i => { const n = p.buttons[i]?.pressed, w = padWas[i]; padWas[i] = n; return n && !w; };
  const a = hit(0), b = hit(1), y = hit(3), st = hit(9), l = hit(14), r = hit(15);
  if (mode === 'menu') { const i = stages.indexOf(stage) + (r ? 1 : l ? -1 : 0); if ((l || r) && stages[i]) choose(stages[i]); if (a || st) go(); if (y) garage(); }
  else if (mode === 'garage') { if (b || y) home(); }
  else if (y) begin(true); else if (st) mode === 'drive' ? pause() : mode === 'pause' ? resume() : 0; else if (mode === 'drive' && b) respawn(); else if (mode !== 'drive') { if (a) $('sBtns').firstChild?.click(); else if (b) home(); }
}

/* menu */
function menu() {
  if (newDay() && stage.daily) { stage = DE.daily(); load(); attract(); }
  const total = badges(); purse(); $('carPic').innerHTML = DE.art(myCar(), PAINTS[save.paint][1]);
  $('worlds').innerHTML = WORLDS.map(w => `<button data-w="${w.id}" aria-current="${w.id === view}">${w.name}<small>${total < w.need ? `${w.need} badges` : `${w.stages.reduce((n, s) => n + earned(s), 0)} of 16`}</small></button>`).join('') + `<button data-w="daily" aria-current="${view === 'daily'}">Daily<small>${streak() ? `Day ${streak()} streak` : 'New road'}</small></button>`;
  $('stages').innerHTML = (view === 'daily' ? [stage] : WORLDS.find(w => w.id === view).stages).map(s => { const r = route(trackOf(s)); return `<button data-s="${s.id}" aria-pressed="${s === stage}"><svg class="route" viewBox="0 0 100 100" aria-hidden="true"><path d="${r.road}"/><path class="z" d="${r.zones}"/></svg><strong>${s.name}</strong><span class="row">${TIERS.map((_, i) => badge(i, earned(s) > i)).join('')}</span></button>`; }).join('') + (view === 'daily' ? DE.quests().map((q, i) => { const n = Math.min(q.goal, save.quest[i]); return `<div class="quest${n >= q.goal ? ' done' : ''}"><strong>${q.text}</strong><span>${n >= q.goal ? 'Done' : `${num(n)} of ${num(q.goal)}`}</span><div class="meter"><i style="width:${n / q.goal * 100}%"></i></div><span class="price">${coinIcon}${q.pay}</span></div>`; }).join('') : '');
  const best = save.best[stage.id], need = stage.daily ? 0 : worldOf(stage).need - total;
  $('dName').textContent = stage.name; $('dBest').textContent = best ? `Your best is ${num(best)}` : 'Not driven yet';
  $('dBadges').innerHTML = stage.badges.map((b, i) => `<li>${badge(i, earned(stage) > i)}${num(b)}</li>`).join('');
  $('drive').disabled = need > 0; $('drive').textContent = need > 0 ? `Earn ${need} more badge${need > 1 ? 's' : ''} to drive here` : 'Drive';
  fit();
}
function choose(s) { if (s !== stage) { stage = s; load(); attract(); } view = s.daily ? 'daily' : s.world; if (open(s) && !s.daily) { save.stage = s.id; store(); } menu(); }
$('worlds').onclick = e => { const b = e.target.closest('button'); if (b) { choose(b.dataset.w === 'daily' ? DE.daily() : WORLDS.find(w => w.id === b.dataset.w).stages[0]); $('worlds').querySelector('[aria-current=true]').focus(); } };
$('stages').onclick = e => { const b = e.target.closest('button'); if (b && view !== 'daily') choose(stages.find(s => s.id === b.dataset.s)); };
$('drive').onclick = () => go();
const purse = () => document.querySelectorAll('.coins').forEach(e => { e.innerHTML = coinIcon + num(save.coins); });
const dress = (car = myCar()) => world.dress(car, PAINTS[save.paint][1], SMOKES[save.smoke][1], GLOWS[save.glow][1]);
const shop = DE.garage({ save, store, badges, purse, dress, fit: () => fit(), num });
function garage() { show('garage'); shop.open(); fit(); }
$('toGarage').onclick = garage; $('toStages').onclick = () => home();
function load() {
  track = trackOf(stage); world.load(track); const r = route(track); $('mapRoad').setAttribute('d', r.road); $('mapZones').setAttribute('d', r.zones);
  $('goal').innerHTML = '<i id="gFill"></i>' + stage.badges.map((b, i) => badge(i, false).replace('<svg', `<svg style="left:${b / stage.badges[3] * 100}%"`)).join('');
}
function attract() { car = new DE.Car(track, mySpec()); car.reset(track.start + 8, 20); bot = new DE.Bot({ pace: .85 }); world.cut(); world.ghost.group.visible = false; world.drawCoins(); }
function show(m) { mode = m; document.body.className = `${m === 'menu' || m === 'garage' ? m : m === 'drive' ? 'play' : 'play over'}${document.body.classList.contains('touch') ? ' touch' : ''}`; $('sheet').hidden = m === 'menu' || m === 'garage' || m === 'drive'; fit(); }
function home() { dress(); view = stage.daily ? 'daily' : stage.world; attract(); show('menu'); menu(); }

/* a run */
function go() { if (!open(stage)) return; DE.Sound.start(); DE.Sound.mute(save.mute); document.activeElement?.blur?.(); begin(false); }
function begin(quick) {
  if (!open(stage)) return;
  dress(); car = new DE.Car(track, mySpec()); score = new DE.Score(track); bot = null; clock = 0; wait = quick ? .8 : 1.8; tape = []; splits = []; shown = 0; cp = null; result = null; finishBadge = 0;
  ghost = save.ghost[stage.id] || null; world.cut(); world.clearMarks(); $('hStage').textContent = stage.name; $('toast').className = '';
  show('drive'); hud(true);
  const first = !Object.keys(save.best).length; tipT = first ? 12 : 0;
  $('tip').textContent = first ? (document.body.classList.contains('touch') ? 'Steer into the corner and hold Drift to break the tail loose. Steering harder swings it wider.' : 'Steer into the corner and tap Space to break the tail loose. Keep the gas on, and steer harder for more angle.') : '';
}
function respawn() { if (!cp || wait > 0) { begin(true); return; } score.clear(); car.reset(cp.i, Math.min(cp.v, 18)); world.cut(); say('Back to checkpoint'); }
function pause() { show('pause'); sheet('Paused', `<p>${stage.name}, ${num(score.total)} points so far.</p>`, [['Resume', resume], ['Restart', () => begin(true)], ['Stages', home]]); }
function resume() { show('drive'); last = performance.now(); }
function sheet(title, body, btns) { $('sTitle').textContent = title; $('sBody').innerHTML = body; $('sBtns').innerHTML = ''; btns.forEach(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'go'; b.onclick = f; $('sBtns').append(b); }); if (mode !== 'drive') $('sBtns').firstChild.focus({ preventScroll: true }); }
function finish() {
  score.bank(); drain(); const old = save.best[stage.id] || 0, was = DE.badgeFor(stage, old), pts = score.total, now = DE.badgeFor(stage, pts), before = badges();
  if (pts > old) { save.best[stage.id] = pts; save.ghost[stage.id] = { tape, splits }; store(); }
  // Pay out: coins from the road, the score, first-time badges, quests and the daily streak.
  const pay = [['Road', score.coins * ROAD_COIN], ['Score', Math.round(pts / 100)], ['New badges', PAY.slice(was, now).reduce((a, b) => a + b, 0)]], did = [];
  const fresh = newDay() && stage.daily, tally = { links: score.links, zones: score.zonesClean, coins: score.coins, chain: score.topChain, edge: Math.round(score.edgeM), runs: 1, daily: stage.daily && !fresh ? 1 : 0 };
  DE.quests().forEach((q, i) => { const had = save.quest[i]; save.quest[i] = q.best ? Math.max(had, tally[q.id]) : had + tally[q.id]; if (had < q.goal && save.quest[i] >= q.goal) { did.push(q.text); pay.push(['Quest', q.pay]); } });
  if (save.lastDay !== DE.today()) { save.streak = save.lastDay === DE.yesterday() ? save.streak + 1 : 1; save.lastDay = DE.today(); pay.push([`Day ${save.streak} streak`, 100 * Math.min(7, save.streak)]); }
  const sum = pay.reduce((n, p) => n + p[1], 0); save.coins += sum; store(); purse();
  const total = badges(), opened = WORLDS.filter(w => w.need > before && w.need <= total).map(w => w.name), paints = PAINTS.filter(p => p[2] > before && p[2] <= total).map(p => p[0]);
  bot = new DE.Bot(); show('done'); world.ghost.group.visible = false;
  const next = stage.daily ? null : stages[stages.indexOf(stage) + 1], title = now > was ? `${TIERS[now - 1]} badge earned` : pts > old ? 'New best' : now ? `${TIERS[now - 1]} run` : 'Finished';
  const line = now < 4 ? `${num(stage.badges[now] - pts)} more for ${TIERS[now].toLowerCase()}.` : 'Every badge on this stage is yours.';
  const btns = [['Retry', () => begin(true)]]; if (next && open(next)) { const b = ['Next stage', () => { stage = next; save.stage = next.id; store(); load(); begin(false); }]; now > was ? btns.unshift(b) : btns.push(b); } btns.push(['Garage', garage], ['Stages', home]);
  sheet(title, `<div id="sBig"><b>${num(pts)}</b><span class="row">${TIERS.map((_, i) => badge(i, now > i)).join('')}</span></div><p>${line}${old && pts <= old ? ` Your best is ${num(old)}.` : ''}</p>${opened.length ? `<p>${opened.join(' and ')} is now open.</p>` : ''}${paints.length ? `<p>New paint: ${paints.join(', ')}.</p>` : ''}${did.length ? `<p>Quest done: ${did.join(', ').toLowerCase()}.</p>` : ''}<p class="pay"><span>${coinIcon}+${num(sum)}</span>${pay.filter(p => p[1]).map(p => `<span>${p[0]} ${num(p[1])}</span>`).join('')}</p>
    <dl><div><dt>Time</dt><dd>${clock.toFixed(2)}</dd></div><div><dt>Best chain</dt><dd>${num(score.topChain)}</dd></div><div><dt>Clean zones</dt><dd>${score.zonesClean} of ${track.zones.length}</dd></div><div><dt>Links</dt><dd>${score.links}</dd></div></dl>`, btns);
  DE.Sound.tone(now > was ? [523, 659, 784, 1047] : [440, 554], .1);
}
function say(t, bad) { $('toast').textContent = t; $('toast').className = 'on' + (bad ? ' bad' : ''); toastT = 1.3; }
function drain() {
  for (const { type, data } of score.events.splice(0)) {
    if (type === 'bank') { say(`+${num(data)}`); DE.Sound.tone([660, 880]); }
    if (type === 'lost') { say(`${data}, chain lost`, true); DE.Sound.tone([200, 140], .09, 'sawtooth', .16); }
    if (type === 'tap') say('Wall tap, multiplier down', true);
    if (type === 'coin') { clearTimeout(DE.ct); DE.pitch = Math.min(9, (DE.pitch || 0) + 1); DE.ct = setTimeout(() => DE.pitch = 0, 700); DE.Sound.tone([988 + DE.pitch * 45, 1319 + DE.pitch * 60], .05, 'triangle', .13); }
    if (type === 'air') { say(`${data.toFixed(1)}s air +${num(Math.round(data * 260))}`); DE.Sound.tone([392, 587]); }
    if (type === 'link') { say('Linked'); DE.Sound.tone([784]); }
    if (type === 'mult') DE.Sound.tone([587 + score.mult * 60]);
    if (type === 'zone') { say(`Clean zone +${data}`); DE.Sound.tone([659, 988]); }
  }
}
const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud(reset) {
  shown += (score.total - shown) * .16; if (reset || Math.abs(score.total - shown) < 2) shown = score.total;
  put('hScore', num(shown)); put('hTime', clock.toFixed(2)); put('hSpeed', String(Math.round(Math.abs(car.v) * 3.6))); put('hAngle', score.drifting ? Math.round(Math.abs(car.beta) / RAD) + '°' : '');
  if (reset || hud.c !== score.coins) { hud.c = score.coins; $('hCoins').innerHTML = coinIcon + score.coins + ' of ' + track.coins.length; }
  if (car.dead > 1.5 && !$('toast').className.includes('on')) say('Engine off', true);
  const live = score.chain >= 1; $('chain').className = (live ? 'on' : '') + (score.drifting && track.zone[car.idx] >= 0 ? ' zone' : '');
  if (live) { put('cPts', num(score.chain)); put('cMult', '×' + score.mult); $('cFuse').style.transform = `scaleX(${1 - clamp(score.idle / DE.RULES.grace, 0, 1)})`; }
  const B = stage.badges, n = DE.badgeFor(stage, score.total); $('gFill').style.width = clamp(shown / B[3] * 100, 0, 100) + '%';
  if (n !== finishBadge || reset) { const it = $('goal').querySelectorAll('.badge'); it.forEach((e, i) => e.classList.toggle('off', i >= n)); if (n > finishBadge && !reset) { it[n - 1].classList.add('pop'); setTimeout(() => it.forEach(e => e.classList.remove('pop')), 500); DE.Sound.tone([784, 988, 1175]); } finishBadge = n; }
  put('gNext', n < 4 ? `${TIERS[n]} at ${num(B[n])}` : 'All badges earned');
  put('count', wait > 0 && mode === 'drive' ? String(Math.ceil(wait / .6)) : clock > 0 && clock < .6 ? 'Go' : '');
  const p = route(track).at(car.x, car.z); $('mapCar').setAttribute('cx', p[0]); $('mapCar').setAttribute('cy', p[1]);
}

const DT = 1 / 120; let acc = 0, last = performance.now();
function tick(inp) {
  if (mode === 'menu' || mode === 'garage') { car.step(DT, inp); if (car.f > track.finish + 30) attract(); return; }
  if (mode === 'done') { if (car.f > track.finish + 12) inp = { steer: 0, gas: 0, brake: 1, hand: false }; car.step(DT, inp); if (car.v < 0) car.v = 0; return; }
  if (wait > 0) { const w = Math.ceil(wait / .6); wait -= DT; if (wait <= 0) DE.Sound.tone([880], 0, 'square', .12); else if (Math.ceil(wait / .6) < w) DE.Sound.tone([440], 0, 'square', .1); return; }
  const n = Math.round(clock / DT); if (n % 12 === 0) tape.push(+car.x.toFixed(2), +car.y.toFixed(2), +car.z.toFixed(2), +car.h.toFixed(3));
  clock += DT; car.step(DT, inp); score.step(DT, car);
  if (car.hit > 1.5) DE.Sound.tone([90 + car.hit * 4], 0, 'square', .2); if (car.boosted) { car.boosted = false; DE.Sound.tone([330, 495, 742], .05, 'sawtooth', .1); }
  while (splits.length < track.cps.length && car.f >= track.cps[splits.length]) { // checkpoint: compare with the best run
    const i = splits.length, now = Math.round(score.total + score.chain * score.mult); splits.push(now); cp = { i: track.cps[i], v: car.v };
    const old = ghost?.splits?.[i]; if (old !== undefined) { const d = now - old; say(`${d >= 0 ? '+' : '−'}${num(Math.abs(d))} on your best`, d < 0); } else say(`Checkpoint ${i + 1}`);
  }
  if (car.f >= track.finish) finish();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; padButtons(); advance(dt);
}
function advance(dt) {
  const run = mode !== 'pause', inp = bot ? null : read(); let used = inp || { steer: 0, gas: 1, brake: 0, hand: false };
  if (run) { acc += dt; while (acc >= DT) { acc -= DT; if (bot) used = bot.drive(car); tick(used); world.effects(DT, car, used); } }
  if (mode === 'drive') {
    world.drawCoins(score.got); drain(); hud(); toastT -= dt; if (toastT <= 0) $('toast').className = $('toast').className.replace('on', ''); if (tipT > 0 && wait <= 0 && (tipT -= dt) <= 0) put('tip', '');
    const g = ghost?.tape, q = clock * 10, i = (q | 0) * 4, m = world.ghost.group; m.visible = !!g && clock > 0 && i + 7 < g.length;
    if (m.visible) { const u = q % 1, l = k => g[i + k] + (g[i + k + 4] - g[i + k]) * u; world.pose(world.ghost, l(0), l(1), l(2), g[i + 3] + DE.wrap(g[i + 7] - g[i + 3]) * u); const p = route(track).at(l(0), l(2)); $('mapGhost').setAttribute('cx', p[0]); $('mapGhost').setAttribute('cy', p[1]); }
    $('mapGhost').style.display = m.visible ? '' : 'none';
  }
  DE.Sound.set(car, used, mode === 'drive'); if (mode === 'menu' || mode === 'garage') world.drawCoins(); world.frame(run ? dt : 0, car, used, mode === 'menu' || mode === 'done' || mode === 'garage');
}
function fit() { if (world) world.size(innerWidth, innerHeight, mode === 'menu' ? $('dock').offsetHeight : mode === 'garage' ? $('garage').offsetHeight : mode === 'done' ? $('sheet').offsetHeight : 0); }
addEventListener('resize', fit); $('bPause').onclick = pause; $('bRestart').onclick = () => begin(true);

if (!world) { $('nogl').hidden = false; $('dock').hidden = true; }
else {
  world.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; if (matchMedia('(hover: none) and (pointer: coarse)').matches) document.body.classList.add('touch');
  if (badges() < PAINTS[save.paint]?.[2] || !PAINTS[save.paint]) save.paint = 0;
  const boot = () => { load(); dress(); attract(); menu(); last = performance.now(); if (!DE.hold) requestAnimationFrame(frame); };
  // Gates are painted with the title font, so give it a moment to arrive.
  Promise.race([document.fonts?.load('84px "Dela Gothic One"').catch(() => 0), new Promise(r => setTimeout(r, 1500))]).then(boot);
  DE.debug = { world, advance, garage, menu, go, begin, choose, auto: o => bot = new DE.Bot(o), get mode() { return mode; }, get car() { return car; }, get score() { return score; }, save };
}
}
