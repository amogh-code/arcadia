// The colony hums. When the power goes, so does the hum.
let ac, hum, wind, out;
export function sound(on) {
  if (on && !ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    hum = ac.createGain(); hum.gain.value = 0; hum.connect(out); for (const [f, g] of [[50, .11], [100.4, .05], [150.7, .018], [223, .01]]) { const o = ac.createOscillator(), a = ac.createGain(); o.type = f < 60 ? 'triangle' : 'sine'; o.frequency.value = f; a.gain.value = g; o.connect(a).connect(hum); o.start(); }
    const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 6; } const loop = (type, f, q) => { const n = ac.createBufferSource(), k = ac.createBiquadFilter(), a = ac.createGain(); n.buffer = b; n.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; n.connect(k).connect(a); n.start(); return [k, a]; };
    const [, air] = loop('lowpass', 420, .3); air.gain.value = .13; air.connect(hum); const [k, w] = loop('bandpass', 480, 1.4); w.gain.value = 0; w.connect(out); wind = { k, w };
  }
  if (ac) { ac.resume(); out.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .15); }
}
export function hear(power, storm, t) { if (!ac) return; hum.gain.setTargetAtTime(power, ac.currentTime, .25); wind.w.gain.setTargetAtTime(storm * .35, ac.currentTime, .5); wind.k.frequency.setTargetAtTime(420 + 220 * Math.sin(t * .7) + 120 * Math.sin(t * 1.9), ac.currentTime, .3); }
export function thunk(up) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.frequency.setValueAtTime(up ? 210 : 130, t); o.frequency.exponentialRampToValueAtTime(up ? 70 : 240, t + .09); g.gain.setValueAtTime(.35, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(out); o.start(t); o.stop(t + .2); }
