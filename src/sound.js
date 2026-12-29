let ctx, master, muted = false, track = null, timer;
export function audio() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); master = ctx.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ctx.destination); music(); }
  if (ctx.state === 'suspended') ctx.resume();
}
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .8; }
export function setMusic(t) { track = t; }
function tone(f0, f1, dur, type = 'sine', vol = .2, at = 0) {
  if (!ctx) return; const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, f0, f1, vol, type = 'lowpass', at = 0) {
  if (!ctx) return; const t = ctx.currentTime + at, b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = type;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(f).connect(g).connect(master); s.start(t);
}
export function sfx(n) {
  ({
    click: () => tone(700, 500, .07, 'triangle', .15), tick: () => tone(900, 800, .03, 'sine', .06), no: () => tone(180, 130, .2, 'square', .1),
    plop: () => { tone(300, 90, .18, 'sine', .35); noise(.25, 2000, 400, .15); },
    launch: () => { tone(200, 900, .5, 'sine', .1); noise(.12, 600, 200, .3); },
    splash: () => { noise(.55, 3500, 500, .35, 'bandpass'); for (let i = 0; i < 4; i++) tone(500 + i * 130, 1200 + i * 150, .09, 'sine', .08, .15 + i * .07); },
    boom: () => { noise(.7, 1200, 60, .8); tone(140, 35, .6, 'sine', .6); },
    sunk: () => { noise(1.1, 900, 50, .8); tone(120, 30, .9, 'sine', .6); for (let i = 0; i < 9; i++) tone(500 - i * 40, 800 - i * 60, .12, 'sine', .14, .4 + i * .1); },
    quack: () => { tone(520, 300, .16, 'sawtooth', .14); tone(500, 260, .2, 'sawtooth', .14, .2); },
    wave: () => noise(1.4, 200, 2500, .5, 'bandpass'),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .25, 'triangle', .25, i * .14)),
    lose: () => [392, 370, 349, 262].forEach((f, i) => tone(f, f * .97, .4, 'triangle', .22, i * .3)),
  })[n]?.();
}
/* a small original sea-shanty loop, scheduled a beat at a time */
function music() {
  let i = 0;
  const hz = n => 220 * 2 ** (n / 12);
  const tunes = {
    menu: { ms: 250, mel: [3, null, 7, 10, 12, null, 10, 7, 8, null, 5, 8, 7, null, 3, null], bass: [-9, -9, -4, -2] },
    battle: { ms: 190, mel: [0, 0, 7, null, 3, 5, 7, null, 8, 7, 5, 3, 5, null, -2, null], bass: [-12, -16, -14, -17] },
  };
  const step = () => {
    const t = tunes[track];
    if (t && !muted && !document.hidden) {
      const m = t.mel[i % 16]; if (m != null) tone(hz(m), hz(m), .22, 'triangle', .07);
      if (i % 2 === 0) { const b = t.bass[(i / 4 | 0) % 4] + (i % 4 ? 7 : 0); tone(hz(b), hz(b), .2, 'sine', .12); }
      if (track === 'battle' && i % 4 === 2) noise(.05, 6000, 3000, .05, 'highpass');
    }
    i++; timer = setTimeout(step, t ? t.ms : 250);
  };
  step();
}
