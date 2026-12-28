// The world map: one illustrated picture with a pin for every stage. Roads join each world's stages in order.
{
const { WORLDS, stages } = DE, $ = id => document.getElementById(id);
// Pin positions on a 1200 by 700 picture.
const PINS = {
  c1: [196, 372], c2: [150, 452], c3: [214, 520], c4: [318, 566], t1: [430, 452], t2: [508, 372], t3: [592, 430], t4: [548, 520], race: [470, 556],
  i1: [742, 594], i2: [826, 636], i3: [934, 622], i4: [890, 548], d1: [730, 330], d2: [812, 398], d3: [906, 352], d4: [986, 424],
  s1: [420, 246], s2: [500, 160], s3: [604, 214], s4: [672, 122], a1: [860, 196], a2: [936, 138], a3: [1030, 178], a4: [986, 256], daily: [98, 210],
};
const LINKS = [['c4', 't1'], ['t2', 's1'], ['t3', 'd1'], ['s4', 'a1'], ['t4', 'i1', 'ferry']], NAMES = { coast: [120, 330], downtown: [462, 318], island: [812, 508], canyon: [838, 296], summit: [510, 96], arena: [956, 90] };
const line = pts => pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1]; return `Q${(a + x) / 2 + (y - b) * .22} ${(b + y) / 2 - (x - a) * .22} ${x} ${y}`; }).join('');
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''), rnd = i => { const s = Math.sin(i * 91.7) * 4375.5; return s - Math.floor(s); };
const pine = (x, y, s = 1, snow) => `<path d="M${x} ${y}l${-9 * s} 0 ${9 * s} ${-24 * s} ${9 * s} ${24 * s}z" fill="#2d6b80"/>${snow ? `<path d="M${x - 4 * s} ${y - 13.3 * s}l${4 * s} ${-10.7 * s} ${4 * s} ${10.7 * s}z" fill="#fff"/>` : ''}`;
const palm = (x, y) => `<path d="M${x} ${y}q4-12 1-24" stroke="#8a5a3a" stroke-width="3.5" fill="none"/><path d="M${x + 1} ${y - 24}q-14-5-17 5M${x + 1} ${y - 24}q-9-13-18-7M${x + 1} ${y - 24}q9-13 18-7M${x + 1} ${y - 24}q14-5 17 5" stroke="#2f9e55" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
const tower = (x, y, w, h, c, k) => `<path d="M${x} ${y}h${w}v${-h}h${-w}z" fill="${c}"/><path d="M${x + w} ${y}l${w * .4} ${-w * .25}v${-h}l${-w * .4} ${w * .25}z" fill="#2a1740"/>${rep(Math.floor(h / 11) - 1, r => rep(Math.max(1, Math.floor(w / 9)), q => rnd(k * 31 + r * 7 + q) > .35 ? `<rect x="${x + 4 + q * 9}" y="${y - h + 7 + r * 11}" width="5" height="6" fill="${rnd(k + r + q * 3) > .5 ? '#ffd982' : '#ff8fc0'}"/>` : ''))}`;
const peak = (x, y, w, h) => `<path d="M${x - w} ${y}L${x} ${y - h}L${x + w} ${y}z" fill="#8fb0d6"/><path d="M${x} ${y - h}L${x + w} ${y}H${x + w * .12}l${-w * .2} ${-h * .35}z" fill="#6a89b8"/><path d="M${x} ${y - h}l${-w * .4} ${h * .4} ${w * .2} ${-h * .06} ${w * .16} ${h * .12} ${w * .16} ${-h * .14} ${w * .28} ${h * .08}z" fill="#fff"/>`;
const mesa = (x, y, w, h) => `<path d="M${x - w} ${y}l${w * .3} ${-h}h${w * 1.4}l${w * .3} ${h}z" fill="#c65f35"/><path d="M${x + w * .2} ${y}v${-h}h${w * .5}l${w * .3} ${h}z" fill="#9c4526"/><path d="M${x - w * .8} ${y - h * .65}h${w * 1.6}l${-w * .06} ${-h * .16}h${-w * 1.48}z" fill="#f0a05e"/>`;
const stand = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .5}" fill="#4a4f8c"/><ellipse cx="${x}" cy="${y - 4}" rx="${r}" ry="${r * .5}" fill="#6d72b8"/>${rep(44, i => { const a = i / 44 * 6.283; return `<circle cx="${(x + Math.cos(a) * r * .86).toFixed(1)}" cy="${(y - 4 + Math.sin(a) * r * .42).toFixed(1)}" r="3" fill="${['#ff4f5e', '#ffd21f', '#19b5c9', '#fff4e6'][i % 4]}"/>`; })}<ellipse cx="${x}" cy="${y - 2}" rx="${r * .7}" ry="${r * .32}" fill="#3fae6a"/><ellipse cx="${x}" cy="${y - 2}" rx="${r * .5}" ry="${r * .2}" fill="none" stroke="#fff4e6" stroke-width="3"/>`;
const boat = (x, y, c) => `<g class="bob"><path d="M${x - 14} ${y}h28l-6 9h-17z" fill="#fff4e6"/><path d="M${x} ${y - 3}v-27l15 27zM${x - 3} ${y - 3}v-20l-10 20z" fill="${c}"/></g>`;
const picture = () => `<svg id="land" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><clipPath id="main"><path id="mainland" d="M70 300C60 230 130 190 210 200C270 205 300 150 370 120C440 60 560 40 680 52C780 40 860 60 960 62C1070 58 1140 110 1130 200C1128 270 1110 300 1112 370C1112 460 1050 500 960 486C880 478 800 470 720 470C680 480 660 540 610 590C560 640 480 620 420 622C330 640 220 620 150 560C80 510 60 400 70 300z"/></clipPath></defs>
  <rect width="1200" height="700" fill="#1d93b8"/>${rep(26, i => { const x = rnd(i + 3) * 1200, y = rnd(i + 40) * 700; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q9-7 18 0t18 0" stroke="#5fc0d6" stroke-width="3" fill="none" stroke-linecap="round"/>`; })}
  <use href="#mainland" fill="none" stroke="#4fb4cf" stroke-width="46" stroke-linejoin="round"/><use href="#mainland" fill="#1a6f8e" y="13"/><use href="#mainland" fill="#f3dfa4"/>
  <g clip-path="url(#main)"><path d="M0 180H380L372 640H0z" fill="#5c9a86"/><path d="M340 292L690 300L650 640H360z" fill="#54498c"/><path d="M650 262C780 250 920 280 1140 290V520H640z" fill="#ec9150"/><path d="M280 40H760L742 250C640 300 520 290 372 300L250 230z" fill="#e4f1f8"/><path d="M742 40H1160V310C1040 300 930 270 800 280L735 250z" fill="#53b578"/>
    <path d="M372 200L360 640" stroke="#f3dfa4" stroke-width="0"/><use href="#mainland" fill="none" stroke="#f3dfa4" stroke-width="16"/></g>
  <ellipse cx="850" cy="604" rx="188" ry="80" fill="#4fb4cf"/><path id="isle" d="M690 600C690 548 780 532 850 520C930 508 1010 556 1012 606C1010 656 920 670 850 672C770 676 694 654 690 600z" fill="#1a6f8e" transform="translate(0 11)"/><path d="M690 600C690 548 780 532 850 520C930 508 1010 556 1012 606C1010 656 920 670 850 672C770 676 694 654 690 600z" fill="#f4dfa6"/><path d="M712 600C716 562 790 548 852 538C920 530 990 566 992 606C986 644 910 654 850 656C780 658 716 640 712 600z" fill="#62b95c"/>
  <path d="M790 700C800 650 786 640 800 600" stroke="#1d93b8" stroke-width="0" fill="none"/><ellipse cx="872" cy="604" rx="30" ry="13" fill="#29b9cc"/>
  <path d="M100 262v-52h16v52zM96 210h24l-12-15z" fill="#fff4e6"/><path d="M100 230h16v12h-16z" fill="#ff4f5e"/>
  ${rep(9, i => { const x = 118 + rnd(i) * 210, y = 262 + rnd(i + 9) * 70; return `<circle cx="${x}" cy="${y - 13}" r="11" fill="#2f8578"/><path d="M${x} ${y}v-9" stroke="#6b4560" stroke-width="4"/>`; })}${rep(3, i => `<path d="M${252 + i * 34} ${456 + i % 2 * 14}h22v-14h-22z" fill="#fff0dc"/><path d="M${248 + i * 34} ${443 + i % 2 * 14}h30l-15-13z" fill="#ff6f61"/>`)}
  ${tower(392, 412, 18, 44, '#7a6cc0', 1)}${tower(420, 396, 24, 66, '#8f7fd6', 2)}${tower(556, 384, 20, 78, '#7a6cc0', 3)}${tower(584, 372, 26, 52, '#9c8be0', 4)}${tower(624, 396, 18, 66, '#7a6cc0', 5)}${tower(452, 506, 22, 38, '#8f7fd6', 6)}${tower(610, 516, 22, 50, '#7a6cc0', 7)}${tower(382, 520, 20, 56, '#9c8be0', 8)}
  <path d="M516 500l10-64 4-18 4 18 10 64h-7l-7-22-7 22zM522 466h16M519 484h22" stroke="#ff5638" stroke-width="4" fill="none" stroke-linejoin="round"/>
  <ellipse cx="470" cy="572" rx="54" ry="22" fill="none" stroke="#2a1740" stroke-width="13"/><ellipse cx="470" cy="572" rx="54" ry="22" fill="none" stroke="#ffd21f" stroke-width="3" stroke-dasharray="9 8"/>
  ${peak(400, 220, 62, 92)}${peak(470, 128, 50, 66)}${peak(566, 156, 74, 98)}${peak(690, 236, 58, 76)}${peak(610, 104, 40, 44)}${[[442, 268], [352, 262], [530, 252], [556, 262], [640, 258], [474, 214], [724, 176], [716, 206]].map(([x, y]) => pine(x, y, 1, true)).join('')}
  ${mesa(774, 348, 34, 44)}${mesa(858, 446, 44, 40)}${mesa(956, 340, 36, 50)}${mesa(1050, 408, 42, 58)}${mesa(700, 420, 30, 34)}${[[766, 420], [900, 418], [1010, 356], [1070, 452], [690, 350]].map(([x, y]) => `<path d="M${x} ${y}v-20M${x} ${y - 7}h-7v-7M${x} ${y - 10}h7v-6" stroke="#3f8f6a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}
  ${stand(952, 204, 58)}${rep(8, i => { const x = [812, 834, 1062, 1084, 1072, 836, 900, 1098][i], y = [160, 240, 238, 210, 130, 118, 262, 262][i]; return `<circle cx="${x}" cy="${y - 12}" r="11" fill="#2f8f5a"/><path d="M${x} ${y}v-8" stroke="#5a3f66" stroke-width="4"/>`; })}
  ${[[724, 588], [774, 566], [796, 610], [962, 592], [980, 628], [856, 646], [928, 566]].map(([x, y]) => palm(x, y)).join('')}<path d="M826 580l22-46h12l24 46z" fill="#8a7a6a"/><path d="M848 534h12l5 10-8 5-6-5-7 2z" fill="#ff6a3d"/><path d="M850 528q-10-14 4-22t0-20" stroke="#fff4e6" stroke-width="7" fill="none" stroke-linecap="round" opacity=".7"/>
  ${boat(660, 636, '#ff6f61')}${boat(1080, 560, '#ffd21f')}${boat(300, 662, '#fff4e6')}${boat(40, 500, '#ff3d8b')}${boat(1160, 640, '#ff6f61')}
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">${WORLDS.map(w => { const d = line(w.stages.map(s => PINS[s.id])); return `<path d="${d}" stroke="#2a1740" stroke-width="13"/><path d="${d}" stroke="#fff4e6" stroke-width="3" stroke-dasharray="10 11"/>`; }).join('')}${LINKS.map(([a, b, f]) => { const d = line([PINS[a], PINS[b]]); return f ? `<path d="${d}" stroke="#fff4e6" stroke-width="5" stroke-dasharray="2 13"/>` : `<path d="${d}" stroke="#2a1740" stroke-width="9"/><path d="${d}" stroke="#fff4e6" stroke-width="2" stroke-dasharray="6 9"/>`; }).join('')}</g></svg>`;

DE.map = ({ pick, drive, state, close }) => {
  const box = $('map3'), inner = $('mapIn'); let drawn = false;
  const all = () => [...stages, DE.CIRCUIT, DE.daily()];
  function open() {
    const s = state(); if (!drawn) { inner.insertAdjacentHTML('afterbegin', picture()); drawn = true; }
    $('pins').innerHTML = WORLDS.map(w => { const [x, y] = NAMES[w.id], shut = s.total < w.need; return `<span class="region${shut ? ' shut' : ''}" style="left:${x / 12}%;top:${y / 7}%">${w.name}${shut ? `<small>${w.need} badges</small>` : ''}</span>`; }).join('')
      + all().map(q => { const [x, y] = PINS[q.id], n = s.earned(q), shut = !s.open(q), kind = q.race ? ' race' : q.daily ? ' day' : ''; return `<button class="pin${shut ? ' shut' : ''}${n === 4 ? ' full' : ''}${kind}" data-s="${q.id}" aria-pressed="${q.id === s.stage.id}" aria-label="${q.name}, ${shut ? 'locked' : `${n} of 4 badges`}" style="left:${x / 12}%;top:${y / 7}%"><i style="--n:${n * 90}deg"><b>${shut ? '<svg viewBox="0 0 20 20"><path d="M5 9V7a5 5 0 0 1 10 0v2h1v9H4V9zm3 0h4V7a2 2 0 0 0-4 0z"/></svg>' : q.race ? '100' : q.daily ? '<svg viewBox="0 0 20 20"><path d="M3 4h14v13H3zM3 8h14M7 2v4M13 2v4" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>' : n}</b></i><span>${q.name}</span></button>`; }).join('');
    card(s);
  }
  function card(s) {
    const q = s.stage, shut = !s.open(q); $('mapCard').innerHTML = `<h2>${q.name}</h2><p>${s.best(q)}</p><ol>${s.goals(q)}</ol><ul>${s.tasks(q)}</ul><button class="go" ${shut ? 'disabled' : ''}>${shut ? s.need(q) : 'Drive'}</button>`; $('mapCard').querySelector('.go').onclick = drive;
  }
  $('pins').onclick = e => { const b = e.target.closest('.pin'); if (!b) return; const id = b.dataset.s, was = state().stage.id; pick(all().find(q => q.id === id)); $('pins').querySelectorAll('.pin').forEach(p => p.setAttribute('aria-pressed', p.dataset.s === id)); card(state()); if (was === id && e.detail > 1) drive(); };
  $('mapClose').onclick = close;
  return { open, center() { const p = PINS[state().stage.id]; if (p) box.scrollTo({ left: inner.offsetWidth * p[0] / 1200 - box.clientWidth / 2 }); } };
};
}
