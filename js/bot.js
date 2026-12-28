// A simple driver. It drives the car behind the menu and gives tools/simulate.js a score to set badges from.
{
const { clamp, wrap, RAD, TUNE } = DE;
class Bot {
  constructor(o = {}) { this.pace = o.pace || .9; this.hold = !!o.hold; this.dab = !!o.dab; this.deep = o.deep || 0; this.side = 1; this.lastSwap = 0; }
  drive(car) {
    const t = car.t, S = car.spec, grip = n => S.grip * (n === 'a' || n === 'p' ? 1 : S.loose), sf = { lat: DE.SURF[car.surf].lat * grip(car.surf), grip: DE.SURF[car.surf].grip * grip(car.surf) }, v = Math.max(car.v, 5), at = s => Math.min(t.n - 1, Math.round(car.f + v * s / t.STEP));
    let kMax = 0, soon = 0;
    for (let s = 0; s < 1.5; s += .1) { const i = at(s), k = Math.abs(t.k[i]), lat = DE.SURF[t.surf[i]].lat * grip(t.surf[i]);
      const room = Math.sqrt(lat * .72 * this.pace / Math.max(k, .001)) + s * 9; if (!kMax || room < kMax) kMax = room; }
    for (let s = .1; s < .7; s += .1) { const k = t.k[at(s)]; if (Math.abs(k) > Math.abs(soon)) soon = k; }
    const k = t.k[at(.22)], relDir = wrap(car.dir - car.roadH);
    let turn = k * v - relDir * 2.2 - (car.off - clamp(k * 90, -1, 1) * 1.5) * .11;
    const inp = { steer: 0, gas: 1, brake: 0, hand: false };
    if (car.v > kMax) { inp.gas = .3; if (car.v > kMax + 3) inp.brake = .7; }
    const corner = Math.abs(soon) > 1 / 110;
    if (!car.slide) {
      inp.steer = clamp(turn / Math.min(v * .19, sf.grip / v), -1, 1);
      if (corner && car.v > 11) { inp.steer = Math.sign(soon); if (this.dab) { inp.brake = car.v > 14 ? 1 : 0; } else inp.hand = true; }
    } else {
      if (this.hold && Math.abs(k) < 1 / 130) { // swing side to side along a straight to keep the chain alive
        if (Math.abs(car.off) > 1 && Math.sign(car.off) === this.side) this.side = -this.side;
        turn = this.side * 7 / v + turn * .5;
      }
      const b = Math.asin(clamp(turn * v / sf.lat, -.95, .95)) / RAD, side = Math.sign(car.beta || turn);
      if (this.deep && corner && !this.dab) inp.hand = Math.abs(car.beta) < this.deep * RAD;
      inp.steer = clamp((b * 1.05 - side * TUNE.holdAngle * inp.gas) / (TUNE.driftAngle * S.angle) + (b - car.beta / RAD) * .012, -1, 1);
    }
    return inp;
  }
}
// Drives a whole stage at once and returns the score. Used to set badges for the daily road.
DE.trial = (stage, opts, spec) => {
  const t = DE.build(stage), car = new DE.Car(t, spec), sc = new DE.Score(t), bot = new Bot(opts); let time = 0, lost = 0;
  while (car.f < t.finish && time < 120) { const inp = bot.drive(car); car.step(1 / 120, inp); sc.step(1 / 120, car, inp); time += 1 / 120; for (const e of sc.events.splice(0)) if (e.type === 'lost') lost++; }
  sc.bank(); return { score: sc.total, time, lost, sc };
};
DE.badgesFrom = top => [.3, .55, .8, .98].map(k => Math.round(top * k / 250) * 250);
DE.Bot = Bot;
}
