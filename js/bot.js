// A simple driver. It drives the car behind the menu and gives tools/simulate.js a score to set badges from.
{
const { clamp, wrap, RAD, TUNE } = DE;
// grip: true drives round corners without drifting, for racing.
// Options: pace (corner speed), hold (link drifts down the straights), and for finer driving line, swing, swap, straight, look, early, lane.
// parts holds a pace and a line for each stretch of the road, which is how the best-route driver is tuned.
class Bot {
  constructor(o = {}) { Object.assign(this, { line: 1.5, swing: 7, swap: 1, straight: 130, look: .22, early: .7, lane: 0, gain: .012, calm: 0, kp: 2.6, kd: .15, laneGain: .11, limit: 99, parts: null }, o); this.pace = o.pace || .9; this.hold = !!o.hold; this.dab = !!o.dab; this.deep = o.deep || 0; this.side = 1; this.lastSwap = 0; }
  drive(car) {
    const t = car.t, S = car.spec, grip = n => S.grip * (n === 'a' || n === 'p' ? 1 : S.loose), part = this.parts && this.parts[Math.max(0, Math.min(this.parts.length - 1, Math.floor((car.f - t.start) / (t.finish - t.start) * this.parts.length)))], pace = part ? part[0] : this.pace, line = part ? part[1] : this.line, sf = { lat: DE.SURF[car.surf].lat * grip(car.surf) * car.race, grip: DE.SURF[car.surf].grip * grip(car.surf) }, v = Math.max(car.v, 5), at = s => Math.min(t.n - 1, Math.round(car.f + v * s / t.STEP));
    let kMax = 0, soon = 0;
    for (let s = 0; s < 1.5; s += .1) { const i = at(s), k = Math.abs(t.k[i]), lat = (this.grip ? DE.SURF[t.surf[i]].grip * 1.2 : DE.SURF[t.surf[i]].lat * car.race) * grip(t.surf[i]);
      const room = Math.sqrt(lat * .72 * pace / Math.max(k, .001)) + s * 9; if (!kMax || room < kMax) kMax = room; }
    for (let s = .1; s < this.early; s += .1) { const k = t.k[at(s)]; if (Math.abs(k) > Math.abs(soon)) soon = k; }
    const k = t.k[at(this.look)], relDir = wrap(car.dir - car.roadH);
    let turn = k * v - relDir * 2.2 - (car.off - clamp(clamp(k * 90, -1, 1) * line + this.lane, -this.limit, this.limit)) * this.laneGain;
    const inp = { steer: 0, gas: 1, brake: 0, hand: false, keep: this.grip };
    if (car.v > kMax) { inp.gas = .3; if (car.v > kMax + 3) inp.brake = .7; }
    const corner = Math.abs(soon) > 1 / 110;
    if (!car.slide) {
      inp.steer = clamp(turn / Math.min(v * .19, sf.grip / v), -1, 1);
      if (corner && car.v > 11 && !this.grip) { inp.steer = Math.sign(soon); if (this.dab) { inp.brake = car.v > 14 ? 1 : 0; } else inp.hand = true; }
    } else {
      if (this.hold && Math.abs(k) < 1 / this.straight) { // swing side to side along a straight to keep the chain alive
        if (Math.abs(car.off) > this.swap && Math.sign(car.off) === this.side) this.side = -this.side;
        turn = this.side * this.swing / v + turn * .5;
      }
      const b = Math.asin(clamp(turn * v / sf.lat, -.95, .95)) / RAD, side = Math.sign(car.beta || turn);
      if (this.deep && corner && !this.dab) inp.hand = Math.abs(car.beta) < this.deep * RAD;
      inp.steer = clamp((b * 1.05 - side * TUNE.holdAngle * inp.gas) / (TUNE.driftAngle * S.angle) + (b - car.beta / RAD) * this.gain - car.yaw * this.calm, -1, 1);
      if (car.style === 'aggressive') { // balance the tail: enough steering to hold the angle, more to reach it, less to calm the swing
        const w = b * RAD, bite = 1 - TUNE.fade * Math.min(1, Math.abs(b) / 75), hold = TUNE.float * Math.sin(w) / (TUNE.push * S.angle * bite), rate = sf.lat * Math.sin(car.beta) / Math.max(car.v, 7);
        inp.steer = clamp(hold + (w - car.beta) * this.kp - (car.yaw - rate) * this.kd, -1, 1); }
      if (Math.abs(car.beta) > 80 * RAD) { inp.steer = -Math.sign(car.beta); inp.hand = false; } // gone too far: pull it back
    }
    // trick 'spin' or 'reverse': throw a big move on a straight with room for it.
    if (this.trick) {
      const q = this.move, room = !car.fly && car.v > 17 && [0, .3, .6, .9, 1.2, 1.5].every(s => Math.abs(t.k[at(s)]) < 1 / 200) && !t.jumps.some(j => j > car.f - 6 && j < car.f + 42) && !t.gaps.some(g => g.from > car.f - 4 && g.from < car.f + 46);
      if (q) { q.time += 1 / 120; q.turned += wrap(car.beta - q.last); q.last = car.beta; const a = Math.abs(q.turned) / RAD; if (this.trick === 'spin') { if (a < 300 && q.time < 1.7) return { steer: q.side, gas: 1, brake: 0, hand: true }; } else if (!q.over && a < 88 && q.time < 1.2) return { steer: q.side, gas: 1, brake: 0, hand: true }; else { q.over = true; if (Math.abs(car.beta) / RAD > 40 && q.time < 2) return { steer: -Math.sign(car.beta), gas: 1, brake: 0, hand: false }; } this.move = null; this.rest = 3; }
      else if ((this.rest = (this.rest || 0) - 1 / 120) < 0 && room && Math.abs(car.beta) < .3) this.move = { side: car.off > 0 ? -1 : 1, turned: car.beta, last: car.beta, time: 0 };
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
