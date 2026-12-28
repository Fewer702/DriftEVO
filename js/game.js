// Menus, input, the main loop and saved progress.
{
const { WORLDS, stages, RAD, clamp } = DE, $ = id => document.getElementById(id), num = n => Math.round(n).toLocaleString('en-US');
const TIERS = ['Bronze', 'Silver', 'Gold', 'Evo'], TINT = ['--bronze', '--silver', '--gold', '--evo'];
const { PAINTS, SMOKES, MARKS, GLOWS, coinIcon } = DE;
// A shield with a tyre mark sweeping across it.
const badge = (tier, on) => `<svg class="badge${on ? '' : ' off'}" viewBox="0 0 26 28" role="img" aria-label="${TIERS[tier]}${on ? '' : ' not earned'}"><path d="M13 1 25 5v10c0 6-5 10-12 12C6 25 1 21 1 15V5z" fill="var(${TINT[tier]})" stroke="#2a1740" stroke-width="2" stroke-linejoin="round"/><path d="M6 19c1-7 5-10 14-10M10.500 21c1-5 4-7 9.500-7.500" fill="none" stroke="#2a1740" stroke-width="2.200" stroke-linecap="round"/></svg>`;

// Progress lives in this browser. The game still runs when storage is blocked.
let save = { best: {}, ghost: {}, paint: 0, mute: false, stage: 'c1', cars: { kestrel: {} }, car: 'kestrel', smoke: 0, glow: 0, marks: 0, wrap: 0, own: { wrap: [0], smoke: [0], glow: [0], marks: [0] }, streak: 0, lastDay: 0, day: 0, done: {}, keys: null, rivals: true, style: 'aggressive' };
try { save = Object.assign(save, JSON.parse(localStorage.getItem('driftevo') || '{}')); } catch {}
// A damaged or hand-edited save must never stop the game: keep what makes sense and drop the rest.
{
  const plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const keep = (o, ok) => Object.fromEntries(Object.entries(plain(o)).filter(([, v]) => ok(v)));
  save.best = keep(save.best, v => Number.isFinite(v) && v > 0); save.done = keep(save.done, v => Array.isArray(v)); save.ghost = keep(save.ghost, v => v && Array.isArray(v.tape));
  save.cars = Object.fromEntries(Object.entries(plain(save.cars)).filter(([id]) => DE.CARS.some(c => c.id === id)).map(([id, lv]) => [id, keep(lv, v => whole(v, DE.LEVELS))])); save.cars.kestrel ||= {};
  if (!Number.isFinite(save.coins) || save.coins < 0) save.coins = undefined;
  save.own = plain(save.own); for (const [k, list] of [['smoke', SMOKES], ['glow', GLOWS], ['marks', MARKS], ['wrap', DE.WRAPS]]) { save.own[k] = Array.isArray(save.own[k]) ? save.own[k].filter(i => whole(i, list.length - 1)) : []; if (!save.own[k].includes(0)) save.own[k].unshift(0); if (!save.own[k].includes(save[k])) save[k] = 0; }
  if (!whole(save.paint, PAINTS.length - 1)) save.paint = 0; if (!whole(save.streak, 1e6)) save.streak = 0; if (save.style !== 'relaxed') save.style = 'aggressive'; save.rivals = save.rivals !== false;
}
const store = () => { try { localStorage.setItem('driftevo', JSON.stringify(save)); } catch {} };
const earned = s => DE.badgeFor(s, save.best[s.id] || 0), badges = () => stages.reduce((n, s) => n + earned(s), 0), worldOf = s => WORLDS.find(w => w.id === s.world), open = s => s.daily || s.race || badges() >= worldOf(s).need;
// Saves from before the garage existed get coins for the badges already won.
if (save.coins === undefined) save.coins = stages.reduce((n, s) => n + [0, 100, 300, 700, 1500][earned(s)], 0);
for (const k of ['smoke', 'glow', 'marks', 'wrap']) save.own[k] ||= [0];
if (!DE.CARS.some(c => c.id === save.car) || !save.cars[save.car]) save.car = 'kestrel';
const newDay = () => { if (save.day === DE.today()) return false; save.day = DE.today(); delete save.best.daily; delete save.ghost.daily; delete save.done.daily; store(); return true; };
const myCar = () => DE.CARS.find(c => c.id === save.car), mySpec = () => DE.specOf(myCar(), save.cars[save.car]), streak = () => save.lastDay === DE.today() || save.lastDay === DE.yesterday() ? save.streak : 0;

const built = {}, trackOf = s => built[s.id + (s.day || '')] ||= DE.build(s);
// What a badge asks for: a score, or a place in the race.
const goal = (s, i) => s.race ? (s.badges[i] === 100 ? '1st place' : `Top ${101 - s.badges[i]}`) : num(s.badges[i]);
const tabOf = s => s.daily ? 'daily' : s.race ? 'race' : s.world;
function route(t) { // the road as an SVG path in a 100 by 100 box
  if (t.svg) return t.svg; if (t.view) return t.svg = route({ ...t.view, view: null, finish: t.lap });
  let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = t.start; i <= t.finish; i++) { a = Math.min(a, t.x[i]); b = Math.max(b, t.x[i]); c = Math.min(c, t.z[i]); d = Math.max(d, t.z[i]); }
  const k = 88 / Math.max(b - a, d - c), at = (x, z) => [50 - (x - (a + b) / 2) * k, 50 - (z - (c + d) / 2) * k];
  const line = (f, e) => { let s = ''; for (let i = f; i <= e; i += 3) s += (s ? 'L' : 'M') + at(t.x[i], t.z[i]).map(v => v.toFixed(1)); return s; };
  return t.svg = { at, road: line(t.start, t.finish), zones: t.zones.map(z => line(z.from, z.to)).join('') };
}

let world; try { world = new DE.World($('view')); } catch (e) { console.error(e); }
newDay();
let race = null, field = null, lost = 0;
let stage = stages.find(s => s.id === save.stage) || stages[0]; if (!open(stage)) stage = stages[0];
let view = stage.world, mode = 'menu', track, car, score, bot, clock = 0, wait = 0, tape = [], ghost = null, splits = [], cp = null, shown = 0, toastT = 0, tipT = 0, result = null, finishBadge = 0;

/* input */
const keys = {}, touch = {}, binds = new DE.Keys(save.keys, map => { save.keys = map; store(); }), DRIVE = ['left', 'right', 'up', 'down', 'hand'], ARROWS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
let padWas = {};
const useTouch = on => { if (document.body.classList.toggle('touch', on) !== undefined) fit(); };
let swallow = null;
addEventListener('keydown', e => {
  if (mode === 'keys' && binds.wait) { e.preventDefault(); if (!e.repeat) { swallow = e.code; binds.take(e.code); } return; }
  if ((e.ctrlKey || e.metaKey || e.altKey) && mode !== 'drive') return;
  const k = binds.action(e.code);
  if (mode === 'drive' && k) { if (DRIVE.includes(k)) keys[k] = true; e.preventDefault(); }
  if (e.repeat) { if (mode === 'pause' || mode === 'done') e.preventDefault(); return; } // a held key must not press the results buttons
  if (k === 'mute') { save.mute = !save.mute; DE.Sound.mute(save.mute); store(); if (mode === 'drive') say(save.mute ? 'Sound off' : 'Sound on'); }
  if (mode === 'menu') {
    const go4 = ARROWS[e.code] || (DRIVE.includes(k) && k !== 'hand' ? k : null);
    if (go4) { const i = stage.daily || stage.race ? 0 : stages.indexOf(stage) + ({ left: -1, up: -4, right: 1, down: 4 })[go4]; if (stages[i]) choose(stages[i]); e.preventDefault(); }
    if (e.code === 'Enter' && e.target.tagName !== 'BUTTON') go();
    if (k === 'garage') garage();
  } else if (mode === 'map') { if (e.code === 'Escape') home(); }
  else if (mode === 'garage') { if (e.code === 'Escape' || k === 'garage') home(); }
  else if (mode === 'keys') { if (e.code === 'Escape') leaveKeys(); }
  else if (k === 'restart') { e.preventDefault(); begin(true); }
  else if (k === 'check' && mode === 'drive') respawn();
  else if (e.code === 'Escape' || k === 'pause') mode === 'drive' ? pause() : mode === 'pause' ? resume() : home();
});
addEventListener('keyup', e => { if (e.code === swallow) { swallow = null; e.preventDefault(); } const k = binds.action(e.code); if (k) keys[k] = false; });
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
  else if (mode === 'keys') { if (b) leaveKeys(); }
  else if (mode === 'map') { if (b) home(); else if (a) go(); }
  else if (y) begin(true); else if (st) mode === 'drive' ? pause() : mode === 'pause' ? resume() : 0; else if (mode === 'drive' && b) respawn(); else if (mode !== 'drive') { if (a) $('sBtns').firstChild?.click(); else if (b) home(); }
}

/* menu */
function menu() {
  if (newDay() && stage.daily) { stage = DE.daily(); load(); attract(); }
  const total = badges(); purse(); $('carPic').innerHTML = DE.art(myCar(), PAINTS[save.paint][1], save.wrap);
  $('worlds').innerHTML = WORLDS.map(w => `<button data-w="${w.id}" aria-current="${w.id === view}">${w.name}<small>${total < w.need ? `${w.need} badges` : `${w.stages.reduce((n, s) => n + earned(s), 0)} of 16`}</small></button>`).join('') + `<button data-w="race" aria-current="${view === 'race'}">Race<small>100 cars</small></button><button data-w="daily" aria-current="${view === 'daily'}">Daily<small>${streak() ? `Day ${streak()} streak` : 'New road'}</small></button>`;
  $('stages').innerHTML = (view === 'daily' || view === 'race' ? [stage] : WORLDS.find(w => w.id === view).stages).map(s => { const r = route(trackOf(s)); return `<button data-s="${s.id}" aria-pressed="${s === stage}"><svg class="route" viewBox="0 0 100 100" aria-hidden="true"><path d="${r.road}"/><path class="z" d="${r.zones}"/></svg><strong>${s.name}</strong><span class="row">${TIERS.map((_, i) => badge(i, earned(s) > i)).join('')}</span></button>`; }).join('');
  const mine = save.done[stage.id] || [], quests = DE.challenges(stage).map((c, i) => `<div class="quest${mine[i] ? ' done' : ''}"><strong>${c.text}</strong><span class="price">${coinIcon}${num(mine[i] ? c.again : c.pay)}${mine[i] ? '<em>to do it again</em>' : ''}</span></div>`).join('');
  $('tasks').innerHTML = quests; if (view === 'daily') $('stages').innerHTML += `<div class="note"><strong>${streak() ? `Day ${streak()} streak` : 'No streak yet'}</strong><p>There is a new road here every day. Finish one of its challenges each day to build a streak, worth up to 700 extra coins.</p></div>`;
  if (view === 'race') $('stages').innerHTML += '<div class="note"><strong>100 cars, two laps</strong><p>You start last, against 99 AI drivers, and the cars can bump. Drift to charge a boost: it fires when you straighten up. A top 10 finish unlocks money tracks.</p></div>';
  document.body.classList.toggle('daily', view === 'daily' || view === 'race');
  $('kLine').innerHTML = `<b>${binds.drive(1)}</b> or <b>${binds.drive(0)}</b> to drive, <b>${binds.label('hand')}</b> handbrake, <b>${binds.label('restart')}</b> restart, <b>${binds.label('check')}</b> back to checkpoint. A gamepad works too.`; $('ver').textContent = `Version ${DE.VERSION}`;
  const best = save.best[stage.id], need = stage.daily || stage.race ? 0 : worldOf(stage).need - total;
  $('dName').textContent = stage.name; $('dBest').textContent = best ? `Your best is ${stage.race ? DE.nth(101 - best) : num(best)}` : 'Not driven yet';
  $('dBadges').innerHTML = stage.badges.map((b, i) => `<li>${badge(i, earned(stage) > i)}${goal(stage, i)}</li>`).join('');
  $('drive').disabled = need > 0; $('drive').textContent = need > 0 ? `Earn ${need} more badge${need > 1 ? 's' : ''} to drive here` : 'Drive';
  $('worlds').querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); fit();
}
// A short fade hides the jump between two stages behind the menu.
function soften() { if (!world.reduced) $('view').animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' }); }
function choose(s) { if (s !== stage) { stage = s; load(); attract(); soften(); } view = tabOf(s); if (open(s) && !s.daily && !s.race) { save.stage = s.id; store(); } menu(); }
$('worlds').onclick = e => { const b = e.target.closest('button'); if (b) { choose(b.dataset.w === 'daily' ? DE.daily() : b.dataset.w === 'race' ? DE.CIRCUIT : WORLDS.find(w => w.id === b.dataset.w).stages[0]); $('worlds').querySelector('[aria-current=true]').focus(); } };
$('stages').onclick = e => { const b = e.target.closest('button'); if (b && view !== 'daily' && view !== 'race') choose(stages.find(s => s.id === b.dataset.s)); };
$('drive').onclick = () => go();
const purse = () => document.querySelectorAll('.coins').forEach(e => { e.innerHTML = coinIcon + num(save.coins); });
const dress = (car = myCar()) => world.dress(car, PAINTS[save.paint][1], SMOKES[save.smoke][1], GLOWS[save.glow][1], MARKS[save.marks][1], save.wrap);
const shop = DE.garage({ save, store, badges, purse, dress, fit: () => fit(), num });
function garage() { race = null; world.clearField(); show('garage'); shop.open(); fit(); }
// The controls screen opens over the menu or a paused run, and goes back to where it came from.
let fromPause = false;
function controls() { fromPause = mode === 'pause'; show('keys'); sheet('Controls', '', [['Done', leaveKeys], ['Reset to defaults', () => binds.reset()], [`AI drivers: ${save.rivals ? 'on' : 'off'}`, e => { save.rivals = !save.rivals; store(); e.currentTarget.textContent = `AI drivers: ${save.rivals ? 'on' : 'off'}`; }], [`Drift style: ${save.style}`, e => { save.style = save.style === 'aggressive' ? 'relaxed' : 'aggressive'; car.style = save.style; store(); e.currentTarget.textContent = `Drift style: ${save.style}`; }]]); binds.render($('sBody')); }
function leaveKeys() { binds.wait = null; fromPause ? pause() : home(); }
// The map is another way to choose a stage; picking one there changes the menu too.
const atlas = DE.map({ pick: s => choose(s), drive: () => go(), close: () => home(), state: () => ({ stage, total: badges(), earned, open, best: s => save.best[s.id] ? `Your best is ${s.race ? DE.nth(101 - save.best[s.id]) : num(save.best[s.id])}` : 'Not driven yet',
  goals: s => s.badges.map((b, i) => `<li>${badge(i, earned(s) > i)}${goal(s, i)}</li>`).join(''), tasks: s => { const d = save.done[s.id] || []; return DE.challenges(s).map((c, i) => `<li class="${d[i] ? 'ok' : ''}"><i></i>${c.text}<span class="price">${coinIcon}${num(d[i] ? c.again : c.pay)}</span></li>`).join(''); }, need: s => `Earn ${worldOf(s).need - badges()} more badges` }) });
function openMap() { show('map'); atlas.open(); atlas.center(); }
$('toMap').onclick = openMap;
$('toKeys').onclick = controls; $('toGarage').onclick = garage; $('toStages').onclick = () => home();
function load() {
  track = trackOf(stage); world.load(track); const r = route(track); $('mapRoad').setAttribute('d', r.road); $('mapZones').setAttribute('d', r.zones);
  $('goal').innerHTML = '<i id="gFill"></i>' + stage.badges.map((b, i) => badge(i, false).replace('<svg', `<svg style="left:${b / stage.badges[3] * 100}%"`)).join('');
}
function attract() { car = new DE.Car(track, mySpec()); car.reset(track.start + 8, 20); bot = new DE.Bot({ pace: .85 }); world.cut(); world.ghost.group.visible = false; }
function show(m) { mode = m; document.body.className = `${view === 'daily' || view === 'race' ? 'daily ' : ''}${m === 'menu' || m === 'garage' || m === 'map' ? m : m === 'drive' ? 'play' : m === 'done' ? 'play over ended' : 'play over'}${document.body.classList.contains('touch') ? ' touch' : ''}`; $('sheet').hidden = m === 'menu' || m === 'garage' || m === 'map' || m === 'drive'; fit(); }
function home() { dress(); view = tabOf(stage); race = null; world.clearField(); attract(); show('menu'); menu(); }

/* a run */
function go() { if (!open(stage)) return; DE.Sound.start(); DE.Sound.mute(save.mute); document.activeElement?.blur?.(); begin(false); }
function begin(quick) {
  if (!open(stage)) return;
  dress(); car = new DE.Car(track, mySpec()); car.style = save.style; score = new DE.Score(track); bot = null; clock = 0; wait = quick ? .8 : 1.8; tape = []; splits = []; shown = 0; cp = null; result = null; finishBadge = 0;
  ghost = save.ghost[stage.id] || null; field = null;
  if (stage.race) { race = new DE.Race(track, car); world.showPack(race); }
  else { race = null; if (save.rivals) { field = DE.rivals(stage, track, quick); world.showRivals(field, track); } else world.clearField(); }
  world.cut(); world.clearMarks(); $('hStage').textContent = stage.name; $('toast').className = '';
  show('drive'); hud.t = null; hud(true);
  const first = !Object.keys(save.best).length; tipT = first ? 12 : 0;
  $('tip').textContent = first ? (document.body.classList.contains('touch') ? 'Steer into the corner and hold Drift to break the tail loose. Steering harder swings it wider.' : `Steer into the corner and tap ${binds.label('hand')} to break the tail loose, or just hold the turn at speed. Let go and the slide floats; steer the other way to catch it.`) : '';
}
function respawn() { if (race) { car.reset(car.idx, 12); world.cut(); return; } if (!cp || wait > 0) { begin(true); return; } score.clear(); car.reset(cp.i, Math.min(cp.v, 18)); world.cut(); say('Back to checkpoint'); }
function pause() { show('pause'); sheet('Paused', `<p>${stage.name}, ${race ? `${DE.nth(race.place)} of 100` : `${num(score.total)} points so far`}.</p>`, [['Resume', resume], ['Restart', () => begin(true)], ['Controls', controls], ['Stages', home]]); }
function resume() { show('drive'); last = performance.now(); }
function sheet(title, body, btns) { $('sTitle').textContent = title; $('sBody').innerHTML = body; $('sBtns').innerHTML = ''; btns.forEach(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'go'; b.onclick = f; $('sBtns').append(b); }); if (mode !== 'drive') $('sBtns').firstChild.focus({ preventScroll: true }); }
function finish() {
  score.bank(); drain(); const old = save.best[stage.id] || 0, was = DE.badgeFor(stage, old), pts = race ? 101 - race.finish() : score.total, now = DE.badgeFor(stage, pts), before = badges();
  if (pts > old) { save.best[stage.id] = pts; if (!race) save.ghost[stage.id] = { tape, splits }; store(); }
  // Coins come from this stage's challenges: in full the first time, a fifth after that. The daily road adds a streak bonus.
  // A daily run that crosses midnight still counts for the day it started on.
  const had = save.done[stage.id] || [false, false, false], prev = stage.daily && DE.yesterday(new Date(Math.floor(stage.day / 1e4), Math.floor(stage.day / 100) % 100 - 1, stage.day % 100));
  const dayOver = newDay() && stage.daily; score.time = clock; let sum = 0;
  const tasks = DE.challenges(stage).map((c, i) => { const ok = DE.check(c, score, stage, true).done, pay = ok ? had[i] ? c.again : c.pay : 0; sum += pay; return { ...c, ok, full: c.pay, pay, had: had[i] }; });
  if (!dayOver) save.done[stage.id] = tasks.map((c, i) => c.ok || had[i]);
  let bonus = 0; if (stage.daily && save.lastDay < stage.day && tasks.some(c => c.ok)) { save.streak = save.lastDay === prev ? save.streak + 1 : 1; save.lastDay = stage.day; bonus = 100 * Math.min(7, save.streak); sum += bonus; }
  save.coins += sum; store(); purse();
  const total = badges(), opened = WORLDS.filter(w => w.need > before && w.need <= total).map(w => w.name), paints = PAINTS.filter(p => p[2] > before && p[2] <= total).map(p => p[0]);
  bot = new DE.Bot(race ? { grip: true, pace: .9 } : {}); show('done'); DE.updates.remind(); world.ghost.group.visible = false;
  const next = stage.daily || stage.race ? null : stages[stages.indexOf(stage) + 1], title = now > was ? `${TIERS[now - 1]} badge earned` : pts > old ? 'New best' : now ? `${TIERS[now - 1]} run` : 'Finished';
  const beat = field ? 1 + field.filter(r => r.score > pts).length : 0, lead = field && field.reduce((a, r) => r.score > a.score ? r : a);
  const line = (now < 4 ? race ? `${goal(stage, now)} earns ${TIERS[now].toLowerCase()}.` : `${num(stage.badges[now] - pts)} more for ${TIERS[now].toLowerCase()}.` : 'Every badge on this stage is yours.') + (field ? ` You came ${DE.nth(beat)} of 5${beat > 1 ? `. ${lead.name} (AI) scored ${num(lead.score)}.` : ', ahead of every AI driver.'}` : '') + (race && pts >= 91 && old < 91 ? ' Money tracks are now in your garage.' : '');
  const btns = [['Retry', () => begin(true)]]; if (next && open(next)) { const b = ['Next stage', () => { stage = next; save.stage = next.id; store(); load(); begin(false); }]; now > was ? btns.unshift(b) : btns.push(b); } btns.push(['Garage', garage], ['Stages', home]);
  sheet(title, `<div id="sBig"><b>${race ? DE.nth(101 - pts) : num(pts)}</b><span class="row">${TIERS.map((_, i) => badge(i, now > i)).join('')}</span></div><p>${line}${old && pts <= old ? ` Your best is ${race ? DE.nth(101 - old) : num(old)}.` : ''}</p>${opened.length ? `<p>${opened.join(' and ')} is now open.</p>` : ''}${paints.length ? `<p>New paint: ${paints.join(', ')}.</p>` : ''}<ul class="tasks">${tasks.map(c => `<li class="${c.ok ? 'ok' : ''}"><i></i><span>${c.text}</span><b class="price">${c.pay ? coinIcon + '+' + num(c.pay) : c.had ? 'Done before' : coinIcon + num(c.full)}</b></li>`).join('')}</ul>${bonus ? `<p>Day ${save.streak} streak: +${bonus} coins.</p>` : ''}
    ${race ? `<dl><div><dt>Time</dt><dd>${clock.toFixed(2)}</dd></div><div><dt>Winner</dt><dd>${race.done[0].name}</dd></div><div><dt>Boosts</dt><dd>${race.me.boosts}</dd></div><div><dt>Passed</dt><dd>${pts - 1} cars</dd></div></dl>` : `<dl><div><dt>Time</dt><dd>${clock.toFixed(2)}</dd></div><div><dt>Best chain</dt><dd>${num(score.topChain)}</dd></div><div><dt>Clean zones</dt><dd>${score.zonesClean} of ${track.zones.length}</dd></div><div><dt>Links</dt><dd>${score.links}</dd></div></dl>`}`, btns);
  DE.Sound.tone(now > was ? [523, 659, 784, 1047] : [440, 554], .1);
}
function say(t, bad) { $('toast').textContent = t; $('toast').className = 'on' + (bad ? ' bad' : ''); toastT = 1.3; }
function drain() {
  for (const { type, data } of score.events.splice(0)) { if (race) continue; // points don't count in the race
    if (type === 'bank') { say(`+${num(data)}`); DE.Sound.tone([660, 880]); }
    if (type === 'lost') { say(data.lost ? `${data.why}: ${num(data.lost)} points lost` : data.why, true); DE.Sound.tone([200, 140], .09, 'sawtooth', .16); }
    if (type === 'tap') say('Wall tap, multiplier down', true);
    if (type === 'move') { say(`${data.name} +${num(data.points)}`); DE.Sound.tone([523, 784, 1047], .06); }
    if (type === 'air') { say(`${data.toFixed(1)}s air +${num(Math.round(data * 260))}`); DE.Sound.tone([392, 587]); }
    if (type === 'link') { say('Linked'); DE.Sound.tone([784]); }
    if (type === 'mult') DE.Sound.tone([587 + score.mult * 60]);
    if (type === 'zone') { say(`${data.bonus ? 'Clean zone' : 'Zone'} banked +${num(data.banked + data.bonus)}`); DE.Sound.tone([659, 988]); }
  }
}
const num1 = n => n.toLocaleString('en-US');
const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
function hud(reset) {
  shown += (score.total - shown) * .16; if (reset || Math.abs(score.total - shown) < 2) shown = score.total;
  if (race) { score.place = race.place; score.boosts = race.me.boosts; }
  document.body.classList.toggle('racing', !!race); put('hScore', race ? DE.nth(race.place) : num(shown)); put('hTime', clock.toFixed(2)); put('hSpeed', String(Math.round(Math.abs(car.v) * 3.6))); put('hAngle', score.drifting ? Math.round(Math.abs(car.beta) / RAD) + '°' : '');
  // Challenge list, redrawn only when something on it changes.
  score.time = clock; const live3 = DE.challenges(stage).map(c => { const r = DE.check(c, score, stage, false); return { text: c.text, r }; }), key = live3.map(q => q.r.done + '' + q.r.spoilt + q.r.at).join();
  if (hud.t !== key) { const was = hud.dn || []; hud.dn = live3.map(q => q.r.done); if (!reset && hud.dn.some((d, i) => d && !was[i])) { say('Challenge done'); DE.Sound.tone([659, 880, 1319], .08); } hud.t = key;
    $('hTasks').innerHTML = live3.map(q => `<li class="${q.r.done ? 'ok' : q.r.spoilt ? 'no' : ''}"><i></i>${q.text}${q.r.at && !q.r.done ? ` (${num1(q.r.at)})` : ''}</li>`).join(''); }
  if (car.dead > 1.5 && !$('toast').className.includes('on')) say('Engine off', true);
  const live = race ? race.me.charge > 0 : score.chain >= 1 || score.run > 0; $('chain').className = (live ? 'on' : '') + (score.drifting && track.zone[car.idx] >= 0 ? ' zone' : '');
  if (live && race) { put('cPts', race.me.charge >= 1 ? 'Full boost' : 'Boost'); put('cMult', ''); $('cFuse').style.transform = `scaleX(${race.me.charge})`; }
  else if (live) { put('cPts', num(score.chain)); put('cMult', '×' + score.mult); $('cFuse').style.transform = `scaleX(${1 - clamp(score.idle / DE.RULES.grace, 0, 1)})`; }
  const B = stage.badges, n = race ? 0 : DE.badgeFor(stage, score.total); $('gFill').style.width = clamp(shown / B[3] * 100, 0, 100) + '%';
  if (n !== finishBadge || reset) { const it = $('goal').querySelectorAll('.badge'); it.forEach((e, i) => e.classList.toggle('off', i >= n)); if (n > finishBadge && !reset) { it[n - 1].classList.add('pop'); setTimeout(() => it.forEach(e => e.classList.remove('pop')), 500); DE.Sound.tone([784, 988, 1175]); } finishBadge = n; }
  if (race) put('gNext', `of 100, lap ${clamp(1 + Math.floor((car.f - track.start) / track.lap), 1, stage.laps)} of ${stage.laps}`); else put('gNext', n < 4 ? `${TIERS[n]} at ${num(B[n])}` : 'All badges earned');
  put('count', wait > 0 && mode === 'drive' ? String(Math.ceil(wait / .6)) : clock > 0 && clock < .6 ? 'Go' : '');
  const p = route(track).at(car.x, car.z); $('mapCar').setAttribute('cx', p[0]); $('mapCar').setAttribute('cy', p[1]);
}

const DT = 1 / 120; let acc = 0, last = performance.now();
function tick(inp) {
  if (mode === 'menu' || mode === 'garage' || mode === 'keys' || mode === 'map') { car.step(DT, inp); if (car.f > track.finish + 30) attract(); return; }
  if (mode === 'done') { if (!race && car.f > track.finish + 12) inp = { steer: 0, gas: 0, brake: 1, hand: false }; car.step(DT, inp); if (race) race.step(DT, inp); if (car.v < 0) car.v = 0; return; }
  if (wait > 0) { const w = Math.ceil(wait / .6); wait -= DT; if (wait <= 0) DE.Sound.tone([880], 0, 'square', .12); else if (Math.ceil(wait / .6) < w) DE.Sound.tone([440], 0, 'square', .1); return; }
  const n = Math.round(clock / DT); if (!race && n % 12 === 0) tape.push(+car.x.toFixed(2), +car.y.toFixed(2), +car.z.toFixed(2), +car.h.toFixed(3));
  clock += DT; car.step(DT, inp); score.step(DT, car, inp);
  if (race) { race.step(DT, inp); if (race.bump) { DE.Sound.tone([80 + race.bump * 6], 0, 'square', .16); world.shake = Math.min(1, race.bump / 14); race.bump = 0; } }
  // Driving back the way you came, and not in a slide: say so.
  const away = !car.slide && Math.abs(car.v) > 4 && Math.abs(DE.wrap(car.dir + (car.v < 0 ? Math.PI : 0) - car.roadH)) > 2; lost = away ? lost + DT : 0; if (lost > 1) { lost = -1; say(`Wrong way. ${binds.label('check')} puts you back`, true); }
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
  const still = mode === 'pause' || (mode === 'keys' && fromPause), run = !still && mode !== 'map', inp = bot ? null : read(); let used = inp || { steer: 0, gas: 1, brake: 0, hand: false };
  if (run) { acc += dt; while (acc >= DT) { acc -= DT; if (bot) used = bot.drive(car); tick(used); world.effects(DT, car, used); } }
  if (mode !== 'menu' && mode !== 'garage') { world.poseRivals(clock, run ? dt : 0, car); world.posePack(run ? dt : 0, car); }
  if (mode === 'drive') {
    drain(); hud(); toastT -= dt; if (toastT <= 0) $('toast').className = $('toast').className.replace('on', ''); if (tipT > 0 && wait <= 0 && (tipT -= dt) <= 0) put('tip', '');
    const g = ghost?.tape, q = clock * 10, i = (q | 0) * 4, m = world.ghost.group; m.visible = !!g && clock > 0 && i + 7 < g.length;
    if (m.visible) { const u = q % 1, l = k => g[i + k] + (g[i + k + 4] - g[i + k]) * u; world.pose(world.ghost, l(0), l(1), l(2), g[i + 3] + DE.wrap(g[i + 7] - g[i + 3]) * u); const p = route(track).at(l(0), l(2)); $('mapGhost').setAttribute('cx', p[0]); $('mapGhost').setAttribute('cy', p[1]); }
    $('mapGhost').style.display = m.visible ? '' : 'none';
  }
  DE.Sound.set(car, used, mode === 'drive'); world.frame(run ? dt : 0, car, used, !still && mode !== 'drive');
}
function fit() { if (world) world.size(innerWidth, innerHeight, mode === 'menu' ? $('dock').offsetHeight : mode === 'garage' ? $('garage').offsetHeight : mode === 'done' ? $('sheet').offsetHeight : 0); }
addEventListener('resize', fit); $('bPause').onclick = pause; $('bRestart').onclick = () => begin(true);

if (!world) { $('nogl').hidden = false; $('dock').hidden = true; }
else {
  world.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; if (matchMedia('(hover: none) and (pointer: coarse)').matches) document.body.classList.add('touch');
  if (badges() < PAINTS[save.paint]?.[2] || !PAINTS[save.paint]) save.paint = 0;
  const boot = () => { load(); dress(); attract(); menu(); last = performance.now(); if (!DE.hold) requestAnimationFrame(frame); };
  // Gates are painted with the title font, so give it a moment to arrive.
  Promise.race([Promise.all([document.fonts?.load('84px "Dela Gothic One"'), document.fonts?.load('84px "Dela Gothic One"', '寿司')]).catch(() => 0), new Promise(r => setTimeout(r, 1500))]).then(boot);
  DE.debug = { world, advance, garage, menu, go, begin, choose, auto: o => bot = new DE.Bot(o), get mode() { return mode; }, get car() { return car; }, get score() { return score; }, save };
}
}
