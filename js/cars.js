// The cars. One side profile per car draws its 2D picture in the garage and shapes its 3D body on the road.
{
// Units are metres: x runs from tail to nose, y up from the ground. Boxes are [width, height, length, side, y, x, colour].
// Colours: P paint, D dark, L light, W white, R tail light, H headlight.
const CARS = [
  { id: 'kestrel', name: 'Kestrel', price: 0, blurb: 'The all-rounder. Does what you ask.', stats: {}, w: 1.78, gw: 1.42, axles: [1.32, -1.3], r: .33,
    body: [[-2.05, .34], [-2.12, .78], [-1.95, .92], [-1.2, .95], [.75, .86], [1.95, .7], [2.15, .55], [2.12, .3]], glass: [[-1.55, .9], [-.95, 1.3], [.05, 1.34], [.85, .86]], roof: [[-1.02, 1.3], [-.95, 1.37], [.03, 1.4], [.16, 1.31]], pillar: -.42,
    boxes: [[1.7, .06, .4, 0, 1.24, -2, 'P'], [.07, .3, .2, -.6, 1.08, -1.95, 'D'], [.07, .3, .2, .6, 1.08, -1.95, 'D'], [1.8, .1, .35, 0, .27, 2.12, 'D'], [1.5, .14, .1, 0, .34, -2.15, 'D']], head: [.62, .6, 2.17], tail: [.6, .73, -2.16], rim: 5 },
  { id: 'pip', name: 'Pip', price: 3000, blurb: 'Tiny hatchback. Turns on a coin, runs out of puff.', stats: { power: .95, grip: 1.1, angle: 1.06 }, w: 1.62, gw: 1.44, axles: [1.06, -1.08], r: .3,
    body: [[-1.6, .34], [-1.68, .8], [-1.6, 1], [.75, 1], [1.46, .88], [1.65, .66], [1.62, .3]], glass: [[-1.56, .95], [-1.4, 1.52], [.12, 1.56], [.82, .95]], roof: [[-1.5, 1.5], [-1.42, 1.6], [.1, 1.64], [.22, 1.52]], pillar: -.6,
    boxes: [[1.2, .05, 1.1, 0, 1.76, -.65, 'D'], [1.1, .22, .7, 0, 1.88, -.65, 'W'], [1.66, .14, .16, 0, .38, 1.66, 'W'], [1.6, .14, .12, 0, .4, -1.7, 'W'], [1.3, .05, .3, 0, 1.6, -1.6, 'P']], head: [.55, .72, 1.62], tail: [.66, .82, -1.67], rim: 8 },
  { id: 'mule', name: 'Mule', price: 6000, blurb: 'Rally pickup. Dirt, grass and ice barely slow it down.', stats: { loose: 1.22, turbo: 1.1 }, w: 1.86, gw: 1.6, axles: [1.36, -1.36], r: .42,
    body: [[-2.2, .46], [-2.24, 1.02], [-.6, 1.02], [-.55, 1.08], [.98, 1.08], [2.02, 1], [2.2, .78], [2.18, .42]], glass: [[-.56, 1.02], [-.44, 1.6], [.46, 1.64], [1.02, 1.04]], roof: [[-.52, 1.58], [-.46, 1.68], [.44, 1.72], [.58, 1.6]], pillar: .1,
    boxes: [[1.5, .08, .08, 0, 1.74, -.8, 'D'], [.08, .72, .08, -.72, 1.38, -.8, 'D'], [.08, .72, .08, .72, 1.38, -.8, 'D'], [1.3, .14, .1, 0, 1.84, -.74, 'H'], [1.7, .22, .2, 0, .5, 2.24, 'D'], [1.7, .16, .16, 0, .5, -2.28, 'D'], [.7, .3, .7, 0, 1.14, -1.5, 'D'], [1.92, .1, 1.6, 0, .42, 0, 'D']], head: [.68, .82, 2.18], tail: [.78, .84, -2.24], rim: 6 },
  { id: 'marlin', name: 'Marlin', price: 12000, blurb: 'Low wedge with a big engine. Fast in, fast out.', stats: { power: 1.13, grip: 1.03, angle: .97 }, w: 1.84, gw: 1.4, axles: [1.38, -1.28], r: .32,
    body: [[-2.1, .32], [-2.16, .86], [-1.95, .94], [-.9, .92], [.7, .82], [1.5, .78], [2.24, .48], [2.26, .28]], glass: [[-1.4, .9], [-.72, 1.15], [-.12, 1.17], [.98, .78]], roof: [[-.84, 1.13], [-.72, 1.2], [-.14, 1.22], [.06, 1.13]], pillar: -.5,
    boxes: [[1.88, .06, .34, 0, 1.16, -2.02, 'P'], [.06, .26, .34, -.88, 1.04, -2.02, 'P'], [.06, .26, .34, .88, 1.04, -2.02, 'P'], [1.2, .04, .08, 0, .99, -1.6, 'D'], [1.2, .04, .08, 0, 1.03, -1.4, 'D'], [1.2, .04, .08, 0, 1.07, -1.2, 'D'], [1.9, .1, 1.7, 0, .26, .05, 'D'], [.36, .12, .1, -.6, .84, 1.4, 'H'], [.36, .12, .1, .6, .84, 1.4, 'H']], head: [.62, .44, 2.24], tail: [.55, .72, -2.19], rim: 4 },
  { id: 'vesper', name: 'Vesper', price: 16000, blurb: 'Short, wide fastback. Planted, then gone.', stats: { power: 1.15, grip: 1.08, angle: 1.06 }, w: 1.9, gw: 1.46, axles: [1.26, -1.22], r: .36,
    body: [[-1.92, .3], [-2.04, .72], [-1.92, 1], [-1.4, 1.08], [.55, .94], [1.45, .82], [1.96, .6], [2.02, .28]], glass: [[-1.68, 1.02], [-.6, 1.35], [.02, 1.36], [.82, .9]], roof: [[-.98, 1.26], [-.6, 1.4], [.02, 1.42], [.2, 1.3]], pillar: -.5,
    boxes: [[1.7, .06, .26, 0, 1.1, -1.94, 'P'], [1.5, .07, .06, 0, .84, -2.06, 'R'], [1.7, .16, .16, 0, .32, -2.02, 'D'], [1.94, .1, 1.5, 0, .26, 0, 'D'], [1.7, .1, .24, 0, .24, 1.98, 'D'], [.2, .1, .12, -.4, .36, -2.12, 'W'], [.2, .1, .12, .4, .36, -2.12, 'W'], [.5, .05, .5, 0, .93, .98, 'D']], head: [.68, .66, 1.94], tail: [.72, .84, -2.05], rim: 7 },
  { id: 'bison', name: 'Bison', price: 20000, blurb: 'Muscle car. Loud, heavy, and always sideways.', stats: { power: 1.2, grip: .98, angle: 1.12 }, w: 1.94, gw: 1.5, axles: [1.42, -1.36], r: .38,
    body: [[-2.28, .34], [-2.36, .88], [-2.24, 1.06], [-1.95, 1], [-1.1, 1], [.5, .98], [2.1, .94], [2.28, .78], [2.24, .32]], glass: [[-1.62, .97], [-.72, 1.36], [.02, 1.39], [.66, .95]], roof: [[-.84, 1.34], [-.72, 1.42], [0, 1.45], [.14, 1.36]], pillar: -.35,
    boxes: [[.26, .04, 1.5, -.24, .99, 1.25, 'W'], [.26, .04, 1.5, .24, .99, 1.25, 'W'], [.6, .16, .6, 0, 1.05, 1.15, 'D'], [1.9, .14, .14, 0, .34, 2.28, 'D'], [1.8, .14, .12, 0, .36, -2.36, 'D'], [.12, .12, 1.7, -.98, .3, 0, 'W'], [.12, .12, 1.7, .98, .3, 0, 'W']], head: [.7, .76, 2.26], tail: [.62, .8, -2.35], rim: 5 },
  { id: 'comet', name: 'Comet', price: 35000, blurb: 'Open-wheel stadium racer. Nothing here is quicker.', stats: { power: 1.2, grip: 1.15, angle: 1.08, turbo: 1.3 }, w: .8, gw: .5, axles: [1.42, -1.32], r: .42, track: .92,
    body: [[-1.95, .3], [-1.95, .62], [-1.2, .94], [-.75, .98], [-.4, .74], [.35, .7], [1.5, .5], [2.4, .32], [2.4, .2], [-1.7, .2]], glass: [[-.5, .72], [-.32, 1], [.1, 1], [.5, .66]], roof: [[-.62, .96], [-.6, 1.08], [-.3, 1.08], [-.26, .98]], pillar: -.1,
    boxes: [[1.9, .06, .42, 0, 1.12, -2.02, 'P'], [.05, .5, .5, -.94, .98, -2.02, 'D'], [.05, .5, .5, .94, .98, -2.02, 'D'], [.12, .5, .2, 0, .86, -1.95, 'D'], [1.96, .05, .42, 0, .24, 2.3, 'P'], [.05, .24, .5, -.97, .32, 2.28, 'D'], [.05, .24, .5, .97, .32, 2.28, 'D'], [1.5, .34, 1.4, 0, .42, -.35, 'P'], [1.56, .1, 1.7, 0, .22, -.35, 'D'], [1.5, .05, .07, 0, .42, 1.42, 'D'], [1.5, .05, .07, 0, .42, -1.32, 'D']], head: [.12, .36, 2.38], tail: [.14, .46, -1.96], rim: 9 },
];
const UPGRADES = [
  { id: 'power', name: 'Engine', does: 'More speed, in and out of a slide', step: .035 },
  { id: 'grip', name: 'Tyres', does: 'Tighter turns at the same angle', step: .03 },
  { id: 'angle', name: 'Steering kit', does: 'Wider drift angles', step: .025 },
  { id: 'turbo', name: 'Turbo', does: 'Boost pads push for longer', step: .18 },
];
const PRICES = [400, 900, 1800, 3200], LEVELS = PRICES.length;
const specOf = (car, levels = {}) => { const s = { power: 1, grip: 1, angle: 1, turbo: 1, loose: 1, ...car.stats }; for (const u of UPGRADES) s[u.id] += (levels[u.id] || 0) * u.step; return s; };

const shade = (hex, k) => '#' + [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k).toString(16).padStart(2, '0'); }).join('');
// Wraps: textures for the bodywork. Each is one square metre of SVG that repeats, drawn over the car's paint in both 2D and 3D.
const WRAPS = [
  ['None', 0, null],
  ['Slashes', 1200, () => `<path d="M0 100L60 0h22L22 100zM-40 100L20 0h8L-32 100zM60 100L120 0h8L68 100z" fill="#fff4e6"/>`],
  ['Checks', 1500, () => Array.from({ length: 16 }, (_, i) => (i + (i >> 2)) % 2 ? `<rect x="${i % 4 * 25}" y="${(i >> 2) * 25}" width="25" height="25" fill="#2a1740"/>` : '').join('')],
  ['Camo', 2500, p => `<g fill="${shade(p, -.38)}"><path d="M8 12q18-14 30 0t8 22q-20 10-32 0T8 12zM60 58q20-10 30 4t-6 24q-20 6-28-6t4-22z"/></g><g fill="${shade(p, .45)}"><path d="M58 8q16-8 26 4t2 20q-18 6-28-4t0-20zM10 62q14-12 26-2t4 26q-16 8-28-2t-2-22z"/></g><g fill="#2a1740"><path d="M40 38q14-8 20 4t-8 14q-14 2-16-6t4-12zM84 40q10-4 12 4t-8 10q-8-2-8-6t4-8zM44 88q8-6 14 0t-4 8q-10 2-12-2t2-6z"/></g>`],
  ['Carbon', 3500, () => `<rect width="100" height="100" fill="#2c2840"/>` + Array.from({ length: 64 }, (_, i) => (i + (i >> 3)) % 2 ? `<rect x="${i % 8 * 12.5}" y="${(i >> 3) * 12.5}" width="12.5" height="12.5" fill="#4a4466"/><rect x="${i % 8 * 12.5}" y="${(i >> 3) * 12.5}" width="12.5" height="4" fill="#625b85"/>` : '').join('')],
  ['Waves', 5000, p => [[25, 100], [75, 100], [0, 75], [50, 75], [100, 75], [25, 50], [75, 50], [0, 25], [50, 25], [100, 25], [25, 0], [75, 0]].reverse().map(([x, y]) => [25, 18, 11, 4].map((r, k) => `<circle cx="${x}" cy="${y + 25}" r="${r}" fill="${k % 2 ? '#fff4e6' : shade(p, -.3)}"/>`).join('')).join('')],
  ['Gold', 25000, () => `<defs><linearGradient id="au" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe98a"/><stop offset=".28" stop-color="#ffc21a"/><stop offset=".5" stop-color="#fff6c4"/><stop offset=".72" stop-color="#e09a10"/><stop offset="1" stop-color="#ffe98a"/></linearGradient></defs><rect width="100" height="100" fill="url(#au)"/>`],
];
const GOLD = 6, tile = (i, paint, size = 256) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><rect width="100" height="100" fill="${paint}"/>${WRAPS[i][2](paint)}</svg>`;
const wrapUrl = (i, paint, size) => 'data:image/svg+xml,' + encodeURIComponent(tile(i, paint, size));
let uid = 0;
// The 2D picture: a side view, drawn as SVG from the same numbers as the 3D car.
function art(car, paint = '#ff4f5e', wrap = 0) {
  if (wrap === GOLD) paint = '#ffc21a';
  const id = 'c' + ++uid, ink = '#2a1740', S = 100, X = x => (x * S + 260).toFixed(1), Y = y => (205 - y * S).toFixed(1);
  const col = { P: paint, D: ink, L: '#fff4e6', W: '#fff4e6', R: '#d9203c', H: '#fff0a8' }, path = p => 'M' + p.map(([x, y]) => X(x) + ' ' + Y(y)).join('L') + 'Z';
  const box = ([, h, d, , y, x, c]) => `<rect x="${X(x - d / 2)}" y="${Y(y + h / 2)}" width="${d * S}" height="${Math.max(3, h * S)}" fill="${col[c]}"/>`;
  // Draw what sits behind the body first, then the body, then the wheels.
  const wheel = x => { const r = car.r * S, a = Array.from({ length: car.rim }, (_, i) => { const q = i / car.rim * 6.2832 - 1.57; return `M${X(x)} ${Y(car.r)}l${(Math.cos(q) * r * .58).toFixed(1)} ${(Math.sin(q) * r * .58).toFixed(1)}`; }).join('');
    return `<circle cx="${X(x)}" cy="${Y(car.r)}" r="${r}" fill="${ink}"/><circle cx="${X(x)}" cy="${Y(car.r)}" r="${r * .68}" fill="#6d5a78"/><path d="${a}" stroke="#fff4e6" stroke-width="${car.rim > 6 ? 4 : 7}" stroke-linecap="round"/><circle cx="${X(x)}" cy="${Y(car.r)}" r="${r * .64}" fill="none" stroke="#fff4e6" stroke-width="4"/><circle cx="${X(x)}" cy="${Y(car.r)}" r="${r * .15}" fill="${paint}"/>`; };
  const arch = car.track ? '' : car.axles.map(x => `<circle cx="${X(x)}" cy="${Y(car.r)}" r="${car.r * S + 7}" fill="${ink}"/>`).join('');
  const nose = Math.max(...car.body.map(p => p[0])), tail = Math.min(...car.body.map(p => p[0])), g = car.glass;
  return `<svg class="car" viewBox="0 0 520 220" aria-hidden="true"><defs>${wrap ? `<pattern id="${id}w" width="${S * .7}" height="${S * .7}" patternUnits="userSpaceOnUse"><g transform="scale(.7)">${WRAPS[wrap][2](paint)}</g></pattern>` : ''}<clipPath id="${id}"><path d="${path(car.body)}"/></clipPath><clipPath id="${id}g"><path d="${path(g)}"/></clipPath></defs>
    <ellipse cx="${X((nose + tail) / 2)}" cy="206" rx="${(nose - tail) * S * .53}" ry="7" fill="${ink}" opacity=".22"/>
    <g stroke="${ink}" stroke-width="5" stroke-linejoin="round" paint-order="stroke">${car.boxes.map(box).join('')}<path d="${path(car.roof)}" fill="${shade(paint, -.12)}"/><path d="${path(g)}" fill="#3a4580"/><path d="${path(car.body)}" fill="${paint}"/></g>
    <g clip-path="url(#${id}g)"><path d="M${X(g[1][0] + .1)} ${Y(1.8)}l60 0-90 130-60 0z" fill="#8fb4e8" opacity=".55"/><path d="M${X(g[2][0] + .3)} ${Y(1.8)}l16 0-90 130-16 0z" fill="#8fb4e8" opacity=".4"/><path d="M${X(car.pillar)} ${Y(.6)}V${Y(1.8)}" stroke="${ink}" stroke-width="8"/></g>
    <g clip-path="url(#${id})">${wrap ? `<rect width="520" height="220" fill="url(#${id}w)"/>` : ''}<rect x="0" y="${Y(.56)}" width="520" height="90" fill="${wrap ? '#2a1740' : shade(paint, -.28)}" ${wrap ? 'opacity=".3"' : ''}/><rect x="0" y="${Y(.6)}" width="520" height="4" fill="${shade(paint, .35)}"/>
      ${car.track ? '' : `<path d="M${X(car.pillar)} ${Y(1.1)}V${Y(.4)}M${X(g[3][0] - .02)} ${Y(1.1)}L${X(g[3][0] + .06)} ${Y(.4)}" stroke="${ink}" stroke-width="2.5" opacity=".55"/><rect x="${X(car.pillar + .08)}" y="${Y(.78)}" width="20" height="5" fill="${ink}" opacity=".7"/>`}
      <rect x="${X(nose - .2)}" y="${Y(car.head[1] + .09)}" width="40" height="16" rx="4" fill="#fff0a8" stroke="${ink}" stroke-width="3"/><rect x="${X(tail - .1)}" y="${Y(car.tail[1] + .09)}" width="26" height="17" rx="3" fill="#d9203c" stroke="${ink}" stroke-width="3"/>${arch}</g>
    ${car.axles.map(wheel).join('')}</svg>`;
}
Object.assign(DE, { CARS, UPGRADES, PRICES, LEVELS, WRAPS, GOLD, wrapUrl, specOf, art, shade });
}
