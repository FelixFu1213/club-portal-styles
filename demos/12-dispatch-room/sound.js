/* 合成音效，默认关闭 */
window.SND = (() => {
  let C, out, on = false, hum, humG;
  const init = () => { C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createDynamicsCompressor(); out.connect(C.destination); hum = C.createOscillator(); hum.type = 'sawtooth'; hum.frequency.value = 46; const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 170; humG = C.createGain(); humG.gain.value = 0; hum.connect(f).connect(humG).connect(out); hum.start(); };
  const noise = (d, f, g, q = .8) => { const n = C.sampleRate * d | 0, b = C.createBuffer(1, n, C.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = C.createBufferSource(); s.buffer = b; const F = C.createBiquadFilter(); F.type = 'bandpass'; F.frequency.value = f; F.Q.value = q; const G = C.createGain(); G.gain.value = g; s.connect(F).connect(G).connect(out); s.start(); };
  const tone = (f, f2, d, g, type = 'sine') => { const o = C.createOscillator(), G = C.createGain(), t = C.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(G).connect(out); o.start(); o.stop(t + d); };
  return {
    get on() { return on; },
    toggle() { if (!C) init(); on = !on; on ? C.resume() : C.suspend(); return on; },
    thud(k = 1) { if (!on) return; tone(95, 32, .5, .9 * k); noise(.35, 220, 1.2 * k); [410, 683, 1127, 1790].forEach((f, i) => tone(f, f * .985, .25 + .5 / (i + 1) * k, .07 * k, 'triangle')); },
    clank(k = 1) { if (!on) return; noise(.08, 1800, .5 * k, 2); [830, 1310, 2240].forEach(f => tone(f, f * .99, .18, .05 * k, 'triangle')); },
    alarm() { if (!on) return; [0, .32, .64].forEach(d => setTimeout(() => on && tone(520, 380, .28, .12, 'square'), d * 1000)); },
    tick() { if (on) noise(.03, 3200, .12, 3); },
    hum(w) { if (!on) return; const t = C.currentTime; hum.frequency.setTargetAtTime(18 + w * 7, t, .06); humG.gain.setTargetAtTime(Math.min(.12, w * .022), t, .08); }
  };
})();
