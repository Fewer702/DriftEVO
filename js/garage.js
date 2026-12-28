// The garage: buy cars, upgrade them, and change paint, smoke and underglow.
{
const coinIcon = '<svg class="coin" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="#ffc21a" stroke="#2a1740" stroke-width="2"/><path d="M7 13c.4-4 2.5-6 6.5-6" fill="none" stroke="#2a1740" stroke-width="2.2" stroke-linecap="round"/></svg>';
// Paint is earned with badges. Smoke, tyre tracks and glow cost coins.
const PAINTS = [['Coral', '#ff4f5e', 0], ['Sun', '#ffc21a', 3], ['Lagoon', '#12a5b8', 8], ['Chalk', '#f4eee4', 15], ['Violet', '#7b4dff', 24], ['Evo pink', '#ff3d8b', 36]];
const SMOKES = [['Plain', null, 0], ['Sherbet', '#ffb347', 800], ['Rose', '#ff7eb0', 800], ['Mint', '#7df0c0', 1500], ['Electric', '#6fb8ff', 1500], ['Midnight', '#3a2a5c', 3000]];
const GLOWS = [['None', null, 0], ['Ember', '#ff5a2a', 1200], ['Gold', '#ffc21a', 1200], ['Lagoon', '#19d5e8', 2000], ['Violet', '#8a5cff', 2000], ['Evo pink', '#ff3d8b', 4000]];
const MARKS = [['Plain', null, 0], ['Chalk', '#fff4e6', 500], ['Ember', '#ff6a2a', 1000], ['Lagoon', '#19d5e8', 1000], ['Gold', '#ffc21a', 2000], ['Rainbow', 'rainbow', 4000], ['Money', 'money', 0, 'Top 10']]; // money can't be bought: finish in the top 10 of the race
const wraps = DE.WRAPS.map(([n, cost], i) => [n, i, cost]);
// Notes on a green ground, for the money swatch.
const CASH = "repeating-linear-gradient(90deg,#2fae5f 0 7px,#d6f7dc 7px 9px)";
const TABS = [['cars', 'Cars'], ['ups', 'Upgrades'], ['style', 'Style']], $ = id => document.getElementById(id);

DE.garage = ({ save, store, badges, purse, dress, fit, num }) => {
  let tab = 'cars', look = DE.CARS[0];
  const paint = () => PAINTS[save.paint][1], price = n => `<span class="price">${coinIcon}${num(n)}</span>`;
  const spend = n => { if (save.coins < n) return false; save.coins -= n; DE.Sound.tone([784, 1047, 1319], .07); return true; };
  const done = () => { store(); purse(); draw(); };
  function stats(car, levels) {
    const s = DE.specOf(car, levels), bar = (n, v, lo, hi) => `<div class="stat">${n}<div class="meter" role="img" aria-label="${Math.round((v - lo) / (hi - lo) * 100)}%"><i style="width:${Math.max(4, Math.min(100, (v - lo) / (hi - lo) * 100))}%"></i></div></div>`;
    return bar('Speed', s.power, .85, 1.35) + bar('Grip', s.grip, .88, 1.28) + bar('Drift angle', s.angle, .88, 1.23) + bar('Off-road', s.grip * s.loose, .85, 1.38) + bar('Turbo', s.turbo, .7, 2.05);
  }
  function draw() {
    const mine = DE.CARS.find(c => c.id === save.car); $('gTabs').innerHTML = TABS.map(([id, n]) => `<button data-t="${id}" aria-current="${id === tab}">${n}</button>`).join('');
    const list = $('gList'), det = $('gDetail'); list.className = tab;
    if (tab === 'cars') {
      list.innerHTML = DE.CARS.map(c => `<button class="card" data-c="${c.id}" aria-pressed="${c === look}">${DE.art(c, paint(), save.wrap)}<span class="foot"><strong>${c.name}</strong>${c.id === save.car ? 'In use' : save.cars[c.id] ? 'Owned' : price(c.price)}</span></button>`).join('');
      const own = save.cars[look.id], short = look.price - save.coins;
      det.innerHTML = `<h2>${look.name}</h2><p>${look.blurb}</p>${stats(look, own)}` + (look.id === save.car ? '<button class="go" disabled>You are driving this one</button>' : own ? `<button class="go" data-use>Use ${look.name}</button>`
        : short > 0 ? `<button class="go" disabled>${num(short)} more coins to buy</button>` : `<button class="go" data-buy>Buy ${price(look.price)}</button>`);
    } else if (tab === 'ups') {
      const lv = save.cars[mine.id];
      list.innerHTML = DE.UPGRADES.map(u => { const n = lv[u.id] || 0, max = n >= DE.LEVELS, cost = DE.PRICES[n]; return `<div class="card"><strong>${u.name}</strong><p>${u.does}</p><div class="foot"><span class="pips" role="img" aria-label="Level ${n} of ${DE.LEVELS}">${DE.PRICES.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span><button class="buy" data-u="${u.id}" aria-label="Upgrade ${u.name}" ${max || save.coins < cost ? 'disabled' : ''}>${max ? 'Full' : price(cost)}</button></div></div>`; }).join('');
      det.innerHTML = `${DE.art(mine, paint(), save.wrap)}<h2>${mine.name}</h2><p>Upgrades stay with this car.</p>${stats(mine, lv)}`;
    } else {
      const total = badges(), row = (kind, name, items) => `<div class="sw" role="group" aria-label="${name}"><strong>${name}</strong>${items.map(([n, c, cost, prize], i) => { const paintRow = kind === 'paint', own = paintRow ? total >= cost : prize ? save.best.race >= 91 : save.own[kind].includes(i), can = own || (!paintRow && !prize && save.coins >= cost);
        return `<button data-k="${kind}" data-i="${i}" aria-pressed="${save[kind] === i}" aria-label="${n}${own ? '' : prize ? ', finish in the top 10 of the race' : paintRow ? `, needs ${cost} badges` : `, ${cost} coins`}" ${can ? '' : 'disabled'}><i style="background:${kind === 'wrap' && c ? `url('${DE.wrapUrl(i, paint(), 28)}') 0 0/28px` : c === 'money' ? CASH : c === 'rainbow' ? 'conic-gradient(#ff4f5e,#ffc21a,#3ddc84,#19d5e8,#8a5cff,#ff4f5e)' : c || 'linear-gradient(135deg,#fff 46%,#2a1740 46%,#2a1740 54%,#fff 54%)'}"></i>${own ? n : prize || (paintRow ? `${cost} badges` : price(cost))}</button>`; }).join('')}</div>`;
      list.innerHTML = row('paint', 'Paint', PAINTS) + row('wrap', 'Wrap', wraps) + row('smoke', 'Tyre smoke', SMOKES) + row('marks', 'Tyre tracks', MARKS) + row('glow', 'Underglow', GLOWS);
      det.innerHTML = `${DE.art(mine, paint(), save.wrap)}<h2>${mine.name}</h2><p>Paint comes from badges. Money tracks are for a top 10 in the race. The rest costs coins.</p>`;
    }
    dress(tab === 'cars' ? look : mine); fit();
  }
  $('gTabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; draw(); $('gTabs').querySelector('[aria-current=true]').focus(); } };
  $('gList').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.c) { look = DE.CARS.find(c => c.id === d.c); draw(); $('gList').querySelector(`[data-c=${d.c}]`).focus({ preventScroll: true }); }
    if (d.u) { const lv = save.cars[save.car], n = lv[d.u] || 0; if (n < DE.LEVELS && spend(DE.PRICES[n])) lv[d.u] = n + 1; done(); $('gList').querySelector(`[data-u=${d.u}]`)?.focus({ preventScroll: true }); }
    if (d.k) { const i = +d.i, items = { wrap: wraps, smoke: SMOKES, marks: MARKS, glow: GLOWS }[d.k]; if (d.k !== 'paint' && !save.own[d.k].includes(i)) { if (items[i][3]) { if (!(save.best.race >= 91)) return; } else if (!spend(items[i][2])) return; save.own[d.k].push(i); } save[d.k] = i; done(); $('gList').querySelector(`[data-k=${d.k}][data-i="${i}"]`)?.focus({ preventScroll: true }); }
  };
  $('gDetail').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('buy' in b.dataset && !save.cars[look.id] && spend(look.price)) { save.cars[look.id] = {}; save.car = look.id; done(); }
    if ('use' in b.dataset) { save.car = look.id; done(); }
  };
  return { open() { look = DE.CARS.find(c => c.id === save.car); DE.Sound.start(); DE.Sound.mute(save.mute); purse(); draw(); } };
};
Object.assign(DE, { PAINTS, SMOKES, MARKS, GLOWS, coinIcon });
}
