// Points only come from sliding forward along new road, so donuts and parking earn nothing.
{
const { RAD, clamp } = DE;
const RULES = {
  minAngle: 12, minSpeed: 9, grace: 1.1,   // degrees, m/s, seconds before a chain is banked
  perMetre: 5, zone: 2, edge: 1.3, multEvery: 55, maxMult: 5, linkAfter: 18, zoneBonus: 500, zoneClean: .8,
};
class Score {
  constructor(track) { this.t = track; Object.assign(this, { total: 0, chain: 0, run: 0, mult: 1, dist: 0, idle: 0, best: track.start, side: 0, sideDist: 0,
    air: 0, airTime: 0, edgeM: 0, walls: 0, top: 0, hold: 0, bestHold: 0, hand: false, brake: false,
    topChain: 0, zonesClean: 0, links: 0, drifting: false, edge: false, zoneHit: track.zones.map(() => 0), zoneDone: track.zones.map(() => false), events: [] }); }
  say(type, data) { this.events.push({ type, data }); }
  // Move the chain's points into the total. The multiplier is left alone, so a drift can carry on through a zone's end.
  pay() { const p = Math.round(this.chain * this.mult); this.chain = 0; this.total += p; this.run += p; this.topChain = Math.max(this.topChain, this.run); return p; }
  bank() { if (this.chain >= 1) this.say('bank', this.pay()); this.clear(); }
  clear() { this.chain = 0; this.run = 0; this.mult = 1; this.dist = 0; this.idle = 0; this.side = 0; this.sideDist = 0; }
  lose(why) { if (this.chain * this.mult > 40) this.say('lost', why); this.clear(); }
  step(dt, car, inp = {}) {
    const R = RULES, t = this.t, ang = Math.abs(car.beta) / RAD, near = Math.max(0, car.f - this.best);
    const fresh = car.f <= t.finish ? near * t.STEP : 0;
    this.drifting = car.slide && !car.fly && ang > R.minAngle && car.v > R.minSpeed;
    this.edge = false;
    if (car.hit > 5) this.lose('Crashed');
    else if (car.hit > 1.2 && this.mult > 1) { this.mult--; this.dist = 0; this.say('tap'); }
    if (ang > 105) this.lose('Spun out');
    if (this.drifting) {
      this.idle = 0;
      const side = Math.sign(car.beta);
      if (side !== this.side) {
        if (this.side && this.sideDist > R.linkAfter) { this.links++; this.mult = Math.min(R.maxMult, this.mult + 1); this.say('link'); }
        this.side = side; this.sideDist = 0;
      }
      if (fresh > 0) {
        const z = t.zone[car.idx];
        this.edge = Math.abs(car.off) > t.HALF - 3.2;
        const angle = clamp((ang - 8) / 32, .1, 1.7), speed = clamp(car.v / 22, .4, 1.6);
        this.chain += fresh * R.perMetre * angle * speed * (z >= 0 ? R.zone : 1) * (this.edge ? R.edge : 1);
        this.dist += fresh; this.sideDist += fresh;
        if (this.dist > R.multEvery && this.mult < R.maxMult) { this.dist = 0; this.mult++; this.say('mult'); }
        if (z >= 0) this.zoneHit[z] += fresh;
      }
    } else if (car.fly) { this.idle = 0; } else if (this.chain || this.run) { this.idle += dt; if (this.idle > R.grace) this.bank(); }
    if (car.landed > .35) { this.air++; this.chain += Math.round(car.landed * 260); this.idle = 0; this.say('air', car.landed); }
    if (this.edge) this.edgeM += fresh;
    this.best = Math.max(this.best, car.f);
    // Numbers the stage challenges look at.
    if (car.f <= t.finish) {
      if (car.hit > 1.2) this.walls++; this.top = Math.max(this.top, car.v * 3.6); if (car.fly) this.airTime += dt;
      this.hold = this.drifting && ang >= 45 ? this.hold + dt : 0; this.bestHold = Math.max(this.bestHold, this.hold);
      if (inp.hand) this.hand = true; if (inp.brake > .3) this.brake = true;
    }
    t.zones.forEach((z, i) => {
      if (this.zoneDone[i] || this.best < z.to) return;
      this.zoneDone[i] = true; // the end of a zone always banks
      const banked = this.pay(), clean = this.zoneHit[i] >= R.zoneClean * (z.to - z.from) * t.STEP;
      if (clean) { this.zonesClean++; this.total += R.zoneBonus; }
      if (banked || clean) this.say('zone', { banked, bonus: clean ? R.zoneBonus : 0 });
    });
  }
}
DE.Score = Score; DE.RULES = RULES;
DE.badgeFor = (stage, score) => stage.badges.filter(b => score >= b).length;
}
