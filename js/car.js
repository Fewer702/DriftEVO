// Car handling. Speed and travel direction are kept apart from where the nose points; the gap between them is the drift angle.
{
const RAD = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI; };
const TUNE = {
  power: 15, driftPower: 18, drag: .0074, brake: 26, scrub: 12,
  steerIn: 7, steerOut: 10,          // how fast the wheel follows the keys, per second
  driftAngle: 45, holdAngle: 11,     // degrees asked for by full lock, and kept with no steering
  handbrakeAngle: 20, swing: 3.3,    // extra angle on the handbrake, and how eagerly the tail follows
};
class Car {
  constructor(track, spec) { this.t = track; this.spec = spec || { power: 1, grip: 1, angle: 1, turbo: 1, loose: 1 }; this.reset(track.start - 4); }
  reset(i, speed = 0) {
    const t = this.t;
    Object.assign(this, { x: t.x[i], z: t.z[i], y: t.y[i], h: t.h[i], dir: t.h[i], v: speed, yaw: 0, steer: 0, slide: false, settle: 0,
      idx: i, off: 0, f: i, beta: 0, boost: 0, flickT: 9, flickDir: 0, hit: 0, surf: t.surf[i], grade: 0, roadH: t.h[i], air: 0, vy: 0, fly: false, airT: 0, landed: 0, dead: 0 });
  }
  // input: steer -1..1 (left positive), gas 0..1, brake 0..1, hand true/false
  step(dt, inp) {
    const t = this.t, base = DE.SURF[this.surf], T = TUNE, S = this.spec, hold = S.grip * (this.surf === 'a' || this.surf === 'p' ? 1 : S.loose);
    const sf = { lat: base.lat * hold, grip: base.grip * hold, drive: base.drive * S.power, scrub: base.scrub };
    if (this.dead > 0) { this.dead -= dt; inp = { ...inp, gas: 0 }; }
    const rate = Math.abs(inp.steer) > .05 && inp.steer * this.steer >= 0 ? T.steerIn : T.steerOut;
    this.steer += clamp(inp.steer - this.steer, -rate * dt, rate * dt);
    let v = this.v, beta = wrap(this.h - this.dir);

    // Ways into a drift: handbrake, a dab of brake, or a quick flick from one side to the other.
    this.flickT += dt;
    if (Math.abs(inp.steer) > .6 && Math.sign(inp.steer) !== this.flickDir) {
      if (this.flickDir && this.flickT < .45 && v > 17) this.slide = true;
      this.flickDir = Math.sign(inp.steer); this.flickT = 0;
    } else if (Math.abs(inp.steer) > .6) this.flickT = 0;
    if (v > 9 && Math.abs(this.steer) > .25 && (inp.hand || (inp.brake > .3 && v > 14 && Math.abs(this.steer) > .5))) this.slide = true;

    this.landed = 0;
    if (this.fly) { // in the air the car keeps its line and its spin
      this.yaw *= 1 - 1.6 * dt; this.vy -= 14 * dt; this.air += this.vy * dt; this.airT += dt;
      if (this.air <= 0) { this.air = 0; this.fly = false; this.landed = this.airT; this.airT = 0; }
    } else if (this.slide) {
      const side = Math.abs(beta) > 4 * RAD ? Math.sign(beta) : Math.sign(this.steer);
      const want = (this.steer * T.driftAngle * S.angle + side * T.holdAngle * inp.gas + (inp.hand ? this.steer * T.handbrakeAngle : 0)) * RAD;
      const turn = sf.lat * Math.sin(clamp(beta, -1.35, 1.35)) / Math.max(v, 7);
      const target = turn + T.swing * (want - beta);
      this.yaw += (target - this.yaw) * Math.min(1, 9 * dt);
      this.dir += turn * dt;
      const a = inp.gas * T.driftPower * sf.drive * Math.cos(beta) - T.drag * v * v
        - T.scrub * sf.scrub * (v / 22) * Math.abs(Math.sin(beta)) - (inp.hand ? 5 : 0) - inp.brake * 11;
      v = Math.max(0, v + a * dt);
      this.settle = Math.abs(beta) < 6 * RAD && !inp.hand ? this.settle + dt : 0;
      if (this.settle > .3 || v < 5) { this.slide = false; this.settle = 0; }
    } else {
      const sp = Math.abs(v), max = Math.min(sp * .19, sf.grip / Math.max(sp, 8));
      this.yaw += (this.steer * max * Math.sign(v || 1) - this.yaw) * Math.min(1, 12 * dt);
      this.dir += beta * Math.min(1, 14 * dt);
      let a = inp.gas * T.power * sf.drive - T.drag * v * sp;
      if (inp.brake) a -= v > .5 ? inp.brake * T.brake * Math.sqrt(sf.grip / 23) : v > -9 ? 9 : 0;
      if (!inp.gas && !inp.brake) a -= clamp(v, -1, 1) * 2.5;
      if (inp.hand) a -= clamp(v, -1, 1) * 12;
      v += a * dt;
    }
    v -= this.grade * 6 * dt;
    if (this.boost > 0) { this.boost -= dt; if (v < (this.superB ? 56 : 48)) v += (this.superB ? 36 : 26) * dt; }
    this.h += this.yaw * dt;
    this.x += Math.sin(this.dir) * v * dt; this.z += Math.cos(this.dir) * v * dt;

    const p = DE.locate(t, this.x, this.z, this.idx);
    this.hit = 0;
    const rel = wrap(this.h - p.h), lim = t.WALL - .95 - 1.1 * Math.abs(Math.sin(rel));
    if (Math.abs(p.off) > lim) {
      const s = Math.sign(p.off), nx = Math.cos(p.h) * s, nz = -Math.sin(p.h) * s;
      this.x -= nx * (Math.abs(p.off) - lim); this.z -= nz * (Math.abs(p.off) - lim); p.off = lim * s;
      let vx = Math.sin(this.dir) * v, vz = Math.cos(this.dir) * v; const vn = vx * nx + vz * nz;
      if (vn > .3) {
        this.hit = vn; vx -= 1.3 * vn * nx; vz -= 1.3 * vn * nz;
        const keep = 1 - .35 * Math.min(1, vn / 9), fwd = v >= 0 ? 1 : -1;
        v = Math.hypot(vx, vz) * keep * fwd; this.dir = Math.atan2(vx * fwd, vz * fwd);
        if (Math.abs(rel) < 1.4) this.h -= rel * Math.min(.5, vn / 12);
        this.yaw *= .4;
      }
    }
    if (p.f <= 1) { v = Math.max(0, v) * .5; this.x += Math.sin(p.h) * .1; this.z += Math.cos(p.h) * .1; }
    this.v = v; this.idx = p.i; this.f = p.f; this.off = p.off; this.y = p.y; this.grade = p.g; this.surf = t.surf[p.i];
    this.roadH = p.h; this.beta = v > 3 ? wrap(this.h - this.dir) : 0;
    if (!this.fly) {
      for (const b of t.boosts) if (p.f > b.i && p.f < b.i + 4 && this.boost <= 0) { this.boost = .55 * S.turbo; this.superB = b.super; this.boosted = true; }
      for (const c of t.cuts) if (p.f > c && p.f < c + 3) this.dead = 1.6;
      this.air = 0;
      for (const j of t.jumps) if (p.f > j && p.f < j + 3) this.air = (p.f - j) / 3 * .95; // the ramp is 6 m long
        else if (p.f >= j + 3 && p.f < j + 4.5 && v > 13) { this.fly = true; this.air = .95; this.vy = Math.min(6.4, v * .16); this.airT = 0; }
    }
  }
}
Object.assign(DE, { Car, TUNE, wrap, clamp, RAD });
}
