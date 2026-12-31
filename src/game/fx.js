/* Sound and motion for the board. Plain script: defines window.Snd and window.Fx. No files, no libraries.
   Sounds are original, made of pulse waves, a 32-step wave and shift-register noise, rendered once to buffers.
   Motion uses transform and opacity only. Nothing here changes the game's state. */
(() => {
'use strict';
// ============================================================ SOUND
const RATE = 32000, HZ = n => 440 * 2 ** ((n - 69) / 12);
// note names: C4 = 60
const N = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
const lfsr = (short, len) => { let r = 0x7fff; const o = new Float32Array(len); for (let i = 0; i < len; i++) { const b = (r ^ (r >> 1)) & 1; r = (r >> 1) | (b << 14); if (short) r = (r & ~64) | (b << 6); o[i] = r & 1 ? 1 : -1; } return o; };
const LONG = lfsr(0, 32767), SHORT = lfsr(1, 127 * 60);
// the instrument: every method adds nodes that start at t (seconds) and stop by themselves
function kit(c, out) {
  const waves = {}, bufs = {};
  const pulse = d => waves[d] || (waves[d] = (() => { const n = 40, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) { const w = Math.cos(k * Math.PI / (2 * n)); re[k] = 2 / (k * Math.PI) * Math.sin(2 * Math.PI * k * d) * w; im[k] = 2 / (k * Math.PI) * (1 - Math.cos(2 * Math.PI * k * d)) * w; } return c.createPeriodicWave(re, im); })());
  const soft = () => waves.s || (waves.s = (() => { const n = 16, re = new Float32Array(n), im = new Float32Array(n); for (let h = 1; h < n; h++) { let a = 0, b = 0; for (let i = 0; i < 32; i++) { const v = Math.round((i < 16 ? i : 31 - i)) / 7.5 - 1; a += v * Math.cos(2 * Math.PI * h * i / 32); b += v * Math.sin(2 * Math.PI * h * i / 32); } re[h] = a / 16; im[h] = b / 16; } return c.createPeriodicWave(re, im); })());
  const nb = s => bufs[s] || (bufs[s] = (() => { const d = s ? SHORT : LONG, b = c.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); return b; })());
  // a: attack, h: hold as a share of the length, rest is release. Always starts and ends at silence.
  const env = (t, d, v, a = .003, h = 0) => { const g = c.createGain(), p = g.gain, on = Math.min(a, d * .4), k = Math.max(t + on, t + d * h); p.setValueAtTime(0, t); p.linearRampToValueAtTime(v, t + on); if (k > t + on) p.setValueAtTime(v, k); p.exponentialRampToValueAtTime(v * .012, t + d - .004); p.linearRampToValueAtTime(0, t + d); return g; };
  const run = (src, chain, t, d) => { let n = src; for (const e of chain) { n.connect(e); n = e; } n.connect(out); src.start(t); src.stop(t + d + .01); };
  const filt = (type, f, q = .7, to, t, d) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t || 0); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; return b; };
  const K = {
    // tone: f in Hz or a note name; to: end pitch; duty .125 .25 .5 or 0 for the soft wave; vib [rate, depth in Hz]; arp: notes stepped quickly
    tone(t, f, d, { v = .3, to, duty = .5, a, h, vib, arp, step = .03, glide = 1 } = {}) {
      const o = c.createOscillator(), F = typeof f === 'string' ? HZ(N(f)) : f; o.setPeriodicWave(duty ? pulse(duty) : soft()); o.frequency.setValueAtTime(F, t);
      if (to) o.frequency.exponentialRampToValueAtTime(typeof to === 'string' ? HZ(N(to)) : to, t + d * glide);
      if (arp) { const A = [f, ...arp].map(n => typeof n === 'string' ? HZ(N(n)) : n); for (let i = 0; i * step < d; i++) o.frequency.setValueAtTime(A[i % A.length], t + i * step); }
      if (vib) { const l = c.createOscillator(), g = c.createGain(); l.frequency.value = vib[0]; g.gain.value = vib[1]; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(t + d); }
      run(o, [env(t, d, v, a, h)], t, d);
    },
    // noise: rate is the shift-register clock; short gives the metallic buzz; band [Hz, Q], lp, hp
    noise(t, d, { v = .3, rate = 16000, to, short = 0, band, bandTo, lp, lpTo, hp, a, h, off = 0 } = {}) {
      const s = c.createBufferSource(), L = []; s.buffer = nb(short); s.loop = true; s.playbackRate.setValueAtTime(rate / RATE, t); if (to) s.playbackRate.exponentialRampToValueAtTime(to / RATE, t + d);
      if (band) L.push(filt('bandpass', band[0], band[1], bandTo, t, d)); if (lp) L.push(filt('lowpass', lp, .7, lpTo, t, d)); if (hp) L.push(filt('highpass', hp)); L.push(env(t, d, v, a, h));
      let n = s; for (const e of L) { n.connect(e); n = e; } n.connect(out); s.start(t, off); s.stop(t + d + .01);
    },
    // crowd: many-voiced roar. up/down moves its colour; wob is the swell
    crowd(t, d, { v = .3, from = 700, to = 1200, a = .15, h = .4, wob = 5, low = 0 } = {}) {
      for (const [m, q, g, r] of [[1, 1.1, 1, 15000], [1.9, 1.6, .55, 21000], [.55, 1.3, .6 + low, 9000]]) { const s = c.createBufferSource(); s.buffer = nb(0); s.loop = true; s.playbackRate.value = r / RATE; const b = filt('bandpass', from * m, q, to * m, t, d), e = env(t, d, v * g, a, h), w = c.createGain(), l = c.createOscillator(), lg = c.createGain(); w.gain.value = .8; l.frequency.value = wob * (1 + m * .23); lg.gain.value = .2; l.connect(lg); lg.connect(w.gain); s.connect(b); b.connect(w); w.connect(e); e.connect(out); s.start(t, m); s.stop(t + d + .01); l.start(t); l.stop(t + d); }
    },
    // referee's whistle: two close high pulses shaken by the pea
    whistle(t, d, v = .3, f = 2300) { K.tone(t, f, d, { v, duty: .5, a: .012, h: .85, vib: [31, 95] }); K.tone(t, f * 1.045, d, { v: v * .7, duty: .25, a: .012, h: .85, vib: [31, 120] }); K.noise(t, d, { v: v * .35, rate: 32000, band: [3600, 2], a: .012, h: .85 }); },
    drum(t, v = .5) { K.tone(t, 190, .11, { v, to: 55, duty: 0 }); K.noise(t, .03, { v: v * .4, rate: 7000, lp: 2500 }); },
    snare(t, v = .3) { K.noise(t, .1, { v, rate: 19000, band: [2100, .6] }); K.tone(t, 240, .05, { v: v * .7, to: 130, duty: 0 }); },
    // line: [[note, beats, options]...]; '-' rests
    line(t, beat, seq, o = {}) { for (const [n, b, x] of seq) { if (n !== '-') K.tone(t, n, b * beat * (o.gate || .9), { ...o, ...x }); t += b * beat; } return t; }
  };
  return K;
}
// name: [length s, group, what it is, score]. Groups set loudness and who may be dropped first.
const DEF = {
  // -- menus and rooms
  tap: [.06, 'ui', 'Button', K => K.tone(0, 'E5', .05, { duty: .25, to: 'A5', glide: .4 })],
  back: [.09, 'ui', 'Back', K => { K.tone(0, 'A5', .04, { duty: .25 }); K.tone(.04, 'D5', .045, { duty: .25 }); }],
  select: [.05, 'ui', 'Pick a player', K => K.tone(0, 'B5', .045, { duty: .125 })],
  deny: [.2, 'ui', 'Not allowed', K => { K.tone(0, 'D3', .08, { duty: .25, h: .6 }); K.tone(.1, 'C#3', .1, { duty: .25, h: .6 }); }],
  page: [.14, 'ui', 'New screen', K => K.noise(0, .13, { v: .3, rate: 9000, to: 26000, band: [1500, .8], bandTo: 4200, a: .03 })],
  toggle: [.08, 'ui', 'Option changed', K => { K.tone(0, 'G5', .03, { duty: .5 }); K.tone(.035, 'G6', .04, { duty: .5 }); }],
  hire: [.34, 'room', 'Player hired', K => { K.line(0, .07, [['D5', 1], ['G5', 1], ['B5', 2]], { duty: .25, v: .3 }); K.drum(.14, .35); }],
  coins: [.34, 'room', 'Gold spent', K => { [0, .07, .15].forEach((t, i) => { K.tone(t, ['B6', 'C#7', 'E7'][i], .16, { duty: .125, v: .22 }); K.noise(t, .02, { v: .12, rate: 32000, hp: 5000 }); }); }],
  refund: [.34, 'room', 'Gold back', K => { [0, .07, .15].forEach((t, i) => K.tone(t, ['E7', 'C#7', 'G#6'][i], .16, { duty: .125, v: .22 })); }],
  kit: [.2, 'room', 'New kit', K => { K.noise(0, .07, { v: .3, rate: 14000, band: [2600, 1.2] }); K.noise(.09, .09, { v: .3, rate: 20000, band: [3600, 1.2] }); K.tone(.1, 'A5', .08, { duty: .125, v: .12 }); }],
  levelup: [1.05, 'jingle', 'Level up', K => { K.line(0, .085, [['G4', 1], ['C5', 1], ['D5', 1], ['G5', 1], ['-', 1], ['F#5', 1], ['A5', 5, { h: .5, vib: [7, 8] }]], { duty: .25, v: .28 }); K.line(0, .085, [['G3', 2], ['D4', 2], ['-', 1], ['D3', 6, { h: .4 }]], { duty: 0, v: .22 }); [.6, .69, .78, .87].forEach((t, i) => K.tone(t, ['D7', 'A6', 'D7', 'F#7'][i], .11, { duty: .125, v: .1 })); }],
  title: [5.1, 'jingle', 'Title', K => {
    const b = .17; K.line(0, b, [['D5', 1.5], ['A4', .5], ['C5', 1], ['D5', 1], ['F5', 1.5], ['E5', .5], ['C5', 2], ['G4', 1], ['A4', 1], ['C5', 1.5], ['Bb4', .5], ['A4', 3], ['-', 1], ['D5', 1.5], ['A4', .5], ['C5', 1], ['D5', 1], ['G5', 1.5], ['F5', .5], ['E5', 1], ['C5', 1], ['D5', 4, { h: .6, vib: [6, 7] }]], { duty: .25, v: .26 });
    K.line(0, b, [['D3', 1], ['D3', 1], ['A2', 1], ['D3', 1], ['F3', 1], ['F3', 1], ['C3', 1], ['C3', 1], ['Bb2', 1], ['Bb2', 1], ['F3', 1], ['Bb2', 1], ['A2', 1], ['A2', 1], ['E3', 1], ['A2', 1], ['D3', 1], ['D3', 1], ['A2', 1], ['D3', 1], ['G3', 1], ['G3', 1], ['C3', 1], ['C3', 1], ['D3', 4, { h: .5 }]], { duty: 0, v: .24 });
    for (let i = 0; i < 24; i++) { if (i % 4 === 0) K.drum(i * b, .4); if (i % 4 === 2) K.snare(i * b, .16); if (i % 2) K.noise(i * b, .025, { v: .07, rate: 32000, hp: 6000 }); } K.drum(24 * b, .5); K.crowd(24 * b, .95, { v: .16, from: 700, to: 1100, a: .1 }); }],
  start: [.5, 'room', 'Match begins', K => { K.line(0, .075, [['D5', 1], ['D5', 1], ['A5', 3, { h: .4 }]], { duty: .25, v: .3 }); K.drum(0, .4); K.drum(.15, .5); }],
  // -- moving
  step1: [.05, 'foot', 'Footstep', K => K.noise(0, .045, { v: .4, rate: 7000, band: [900, .9] })],
  step2: [.05, 'foot', 'Footstep', K => K.noise(0, .045, { v: .4, rate: 5600, band: [720, .9] })],
  bigstep: [.1, 'foot', 'Big player steps', K => { K.tone(0, 230, .09, { v: .35, to: 90, duty: .5 }); K.noise(0, .07, { v: .5, rate: 4200, band: [480, .8] }); }],
  dodge: [.21, 'move', 'Dodge', K => { K.noise(0, .08, { v: .35, rate: 22000, band: [2600, 2], bandTo: 5600, a: .02 }); K.noise(.095, .1, { v: .4, rate: 22000, band: [4200, 2], bandTo: 1700, a: .02 }); K.tone(.095, 'E5', .1, { v: .16, to: 'B5', duty: .125, glide: .5 }); }],
  rush: [.24, 'move', 'Rush', K => { [0, .055, .11, .165].forEach((t, i) => K.noise(t, .045, { v: .3 + i * .05, rate: 6500 + i * 1500, band: [900 + i * 260, 1] })); K.noise(0, .22, { v: .16, rate: 16000, band: [900, 1.2], bandTo: 2600, a: .09 }); }],
  jump: [.2, 'move', 'Jump or leap', K => K.tone(0, 260, .17, { v: .3, to: 880, duty: .25, h: .3 })],
  stand: [.14, 'move', 'Stand up', K => { K.tone(0, 'G3', .05, { v: .3, duty: 0 }); K.tone(.06, 'D4', .07, { v: .3, duty: 0 }); }],
  // -- dice: tumble, then exactly one of pass or fail
  roll: [.37, 'dice', 'Dice tumble', K => { for (let i = 0; i < 6; i++) { K.noise(i * .06, .022, { v: .3 + (i % 2) * .1, rate: 15000 + (i % 3) * 5000, band: [2300 + (i * 7 % 5) * 330, 2.2] }); K.tone(i * .06, 900 + (i * 5 % 4) * 130, .014, { v: .08, duty: .5 }); } }],
  land: [.09, 'dice', 'Dice stop', K => { K.noise(0, .035, { v: .4, rate: 9000, band: [1500, 1.4] }); K.tone(0, 330, .06, { v: .3, to: 210, duty: 0 }); }],
  pass: [.24, 'result', 'Roll passed', K => K.line(0, .07, [['A5', 1], ['E6', 2.2]], { duty: .25, v: .28 })],
  fail: [.36, 'result', 'Roll failed', K => { K.tone(0, 'Eb4', .12, { duty: .5, v: .28, h: .5 }); K.tone(.13, 'A3', .22, { duty: .5, v: .3, to: 'F3', h: .4 }); }],
  reroll: [.3, 'result', 'Re-roll used', K => K.line(0, .05, [['E5', 1], ['C5', 1], ['E5', 1], ['G5', 1], ['C6', 1.6]], { duty: .125, v: .3 })],
  // -- contact
  hit: [.19, 'hit', 'Block lands', K => { K.noise(0, .07, { v: .55, rate: 14000, to: 5000, band: [1500, .6] }); K.tone(0, 230, .15, { v: .7, to: 70, duty: 0 }); }],
  bighit: [.3, 'hit', 'Big player hits', K => { K.noise(0, .13, { v: .6, rate: 11000, to: 2600, band: [900, .5] }); K.tone(0, 170, .26, { v: .8, to: 42, duty: 0 }); K.tone(0, 340, .08, { v: .3, to: 120, duty: .5 }); }],
  push: [.2, 'hit', 'Pushed back', K => { K.noise(0, .18, { v: .35, rate: 8000, to: 4200, band: [1100, 1], a: .02, h: .3 }); K.tone(0, 170, .07, { v: .35, to: 110, duty: 0 }); }],
  bothdown: [.3, 'hit', 'Both down', K => { [0, .11].forEach(t => { K.noise(t, .07, { v: .5, rate: 12000, to: 4500, band: [1300, .6] }); K.tone(t, t ? 160 : 220, .14, { v: .6, to: 62, duty: 0 }); }); }],
  down: [.27, 'hit', 'Knocked down', K => { K.tone(0, 620, .11, { v: .2, to: 190, duty: .25 }); K.noise(.11, .1, { v: .5, rate: 5200, lp: 1500 }); K.tone(.11, 125, .15, { v: .7, to: 50, duty: 0 }); }],
  armour: [.3, 'hit', 'Armour breaks', K => { K.noise(0, .035, { v: .5, rate: 26000, hp: 2500 }); K.noise(.03, .2, { v: .4, rate: 21000, to: 9000, short: 1, band: [3100, .8] }); [.05, .1, .17].forEach((t, i) => K.tone(t, [2093, 1661, 1245][i], .07, { v: .13, duty: .125 })); }],
  clang: [.24, 'hit', 'Armour holds', K => { K.tone(0, 1180, .22, { v: .25, duty: .125 }); K.tone(0, 1705, .16, { v: .18, duty: .125 }); K.noise(0, .02, { v: .3, rate: 24000, hp: 2000 }); }],
  stun: [.55, 'hurt', 'Stunned', K => K.tone(0, 'E5', .52, { v: .26, to: 'G4', duty: .125, vib: [11, 60], h: .4 })],
  ko: [.7, 'hurt', 'Knocked out', K => { K.line(0, .11, [['G5', 1], ['Eb5', 1], ['C5', 1], ['G4', 2.4, { to: 'C4', h: .3 }]], { duty: .5, v: .3 }); K.drum(.33, .2); }],
  casualty: [1.2, 'big', 'Casualty', K => { K.noise(0, .3, { v: .6, rate: 9000, to: 1500, lp: 3000, lpTo: 500 }); K.tone(0, 130, .4, { v: .8, to: 36, duty: 0 }); K.line(.3, .17, [['C4', 1], ['C4', 1], ['B3', 2.6, { h: .5, vib: [5, 4] }]], { duty: .25, v: .26 }); K.line(.3, .17, [['Gb3', 1], ['Gb3', 1], ['F3', 2.6, { h: .5 }]], { duty: .5, v: .2 }); }],
  overboard: [.95, 'big', 'Into the crowd', K => { K.tone(0, 700, .26, { v: .22, to: 240, duty: .25 }); K.drum(.25, .6); K.crowd(.2, .74, { v: .5, from: 520, to: 1000, a: .06, h: .35, wob: 9 }); }],
  foul: [.42, 'hit', 'Foul', K => { [0, .13, .25].forEach((t, i) => { K.noise(t, .06, { v: .4 + i * .1, rate: 4600, lp: 1900 }); K.tone(t, 260 - i * 25, .09, { v: .5, to: 90, duty: .5 }); }); }],
  // -- ball
  bounce: [.13, 'ball', 'Ball bounces', K => K.tone(0, 390, .11, { v: .45, to: 175, duty: 0 })],
  pickup: [.13, 'ball', 'Picked up', K => { K.noise(0, .03, { v: .25, rate: 9000, band: [1700, 1] }); K.tone(.02, 'C5', .09, { v: .28, to: 'G5', duty: .25, glide: .6 }); }],
  throw: [.4, 'ball', 'Throw', K => { K.noise(0, .38, { v: .4, rate: 15000, band: [700, 1.6], bandTo: 2300, a: .06, h: .2 }); K.tone(0, 300, .34, { v: .12, to: 620, duty: 0 }); }],
  catch: [.15, 'ball', 'Caught', K => { K.noise(0, .03, { v: .5, rate: 16000, band: [1900, .9] }); K.tone(0, 460, .035, { v: .4, to: 300, duty: 0 }); K.tone(.04, 'G5', .1, { v: .2, duty: .25 }); }],
  fumble: [.42, 'ball', 'Fumble', K => { [[0, 480], [.13, 380], [.24, 300], [.32, 240]].forEach(([t, f]) => K.tone(t, f, .085, { v: .4, to: f * .55, duty: .25 })); }],
  intercept: [.38, 'result', 'Intercepted', K => { K.noise(0, .03, { v: .5, rate: 16000, band: [1900, .9] }); K.line(.03, .06, [['C6', 1], ['F#5', 1], ['C6', 1], ['F#6', 2.4]], { duty: .25, v: .28 }); }],
  kick: [.75, 'ball', 'Kick-off', K => { K.noise(0, .05, { v: .6, rate: 9000, band: [1200, .7] }); K.tone(0, 260, .1, { v: .7, to: 80, duty: 0 }); K.tone(.05, 420, .66, { v: .16, to: 1350, duty: 0, h: .5 }); }],
  // -- specials
  bomb: [.8, 'big', 'Bomb', K => { K.noise(0, .75, { v: .7, rate: 14000, to: 1700, lp: 5000, lpTo: 350, h: .08 }); K.tone(0, 150, .5, { v: .7, to: 34, duty: 0 }); }],
  chainsaw: [.7, 'hit', 'Chainsaw', K => { K.tone(0, 92, .68, { v: .32, to: 128, duty: .25, h: .75, vib: [27, 14] }); K.noise(0, .68, { v: .22, rate: 9000, to: 14000, short: 1, band: [2100, .7], h: .75 }); }],
  stab: [.14, 'hit', 'Stab', K => { K.noise(0, .06, { v: .4, rate: 30000, band: [5200, 1.5], a: .01 }); K.tone(.05, 900, .06, { v: .25, to: 260, duty: .125 }); }],
  gaze: [.62, 'move', 'Gaze or magic', K => { K.tone(0, 'A4', .6, { v: .2, duty: 0, vib: [6, 40], h: .6, a: .08 }); K.tone(0, 'Eb5', .6, { v: .16, duty: .125, vib: [7, 50], h: .6, a: .08 }); }],
  splat: [.35, 'hit', 'Vomit', K => { K.noise(0, .32, { v: .5, rate: 5200, to: 2100, band: [650, 1.5], bandTo: 280, h: .3, a: .02 }); K.tone(0, 210, .28, { v: .22, to: 85, duty: .25, vib: [22, 30] }); }],
  flame: [.55, 'hit', 'Fire', K => K.noise(0, .53, { v: .5, rate: 11000, band: [800, .7], bandTo: 1900, a: .09, h: .45 })],
  // -- referee and turns
  whistle: [.5, 'signal', 'Whistle: play', K => K.whistle(0, .46)],
  whistle2: [.95, 'signal', 'Whistle: half', K => { K.whistle(0, .26); K.whistle(.36, .56); }],
  whistle3: [1.45, 'signal', 'Whistle: full time', K => { K.whistle(0, .2); K.whistle(.3, .2); K.whistle(.6, .82); }],
  sentoff: [.9, 'signal', 'Sent off', K => { K.whistle(0, .1); K.whistle(.15, .14); K.line(.38, .12, [['Bb3', 1], ['A3', 1], ['E3', 2.1, { h: .5 }]], { duty: .5, v: .34 }); }],
  turn: [.36, 'signal', 'Your turn', K => { K.line(0, .08, [['G4', 1], ['D5', 1], ['G5', 2]], { duty: .5, v: .24 }); K.drum(0, .3); }],
  turnover: [.85, 'jingle', 'Turnover', K => { K.drum(0, .35); K.line(0, .1, [['A4', 1], ['G#4', 1], ['G4', 1], ['D4', 1], ['C#4', 4, { h: .45, to: 'A3' }]], { duty: .25, v: .3 }); K.line(0, .1, [['F3', 3], ['A2', 5, { h: .4 }]], { duty: 0, v: .22 }); }],
  clock: [.04, 'signal', 'Timer: last ten seconds', K => { K.tone(0, 'C6', .025, { v: .3, duty: .5 }); K.noise(0, .02, { v: .2, rate: 18000, hp: 2500 }); }],
  timeup: [.6, 'signal', 'Timer: time up', K => K.line(0, .1, [['C5', 1], ['-', .5], ['C5', 1], ['-', .5], ['C5', 2.6, { h: .7 }]], { duty: .5, v: .28 })],
  // -- the big moments
  touchdown: [2.7, 'big', 'Touchdown', K => {
    const b = .115; K.line(0, b, [['D5', 1], ['D5', .5], ['D5', .5], ['G5', 1.5], ['F#5', .5], ['A5', 2], ['-', .5], ['G5', .5], ['A5', .5], ['B5', .5], ['D6', 6, { h: .55, vib: [6.5, 14] }]], { duty: .25, v: .27 }); K.line(0, b, [['B4', 1], ['B4', .5], ['B4', .5], ['D5', 2], ['F#5', 2], ['-', .5], ['D5', .5], ['F#5', .5], ['G5', .5], ['B5', 6, { h: .55 }]], { duty: .5, v: .13 });
    K.line(0, b, [['G3', 2], ['B2', 2], ['D3', 2], ['-', .5], ['D3', 1.5], ['G2', 6, { h: .5 }]], { duty: 0, v: .27 }); [0, 2, 4, 6.5, 8].forEach(x => K.drum(x * b, .45)); [1, 1.5, 3, 5, 7, 7.5].forEach(x => K.snare(x * b, .15)); K.crowd(.25, 2.4, { v: .36, from: 750, to: 1350, a: .45, h: .5, wob: 6 }); }],
  cheer: [1.5, 'crowd', 'Crowd cheers', K => K.crowd(0, 1.45, { v: .5, from: 700, to: 1450, a: .22, h: .35, wob: 7 })],
  ooh: [.95, 'crowd', 'Crowd: ooh', K => { K.crowd(0, .9, { v: .4, from: 620, to: 360, a: .12, h: .25, wob: 3, low: .4 }); [175, 220, 262].forEach(f => K.tone(0, f * 1.12, .85, { v: .1, to: f * .8, duty: 0, a: .14, h: .3, vib: [5, 4] })); }],
  boo: [1.25, 'crowd', 'Crowd boos', K => { K.crowd(0, 1.2, { v: .3, from: 330, to: 280, a: .2, h: .5, wob: 4, low: .5 }); [110, 117, 131, 139].forEach((f, i) => K.tone(i * .03, f, 1.1, { v: .11, duty: .25, a: .2, h: .55, to: f * .9, vib: [4 + i, 3] })); }],
  halftime: [2, 'jingle', 'Half-time', K => { const b = .15; K.line(0, b, [['A4', 1], ['D5', 1], ['C5', 1], ['A4', 1], ['G4', 1.5], ['A4', .5], ['D4', 5, { h: .5 }]], { duty: .25, v: .26 }); K.line(0, b, [['D3', 2], ['F3', 2], ['C3', 2], ['D3', 5, { h: .4 }]], { duty: 0, v: .22 }); [0, 2, 4, 6].forEach(x => K.drum(x * b, .35)); }],
  win: [3.1, 'big', 'Match won', K => { const b = .14; K.line(0, b, [['D5', 1], ['F#5', 1], ['A5', 1.5], ['G5', .5], ['F#5', 1], ['A5', 1], ['B5', 1.5], ['A5', .5], ['G5', 1], ['B5', 1], ['D6', 8, { h: .6, vib: [6, 13] }]], { duty: .25, v: .27 }); K.line(0, b, [['D3', 2], ['A2', 2], ['D3', 2], ['G2', 2], ['A2', 2], ['D3', 8, { h: .5 }]], { duty: 0, v: .26 }); for (let i = 0; i < 11; i++) i % 2 ? K.snare(i * b, .14) : K.drum(i * b, .4); K.crowd(.9, 2.15, { v: .36, from: 800, to: 1300, a: .5, h: .5 }); }],
  draw: [1.7, 'jingle', 'Match drawn', K => { const b = .15; K.line(0, b, [['D5', 1.5], ['C5', .5], ['A4', 1], ['C5', 1], ['G4', 6, { h: .5, vib: [5, 5] }]], { duty: .25, v: .26 }); K.line(0, b, [['D3', 2], ['F3', 2], ['C3', 6, { h: .4 }]], { duty: 0, v: .23 }); }],
  mvp: [1.1, 'jingle', 'MVP', K => { for (let i = 0; i < 8; i++) K.snare(i * .05, .06 + i * .015); K.line(.42, .09, [['E5', 1], ['A5', 1], ['C#6', 4.5, { h: .5, vib: [7, 10] }]], { duty: .25, v: .3 }); K.line(.42, .09, [['A3', 2], ['A2', 4.5, { h: .4 }]], { duty: 0, v: .24 }); }],
  toss: [.95, 'room', 'Coin toss', K => { K.tone(0, 'E7', .3, { v: .2, duty: .125 }); for (let i = 0; i < 9; i++) K.tone(.06 + i * .07, i % 2 ? 2700 : 2350, .035, { v: .1, duty: .125 }); K.noise(.76, .04, { v: .3, rate: 9000, band: [1300, 1] }); K.tone(.76, 'B6', .17, { v: .2, duty: .125 }); }],
  // -- weather
  rain: [1.5, 'weather', 'Pouring rain', K => { K.noise(0, 1.45, { v: .3, rate: 30000, band: [4300, .6], a: .25, h: .55 }); for (let i = 0; i < 9; i++) K.tone(.15 + i * .13, 1500 + (i * 577 % 900), .02, { v: .07, duty: 0, to: 900 }); }],
  snow: [1.5, 'weather', 'Blizzard', K => { K.tone(0, 640, .8, { v: .3, to: 1180, duty: 0, a: .3, h: .4, vib: [4, 45] }); K.tone(.6, 1150, .85, { v: .3, to: 560, duty: 0, a: .3, h: .3, vib: [5, 50] }); K.noise(0, 1.45, { v: .25, rate: 14000, band: [900, 9], bandTo: 1500, a: .5, h: .5 }); }],
  sun: [.9, 'weather', 'Very sunny', K => ['A5', 'C#6', 'E6', 'A6', 'E6'].forEach((n, i) => K.tone(i * .1, n, .4, { v: .16, duty: 0 }))],
  heat: [1.1, 'weather', 'Sweltering heat', K => { K.tone(0, 'Bb4', 1.05, { v: .2, duty: .125, vib: [9, 14], a: .3, h: .5 }); K.noise(0, 1.05, { v: .12, rate: 28000, short: 1, band: [5200, 3], a: .3, h: .5 }); }]
};
/*GAIN*/ const GAIN = {"tap":0.808,"back":0.624,"select":1.111,"deny":0.409,"page":0.389,"toggle":0.375,"hire":0.658,"coins":0.92,"refund":0.998,"kit":0.91,"levelup":0.58,"title":0.603,"start":0.329,"step1":0.597,"step2":0.636,"bigstep":0.247,"dodge":0.567,"rush":0.608,"jump":0.413,"stand":1.103,"roll":1.07,"land":0.909,"pass":0.524,"fail":0.323,"reroll":1.565,"hit":0.619,"bighit":0.48,"push":0.386,"bothdown":0.816,"down":0.5,"armour":0.561,"clang":0.676,"stun":0.957,"ko":0.514,"casualty":0.471,"overboard":0.719,"foul":0.692,"bounce":0.857,"pickup":1.273,"throw":0.61,"catch":0.875,"fumble":0.892,"intercept":0.916,"kick":0.549,"bomb":0.188,"chainsaw":0.473,"stab":1.353,"gaze":0.384,"splat":0.519,"flame":0.32,"whistle":0.208,"whistle2":0.208,"whistle3":0.208,"sentoff":0.209,"turn":0.837,"turnover":0.713,"clock":1.487,"timeup":0.336,"touchdown":0.444,"cheer":0.397,"ooh":0.608,"boo":0.766,"halftime":0.739,"win":0.494,"draw":0.701,"mvp":0.522,"toss":1.09,"rain":0.194,"snow":0.304,"sun":0.625,"heat":0.494};
const GROUP = { ui: 0, foot: 0, room: 1, move: 1, dice: 1, ball: 2, weather: 1, crowd: 2, result: 3, hit: 3, hurt: 4, signal: 4, jingle: 5, big: 5 };
let ctx = null, master = null, vol = .6, muted = false, tunes = true, again = false, live = [], hist = {}, seq = 0; const bufs = new Map(), subs = new Set();
const render = (name, rate = RATE, raw) => { const [len, , , f] = DEF[name], C = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new C(1, Math.ceil((len + .02) * rate), rate), g = o.createGain(); g.gain.value = raw ? 1 : GAIN[name] || .5; g.connect(o.destination); f(kit(o, g)); return o.startRendering(); };
const amp = () => muted ? 0 : vol * vol * 1.25;
const Snd = {
  names: Object.keys(DEF), info: n => ({ length: DEF[n][0], group: DEF[n][1], label: DEF[n][2] }), render,
  // call once from inside a tap; browsers allow no sound before that
  unlock() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ctx = new A({ latencyHint: 'interactive' }); master = ctx.createGain(); master.gain.value = amp(); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = .002; lim.release.value = .12; master.connect(lim); lim.connect(ctx.destination); ctx.resume();
    document.addEventListener('visibilitychange', () => document.hidden ? ctx.suspend() : ctx.resume());
    (async () => { for (const n of Snd.names) if (!bufs.has(n)) { try { bufs.set(n, await render(n)); } catch { } await new Promise(r => setTimeout(r, 0)); } })();
  },
  play(name, { pan = 0, delay = 0, gain = 1, rate = 1 } = {}) {
    if (name === 'step') name = seq++ % 2 ? 'step2' : 'step1'; if (!DEF[name]) return false;
    const G0 = DEF[name][1]; if ((!tunes || again) && (G0 === 'crowd' || G0 === 'jingle' && name !== 'levelup' && name !== 'turnover')) return false;
    if (Fx.speed >= 4 && (G0 === 'foot' || name === 'roll' || name === 'land')) return false; if (again) gain *= .5; for (const f of subs) f(name);
    if (!ctx || ctx.state !== 'running' || muted || !vol) return false;
    const now = performance.now(), h = hist[name] || (hist[name] = { t: -1e4, n: 0 }), gap = now - h.t; if (gap < 45) return false; h.n = gap < 1500 ? Math.min(6, h.n + 1) : gap < 6000 ? Math.max(0, h.n - 1) : 0; h.t = now;
    const lv = GROUP[DEF[name][1]]; live = live.filter(e => e.end > ctx.currentTime); if (live.length >= 10) { const w = live.reduce((a, b) => b.lv < a.lv ? b : a); if (w.lv > lv) return false; try { w.src.stop(); } catch { } live.splice(live.indexOf(w), 1); }
    const go = b => { const t = ctx.currentTime + delay, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate * (lv < 4 && lv !== 1 ? 1 + (Math.random() - .5) * .07 : 1); g.gain.value = gain * Math.max(.55, 1 - h.n * .08); s.connect(g); let o = g; if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, pan)); g.connect(p); o = p; } o.connect(master); s.start(t); live.push({ src: s, lv, end: t + b.duration }); };
    if (bufs.has(name)) go(bufs.get(name)); else render(name).then(b => { bufs.set(name, b); if (performance.now() - now < 150) go(b); }); return true;
  },
  vol(v) { if (v != null) { vol = Math.max(0, Math.min(1, +v)); if (master) master.gain.setTargetAtTime(amp(), ctx.currentTime, .015); } return vol; },
  mute(b) { if (b != null) { muted = !!b; if (master) master.gain.setTargetAtTime(amp(), ctx.currentTime, .015); if (muted) Snd.stop(); } return muted; },
  // crowd and jingles have their own switch; every event keeps its short signal
  tunes(b) { if (b != null) tunes = !!b; return tunes; },
  // looking back in time or watching a replay: half volume, no crowd, no jingles
  replay(b) { if (b != null) again = !!b; return again; },
  stop() { if (ctx) for (const e of live) try { e.src.stop(ctx.currentTime + .03); } catch { } live = []; },
  // f(name) runs for every sound that is due, also when muted: use it for captions or vibration
  on(f) { subs.add(f); return () => subs.delete(f); }, ready: () => bufs.size, state: () => ctx ? ctx.state : 'none'
};

// ============================================================ MOTION
const mq = matchMedia('(prefers-reduced-motion:reduce)'), run = new Set(); let board = null, L = null, forced = null;
const T = ms => ms / Fx.speed, calm = () => forced ?? mq.matches, sleep = ms => { let f; const p = new Promise(r => { const t = setTimeout(r, T(ms)); f = () => { clearTimeout(t); r(); }; }); const e = { finish: f }; run.add(e); return p.then(() => run.delete(e)); };
// animate and always clean up; resolves early if skipped
const an = (el, kf, ms, o = {}) => { if (!el.animate) return Promise.resolve(); const a = el.animate(kf, { duration: T(ms), easing: 'linear', ...o, delay: T(o.delay || 0) }); run.add(a); let t; return Promise.race([a.finished.catch(() => { }), new Promise(r => t = setTimeout(r, T(ms) + T(o.delay || 0) + 250))]).then(() => { clearTimeout(t); run.delete(a); }); };
const mk = (html, css, par = L) => { const e = document.createElement('div'); e.innerHTML = html; e.style.cssText = 'position:absolute;pointer-events:none;will-change:transform;' + css; par.append(e); return e; };
const svg = (rows, pal, cls = '') => `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" width="100%" height="100%" shape-rendering="crispEdges" style="display:block" class="${cls}">${rows.map((r, y) => [...r].map((c, x) => c === '.' ? '' : `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[c]}"/>`).join('')).join('')}</svg>`;
const C = { w: '#fbfaf3', g: '#f2c230', y: '#b9860f', r: '#e0483f', k: '#14181a', d: '#8d979c', e: '#5f6a70', o: '#b0642c', s: '#d8c39a', b: '#6fa8ff', n: '#5fd068', i: '#2B1D2E' };
const ART = {
  hit: ['.....w.....', '.w...w...w.', '..w.ggg.w..', '...ggwgg...', '..ggwwwgg..', 'wwgwwwwwgww', '..ggwwwgg..', '...ggwgg...', '..w.ggg.w..', '.w...w...w.', '.....w.....'],
  star: ['..g..', '.ggg.', 'ggwgg', '.ggg.', '.g.g.'],
  puff: ['.ss.', 'swws', 'swss', '.ss.'],
  shard: ['wd.', 'dde', '.e.'],
  coin: ['.yyyy.', 'yggggy', 'ygwgoy', 'ygwgoy', 'yggggy', '.yyyy.'],
  flake: ['.w.', 'www', '.w.'], drop: ['b', 'b', 'b', 'w'], ray: ['g']
};
const W = () => L.clientWidth, H = () => L.clientHeight, cell = () => Fx.cell || W() / (H() > W() ? 15 : 26), unit = () => Math.max(2, Math.round(cell() / 14));
// centre of an element, or a given {x,y}, in layer pixels
const at = e => { if (!(e instanceof Element)) return e; const r = e.getBoundingClientRect(), b = L.getBoundingClientRect(); return { x: r.x + r.width / 2 - b.x, y: r.y + r.height / 2 - b.y, w: r.width, h: r.height }; };
const bit = (kind, x, y, k = 1) => { const a = ART[kind], u = unit() * k, w = a[0].length * u, h = a.length * u; return mk(svg(a, C), `left:${x - w / 2}px;top:${y - h / 2}px;width:${w}px;height:${h}px`); };
// the board's own ball, not a new drawing
const ballBit = (x, y) => { const w = cell() * .62; return mk(Fx.ball, `left:${x - w / 2}px;top:${y - w * .35}px;width:${w}px;height:${w * .7}px`); };
const spray = (kind, p, n, { r = 1, up = .6, ms = 420, spin = 0, k = 1 } = {}) => Promise.all(Array.from({ length: n }, (_, i) => { const e = bit(kind, p.x, p.y, k), a = Math.PI * 2 * (i + Math.random() * .6) / n, d = cell() * r * (.55 + Math.random() * .5), x = Math.cos(a) * d, y = Math.sin(a) * d * .7; return an(e, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x * .7}px,${y - cell() * up}px) rotate(${spin * 180}deg)`, opacity: 1, offset: .5 }, { transform: `translate(${x}px,${y + cell() * .25}px) rotate(${spin * 360}deg)`, opacity: 0 }], ms, { easing: 'ease-out' }).then(() => e.remove()); }));
const inner = el => el.querySelector('i') || el, pct = (x, y) => `translate(${x * 100}%,${y * 100}%)`;
const Fx = window.Fx = {
  speed: 1, cell: 0,
  ball: '<svg viewBox="0 0 20 14" width="100%" height="100%" style="display:block"><path d="M1 7Q10-4 19 7Q10 18 1 7Z" fill="#8a4a1c" stroke="#fff" stroke-width="1.4"/><path d="M6 7H14M8 5V9M10 5V9M12 5V9" stroke="#fff"/></svg>',
  mount(el) { board = el; L = el.querySelector(':scope>.fxl') || mk('', 'inset:0;z-index:11;overflow:hidden', el); L.className = 'fxl'; return Fx; },
  calm(v) { if (v !== undefined) forced = v; return calm(); },
  // end everything that is moving now (a tap anywhere may call this)
  skip() { for (const a of [...run]) a.finish(); }, busy: () => run.size > 0,
  pan: el => { if (!L) return 0; const p = at(el); return (p.x / W() - .5) * 1.1; },
  // -- a piece that render() has already put on its new square; dx, dy = old square minus new, in squares
  hop(el, dx, dy, { ms = 150, h = .3, dust = true } = {}) { if (calm()) return Promise.resolve(); if (dust) { const p = at(el), c = cell(); Fx.puff({ x: p.x + dx * c, y: p.y + dy * c + c * .35 }, 1); } return an(el, [{ transform: pct(dx, dy) }, { transform: pct(dx * .5, dy * .5 - h), offset: .5 }, { transform: 'none' }], ms); },
  stomp(el, dx, dy) { return Fx.hop(el, dx, dy, { ms: 170, h: .2 }).then(() => { if (!calm()) Fx.jolt(1, 90); }); },
  dodge(el, dx, dy, { ms = 210 } = {}) { if (calm()) return Promise.resolve(); const sx = -dy * .5, sy = dx * .5; for (const [o, d] of [[.5, 45], [.28, 90]]) { const g = el.cloneNode(true); g.removeAttribute('data-id'); g.style.zIndex = 0; el.parentNode.append(g); g.style.opacity = 0; an(g, [{ transform: pct(dx, dy), opacity: o }, { transform: pct(dx * .5 + sx, dy * .5 + sy), opacity: o, offset: .5 }, { transform: 'none', opacity: 0 }], ms, { delay: d }).then(() => g.remove()); } return an(el, [{ transform: pct(dx, dy) }, { transform: pct(dx * .55 + sx, dy * .55 + sy) + ' rotate(-9deg)', offset: .5 }, { transform: 'none' }], ms, { easing: 'ease-out' }); },
  rush(el, dx, dy, { ms = 130 } = {}) { if (calm()) return Promise.resolve(); const p = at(el), c = cell(), u = unit(), a = Math.atan2(-dy, -dx); for (let i = -1; i < 2; i++) { const e = mk('', `left:${p.x + dx * c * .6}px;top:${p.y + dy * c * .6}px;width:${c * .8}px;height:${u}px;background:#fff;transform-origin:0 50%`); an(e, [{ transform: `rotate(${a + Math.PI}rad) translate(0,${i * c * .24}px) scaleX(.2)`, opacity: .9 }, { transform: `rotate(${a + Math.PI}rad) translate(${c * .3}px,${i * c * .24}px) scaleX(1)`, opacity: 0 }], 230, { delay: (i + 1) * 20 }).then(() => e.remove()); } Fx.puff({ x: p.x + dx * c, y: p.y + dy * c + c * .35 }, 2); return an(el, [{ transform: pct(dx, dy) + ` rotate(${dx ? -Math.sign(dx) * 12 : 0}deg)` }, { transform: `rotate(${dx ? -Math.sign(dx) * 12 : 0}deg)`, offset: .85 }, { transform: 'none' }], ms); },
  push(el, dx, dy, { ms = 170 } = {}) { if (calm()) return Promise.resolve(); const p = at(el), c = cell(); Fx.puff({ x: p.x + dx * c * .4, y: p.y + dy * c * .4 + c * .35 }, 2); return an(el, [{ transform: pct(dx, dy) }, { transform: pct(-dx * .1, -dy * .1), offset: .7 }, { transform: 'none' }], ms, { easing: 'cubic-bezier(.1,.7,.3,1)' }); },
  puff(p, n = 2) { if (calm()) return Promise.resolve(); p = at(p); return Promise.all(Array.from({ length: n }, (_, i) => { const e = bit('puff', p.x + (i - (n - 1) / 2) * cell() * .4, p.y), s = i - (n - 1) / 2; return an(e, [{ transform: 'scale(.5)', opacity: .9 }, { transform: `translate(${s * cell() * .3}px,${-cell() * .22}px) scale(1.2)`, opacity: 0 }], 260).then(() => e.remove()); })); },
  // -- contact. resolves at the moment of impact so the sound and the next step can start
  async lunge(a, d, { big = false, ms = 280 } = {}) { if (calm()) return; const p = at(a), q = at(d), c = cell(), dx = Math.sign(Math.round((q.x - p.x) / c)), dy = Math.sign(Math.round((q.y - p.y) / c)); an(a, [{ transform: 'none' }, { transform: pct(-dx * .14, -dy * .14), offset: .22 }, { transform: pct(dx * .4, dy * .4), offset: .42 }, { transform: pct(dx * .3, dy * .3), offset: .6 }, { transform: 'none' }], ms); await sleep(ms * .4); const s = bit('hit', (p.x + q.x) / 2, (p.y + q.y) / 2, big ? 1.5 : 1); an(s, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.15)', opacity: 1, offset: .35 }, { transform: 'scale(1) rotate(20deg)', opacity: 0 }], 260).then(() => s.remove()); an(d, [{ transform: 'none' }, { transform: pct(dx * .16, dy * .16), offset: .3 }, { transform: 'none' }], 180); if (big) Fx.jolt(3); },
  async foul(a, d) { if (calm()) return; for (let i = 0; i < 3; i++) { Fx.lunge(a, d, { ms: 150, big: i === 2 }); await sleep(130); } },
  jolt(px = 3, ms = 180) { if (calm() || !board) return Promise.resolve(); return an(board, [[0, 0], [-px, px * .6], [px, -px * .5], [-px * .6, -px * .3], [px * .3, px * .2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` })), ms, { easing: 'steps(1)' }); },
  // -- state changes on the figure itself; css has already turned it
  fall(el, { from = 0, to = 90 } = {}) { if (calm()) return Promise.resolve(); const p = at(el); sleep(130).then(() => Fx.puff({ x: p.x, y: p.y + cell() * .3 }, 3)); return an(inner(el), [{ transform: `rotate(${from}deg)` }, { transform: `translateY(-26%) rotate(${from + (to - from) * .5}deg)`, offset: .3 }, { transform: `rotate(${to + 14}deg)`, offset: .62 }, { transform: `translateY(-7%) rotate(${to - 5}deg)`, offset: .8 }, { transform: `rotate(${to}deg)` }], 260); },
  rise(el, { from = 90 } = {}) { return calm() ? Promise.resolve() : an(inner(el), [{ transform: `rotate(${from}deg)` }, { transform: 'translateY(-22%) rotate(-10deg)', offset: .7 }, { transform: 'none' }], 200); },
  armour(el) { return calm() ? Promise.resolve() : spray('shard', at(el), 8, { r: 1.1, up: .7, spin: 1, ms: 460 }); },
  stars(el, { ms = 800 } = {}) { if (calm()) return Promise.resolve(); const p = at(el), r = cell() * .42; return Promise.all([0, 1, 2].map(i => { const e = bit('star', p.x, p.y - cell() * .42); return an(e, Array.from({ length: 13 }, (_, k) => { const a = (k / 12 * 2 + i / 3) * Math.PI * 2; return { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * .35}px)`, opacity: k > 11 ? 0 : 1 }; }), ms).then(() => e.remove()); })); },
  overboard(el, dx, dy) { if (calm()) return Promise.resolve(); const c = cell(), p = at(el); for (let i = 0; i < 5; i++) { const e = mk('', `left:${p.x + dx * c * .9 + (dy ? (i - 2) * c * .3 : 0) - c * .06}px;top:${p.y + dy * c * .9 + (dx ? (i - 2) * c * .3 : 0)}px;width:${c * .13}px;height:${c * .34}px;background:${['#eec092', '#8f5f43', '#7fae5a'][i % 3]}`); an(e, [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'translateY(-60%)', opacity: 1, offset: .4 }, { transform: 'translateY(0)', opacity: 1, offset: .7 }, { transform: 'translateY(60%)', opacity: 0 }], 620, { delay: 60 + i * 35 }).then(() => e.remove()); } return an(el, [{ transform: 'none' }, { transform: pct(dx * .6, dy * .6 - .5) + ' rotate(200deg)', offset: .5 }, { transform: pct(dx * 1.1, dy * 1.1) + ' rotate(360deg)' }], 420, { fill: 'forwards' }); },
  // -- the ball
  bounce(el, dx, dy, { ms = 190 } = {}) { return calm() ? Promise.resolve() : an(el, [{ transform: pct(dx, dy) }, { transform: pct(dx * .55, dy * .55 - .75) + ' rotate(140deg)', offset: .4 }, { transform: 'rotate(300deg)', offset: .75 }, { transform: 'translateY(-22%) rotate(340deg)', offset: .87 }, { transform: 'rotate(360deg)' }], ms); },
  pickup(el) { return calm() ? Promise.resolve() : an(el, [{ transform: 'translateY(60%)' }, { transform: 'translateY(-50%) scale(1.35)', offset: .55 }, { transform: 'none' }], 200); },
  // from, to: element or {x,y}. h: height of the arc in squares. grow: how near the ball comes to the camera
  async fly(from, to, { ms, h, grow = 1.35 } = {}) { if (calm()) return; const a = at(from), b = at(to), c = cell(), d = Math.hypot(b.x - a.x, b.y - a.y) / c; ms = ms || Math.min(620, 190 + d * 38); h = (h ?? Math.min(2.6, .5 + d * .2)) * c; const s = mk('', `left:${a.x - c * .28}px;top:${a.y + c * .05}px;width:${c * .56}px;height:${c * .2}px;background:#0006;border-radius:50%`), e = ballBit(a.x, a.y), X = b.x - a.x, Y = b.y - a.y, K = 12; an(s, [{ transform: 'none' }, { transform: `translate(${X}px,${Y}px)` }], ms).then(() => s.remove()); await an(e, Array.from({ length: K + 1 }, (_, i) => { const t = i / K, z = 4 * t * (1 - t); return { transform: `translate(${X * t}px,${Y * t - h * z}px) scale(${1 + (grow - 1) * z}) rotate(${t * 540}deg)` }; }), ms); e.remove(); },
  kick: (from, to) => Fx.fly(from, to, { ms: 760, h: 5, grow: 2.4 }),
  caught(el) { if (calm()) return Promise.resolve(); an(el, [{ transform: 'none' }, { transform: 'translateY(-20%)', offset: .4 }, { transform: 'none' }], 180); return spray('star', at(el), 4, { r: .8, up: .2, ms: 300, k: .7 }); },
  fumble(from) { if (calm()) return Promise.resolve(); const p = at(from), e = ballBit(p.x, p.y), c = cell(); return an(e, [{ transform: 'none' }, { transform: `translate(${c * .2}px,${-c * .9}px) rotate(200deg)`, offset: .45 }, { transform: `translate(${c * .3}px,${c * .2}px) rotate(420deg)`, opacity: 1, offset: .9 }, { transform: `translate(${c * .3}px,${c * .2}px) rotate(420deg)`, opacity: 0 }], 360).then(() => e.remove()); },
  // -- words across the pitch. side: 'h' red, 'a' blue, '' dark
  async banner(text, { side = '', ms = 1000 } = {}) { const bg = { h: '#A92A2C', a: '#2459AD' }[side] || '#2B1D2E', hh = Math.max(56, cell() * 2), e = mk(`<div style="position:absolute;inset:0;background:${bg};border:solid #FFF3D2;border-width:4px 0"></div><div class="fxt" style="position:relative;font:600 ${Math.min(38, W() / Math.max(9, text.length) * 1.55)}px/${hh}px Pix,Read,sans-serif;color:#fff;text-align:center;white-space:nowrap"></div>`, `left:0;right:0;top:${H() / 2 - hh / 2}px;height:${hh}px`); const t = e.lastChild; t.textContent = text; e.setAttribute('role', 'status'); if (calm()) await sleep(ms); else { an(t, [{ transform: 'translateX(60%)' }, { transform: 'none', offset: .2 }, { transform: 'none', offset: .82 }, { transform: 'translateX(-60%)' }], ms); await an(e, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)', offset: .12 }, { transform: 'scaleY(1)', offset: .88 }, { transform: 'scaleY(0)' }], ms); } e.remove(); },
  async touchdown({ el, side = '', text = 'TOUCHDOWN!', ms = 2000 } = {}) { const w = W(), fs = Math.min(54, w / text.length * 1.45), hh = fs * 1.7, bg = side === 'a' ? '#2459AD' : '#A92A2C', e = mk(`<div class="fxb" style="position:absolute;inset:0;background:${bg};border:solid #F2C230;border-width:4px 0"></div><div style="position:relative;display:flex;justify-content:center;font:600 ${fs}px/${hh}px Pix,Read,sans-serif;color:#FFE27A;text-shadow:0 4px 0 #2B1D2E">${[...text].map(c => `<span style="display:block">${c}</span>`).join('')}</div>`, `left:0;right:0;top:${H() / 2 - hh / 2}px;height:${hh}px`); e.setAttribute('role', 'status'); e.setAttribute('aria-label', text);
    if (calm()) { await sleep(1200); e.remove(); return; }
    an(e.firstChild, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 140); [...e.lastChild.children].forEach((s, i) => { an(s, [{ transform: `translateY(-${H() / 2 + hh}px)` }, { transform: 'none', offset: .55 }, { transform: 'translateY(-22%)', offset: .74 }, { transform: 'none' }], 430, { delay: 90 + i * 45, fill: 'backwards' }); an(s, [{ transform: 'none' }, { transform: 'translateY(-26%)', offset: .5 }, { transform: 'none' }], 260, { delay: 1050 + i * 40 }); });
    if (el) an(el, [0, 1, 2, 3].flatMap(k => [{ transform: 'none', offset: k / 4 }, { transform: 'translateY(-55%)', offset: k / 4 + .125 }]).concat({ transform: 'none', offset: 1 }), 1400, { delay: 200 });
    const pal = ['#F2C230', bg, '#FFF3D2', '#5fd068'], u = unit(); for (let i = 0; i < 34; i++) { const x = Math.random() * w, b = mk('', `left:${x}px;top:-10px;width:${u * 2}px;height:${u * (1 + i % 2)}px;background:${pal[i % 4]}`), dr = (Math.random() - .5) * 60; an(b, [{ transform: 'none' }, { transform: `translate(${dr}px,${H() + 20}px) rotate(${360 * (i % 3 + 1)}deg)` }], 1100 + Math.random() * 700, { delay: 250 + Math.random() * 500, fill: 'backwards' }).then(() => b.remove()); }
    await sleep(ms); await an(e, [{ transform: 'none', opacity: 1 }, { transform: 'scaleY(0)', opacity: 1 }], 120); e.remove(); },
  // shutters close, words, open. mid() runs while the pitch is hidden
  async shutter(text, { ms = 1100, mid } = {}) { const S = [0, 1].map(i => mk('', `left:0;right:0;height:51%;${i ? 'bottom' : 'top'}:0;background:repeating-linear-gradient(#4b3a45 0 14px,#33262f 14px 16px)`)), t = mk('', `left:0;right:0;top:calc(50% - 40px);font:600 34px/80px Pix,Read,sans-serif;text-align:center;color:#FFF3D2`); t.textContent = text; t.setAttribute('role', 'status'); if (calm()) { mid && mid(); await sleep(900); } else { an(t, [{ opacity: 0 }, { opacity: 0, offset: .99 }, { opacity: 1 }], 220); await Promise.all(S.map((e, i) => an(e, [{ transform: `translateY(${i ? 100 : -100}%)` }, { transform: 'none' }], 240, { easing: 'steps(8)' }))); mid && mid(); await sleep(ms); t.style.opacity = 0; await Promise.all(S.map((e, i) => an(e, [{ transform: 'none' }, { transform: `translateY(${i ? 100 : -100}%)` }], 240, { easing: 'steps(8)' }))); } t.remove(); S.forEach(e => e.remove()); },
  // -- small things on any element
  flip(el, text) { const set = () => { if (text != null) el.textContent = text; }; if (calm()) { set(); return Promise.resolve(); } return an(el, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], 90).then(() => { set(); return an(el, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.25)', offset: .7 }, { transform: 'none' }], 170); }); },
  count(el, from, to, fmt = n => n.toLocaleString('en-GB')) { if (calm() || from === to) { el.textContent = fmt(to); return Promise.resolve(); } const n = 6; let i = 0; return new Promise(r => { const f = () => { i++; el.textContent = fmt(Math.round(from + (to - from) * i / n)); i < n ? setTimeout(f, T(38)) : r(); }; f(); }); },
  drop(el) { return calm() ? Promise.resolve() : an(el, [{ transform: 'translateY(-90%)' }, { transform: 'scale(1.15,.8)', offset: .55 }, { transform: 'translateY(-14%)', offset: .75 }, { transform: 'none' }], 300); },
  swap(el) { return calm() ? Promise.resolve() : an(el, [{ transform: 'none', opacity: 1 }, { transform: 'scale(.7,1.15)', opacity: 1, offset: .3 }, { transform: 'scale(1.18,.88)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 240); },
  shake(el) { return calm() ? Promise.resolve() : an(el, [0, -5, 5, -3, 0].map(x => ({ transform: `translateX(${x}px)` })), 220, { easing: 'steps(1)' }); },
  page(el, dir = 1) { return calm() ? Promise.resolve() : an(el, [{ transform: `translateX(${dir * 28}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 140, { easing: 'steps(5)' }); },
  logo(el) { return calm() ? Promise.resolve() : an(el, [{ transform: 'translateY(-160%)' }, { transform: 'none', offset: .5 }, { transform: 'translateY(-14%)', offset: .68 }, { transform: 'none', offset: .82 }, { transform: 'translateY(-4%)', offset: .9 }, { transform: 'none' }], 620); },
  async coins(from, to, n = 4) { if (calm()) return; const a = at(from), b = at(to); await Promise.all(Array.from({ length: n }, (_, i) => { const e = bit('coin', a.x, a.y, 1); return an(e, [{ transform: 'none' }, { transform: `translate(${(b.x - a.x) * .4 + (i - n / 2) * 10}px,${(b.y - a.y) * .3 - 34}px)`, offset: .45 }, { transform: `translate(${b.x - a.x}px,${b.y - a.y}px)` }], 340, { delay: i * 45, easing: 'steps(12)' }).then(() => e.remove()); })); },
  async levelup(el) { if (calm()) return; const p = at(el), c = Math.max(p.w || 0, cell()); for (let i = 0; i < 8; i++) { const e = mk('', `left:${p.x}px;top:${p.y - 2}px;width:${c * .9}px;height:4px;background:#F2C230;transform-origin:0 50%`); an(e, [{ transform: `rotate(${i * 45}deg) translateX(${c * .3}px) scaleX(0)`, opacity: 1 }, { transform: `rotate(${i * 45 + 12}deg) translateX(${c * .55}px) scaleX(1)`, opacity: 1, offset: .5 }, { transform: `rotate(${i * 45 + 22}deg) translateX(${c * 1.2}px) scaleX(0)`, opacity: 0 }], 560).then(() => e.remove()); } an(el, [{ transform: 'none' }, { transform: 'translateY(-26%) scale(1.12)', offset: .4 }, { transform: 'none' }], 460); await spray('star', p, 7, { r: c / cell() * .9, up: 1.2, ms: 760 }); },
  // result of the toss; heads is red
  async toss(p, side = 'h', { size = 72 } = {}) { p = at(p); const f = c => svg(ART.coin, { ...C, g: c, y: '#2B1D2E', o: c, w: '#fff' }), e = mk(`<div style="position:absolute;inset:0">${f('#e0483f')}</div><div style="position:absolute;inset:0">${f('#3f7fe0')}</div>`, `left:${p.x - size / 2}px;top:${p.y - size / 2}px;width:${size}px;height:${size}px`), [a, b] = e.children, set = r => { a.style.opacity = r ? 1 : 0; b.style.opacity = r ? 0 : 1; }; set(side === 'h'); if (!calm()) { const n = 10; an(e, [{ transform: 'none' }, { transform: 'translateY(-150%)', offset: .45 }, { transform: 'none', offset: .92 }, { transform: 'translateY(-8%)', offset: .96 }, { transform: 'none' }], 800); for (let i = 0; i < n; i++) { set((i % 2 === 0) === (side === 'h')); await an(e.children[(i % 2 === 0) === (side === 'h') ? 0 : 1], [{ transform: 'scaleX(.16)' }, { transform: 'scaleX(1)', offset: .5 }, { transform: 'scaleX(.16)' }], 76); } set(side === 'h'); } await sleep(700); e.remove(); },
  // k: rain, snow, sun, heat. A short passing effect, then the pitch is clear again
  async weather(k, { ms = 1500 } = {}) { if (calm()) return; const w = W(), h = H(), J = []; if (k === 'rain' || k === 'snow') { const sh = mk('', 'inset:0;background:#14203a'); J.push(an(sh, [{ opacity: 0 }, { opacity: .32, offset: .2 }, { opacity: .32, offset: .75 }, { opacity: 0 }], ms).then(() => sh.remove())); for (let i = 0; i < 26; i++) { const e = bit(k === 'rain' ? 'drop' : 'flake', Math.random() * w * 1.1, -20, 1), l = k === 'rain' ? 330 : 1000; J.push(an(e, [{ transform: 'none' }, { transform: `translate(${k === 'rain' ? -h * .16 : -w * .35}px,${h + 60}px)` }], l, { iterations: k === 'rain' ? 3 : 1, delay: Math.random() * (ms - l * (k === 'rain' ? 3 : 1)), fill: 'backwards' }).then(() => e.remove())); } } else { const c = k === 'sun' ? '#FFE27A' : '#e8792b'; for (let i = 0; i < 6; i++) { const e = mk('', k === 'sun' ? `right:-10%;top:-10%;width:150%;height:${h * .05}px;background:${c};transform-origin:100% 50%` : `left:0;right:0;top:${h * (i + .5) / 6}px;height:${h * .03}px;background:${c}`); J.push(an(e, k === 'sun' ? [{ transform: `rotate(${-8 - i * 15}deg) scaleX(0)`, opacity: .4 }, { transform: `rotate(${-10 - i * 15}deg) scaleX(1)`, opacity: .4, offset: .45 }, { transform: `rotate(${-14 - i * 15}deg) scaleX(1)`, opacity: 0 }] : [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'translate(6px,-60%)', opacity: .35, offset: .3 }, { transform: 'translate(-6px,-160%)', opacity: .35, offset: .7 }, { transform: 'translateY(-300%)', opacity: 0 }], ms, { delay: i * 40 }).then(() => e.remove())); } } await Promise.all(J); },
  // ---- one hook for the whole pitch. Before render(): const s=Fx.before(box); after it: Fx.after(box,s)
  // Pieces are matched by data-id and squares read from their left/top percentages, so no layout is forced.
  before(box) { const m = new Map; for (const e of box.querySelectorAll('.pc[data-id]')) m.set(e.dataset.id, { x: parseFloat(e.style.left) / parseFloat(e.style.width), y: parseFloat(e.style.top) / parseFloat(e.style.height), s: e.classList.contains('stun') ? 2 : e.classList.contains('prone') ? 1 : 0 }); const b = box.querySelector('.ball'); if (b) m.ball = [parseFloat(b.style.left), parseFloat(b.style.top), parseFloat(b.style.width), parseFloat(b.style.height)]; return m; },
  // mode: how a one-square move looks: hop, dodge, rush, push. Returns what happened, for sound: [{e:'move'|'fall'|'stun'|'rise'|'ball', id, el}]
  after(box, m, { mode = 'hop', big = () => false } = {}) { const out = []; let moved = 0; for (const e of box.querySelectorAll('.pc[data-id]')) { const o = m.get(e.dataset.id); if (!o) continue; const x = parseFloat(e.style.left) / parseFloat(e.style.width), y = parseFloat(e.style.top) / parseFloat(e.style.height), dx = Math.round(o.x - x), dy = Math.round(o.y - y), s = e.classList.contains('stun') ? 2 : e.classList.contains('prone') ? 1 : 0; if (dx || dy) out.push({ e: 'move', id: e.dataset.id, el: e, dx, dy, d: Math.max(Math.abs(dx), Math.abs(dy)) }); if (s !== o.s) out.push({ e: s > o.s ? (s === 2 ? 'stun' : 'fall') : s ? 'roll' : 'rise', id: e.dataset.id, el: e, from: e.classList.contains('sqf') ? (o.s - s) * 90 : o.s * 90, to: e.classList.contains('sqf') ? 0 : s * 90 }); }
    moved = out.filter(z => z.e === 'move').length; if (moved > 3) return []; for (const z of out) { if (z.e === 'move' && z.d <= 2) big(z.id) && mode === 'hop' ? Fx.stomp(z.el, z.dx, z.dy) : (Fx[mode] || Fx.hop)(z.el, z.dx, z.dy); if (z.e === 'fall') Fx.fall(z.el, z); if (z.e === 'stun') { Fx.fall(z.el, z); Fx.stars(z.el); } if (z.e === 'rise') Fx.rise(z.el, z); }
    const b = box.querySelector('.ball'); if (b && m.ball) { const [l, t, w, h] = m.ball, W2 = parseFloat(b.style.width), H2 = parseFloat(b.style.height), dx = (l + w / 2 - parseFloat(b.style.left) - W2 / 2) / W2, dy = (t + h / 2 - parseFloat(b.style.top) - H2 / 2) / H2; const carried = out.some(z => z.e === 'move' && z.d <= 2); if ((Math.abs(dx) > .7 || Math.abs(dy) > .7) && Math.abs(dx) < 5 && Math.abs(dy) < 7) { if (carried && Math.abs(w - W2) < .01) an(b, [{ transform: pct(dx, dy) }, { transform: pct(dx * .5, dy * .5 - .6), offset: .5 }, { transform: 'none' }], calm() ? 1 : 150); else { Fx.bounce(b, dx, dy); out.push({ e: 'ball', el: b }); } } } return out; }
};
window.Snd = Snd;
})();
