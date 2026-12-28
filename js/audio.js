// Engine, tyres and chimes, all made in the browser. Nothing plays until the player presses something.
{
let ac, out, eng, eng2, engG, skidG, skidF, muted = false;
const Sound = DE.Sound = {
  start() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ac.createGain(); out.gain.value = muted ? 0 : .5; out.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; engG = ac.createGain(); engG.gain.value = 0; lp.connect(engG).connect(out); Sound.lp = lp;
    eng = ac.createOscillator(); eng.type = 'sawtooth'; eng2 = ac.createOscillator(); eng2.type = 'square'; const g2 = ac.createGain(); g2.gain.value = .4; eng.connect(lp); eng2.connect(g2).connect(lp); eng.start(); eng2.start();
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = b; n.loop = true; skidF = ac.createBiquadFilter(); skidF.type = 'bandpass'; skidF.Q.value = 3; skidG = ac.createGain(); skidG.gain.value = 0; n.connect(skidF).connect(skidG).connect(out); n.start();
  },
  set(car, inp, on) {
    if (!ac) return; const t = ac.currentTime, v = Math.abs(car.v), gears = [0, 11, 19, 28, 38, 60]; let g = 1; while (v > gears[g] && g < 5) g++;
    const rpm = (v - gears[g - 1] * .55) / (gears[g] - gears[g - 1] * .55) + (car.slide ? .22 : 0), f = 48 + rpm * 105;
    eng.frequency.setTargetAtTime(f, t, .04); eng2.frequency.setTargetAtTime(f / 2, t, .04); Sound.lp.frequency.setTargetAtTime(350 + rpm * 1100 + inp.gas * 400, t, .06); engG.gain.setTargetAtTime(on ? .1 + inp.gas * .07 : 0, t, .08);
    const s = on && car.slide ? Math.min(1, Math.abs(car.beta) * 1.6) * Math.min(1, v / 14) * (car.fly ? 0 : 1) : 0; skidF.frequency.setTargetAtTime(car.surf === 'a' ? 950 + v * 14 : car.surf === 'd' || car.surf === 'g' ? 420 : car.surf === 'p' ? 1500 : 2400, t, .1); skidG.gain.setTargetAtTime(s * (car.surf === 'a' ? .34 : .45), t, .05);
  },
  tone(freqs, gap = .07, type = 'triangle', vol = .22) { if (!ac) return; freqs.forEach((f, i) => { const t = ac.currentTime + i * gap, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(out); o.start(t); o.stop(t + .3); }); },
  mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .5, ac.currentTime, .02); },
};
}
