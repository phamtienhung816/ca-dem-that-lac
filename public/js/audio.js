/* Âm thanh tổng hợp bằng WebAudio, không dùng file ngoài. */
const Sound = (() => {
  let ac, master, amb, on = true, noiseBuf;
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = on ? .8 : 0; master.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    amb = ac.createGain(); amb.gain.value = 0; amb.connect(master);
    const rain = ac.createBufferSource(); rain.buffer = noiseBuf; rain.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 1400; lp.Q.value = .4;
    const g = ac.createGain(); g.gain.value = .11; rain.connect(lp).connect(g).connect(amb); rain.start();
    [[100, .022, 'sawtooth'], [200.6, .008, 'square'], [49, .05, 'sine']].forEach(([f, v, t]) => { const o = ac.createOscillator(), q = ac.createGain(), l = ac.createBiquadFilter(); o.type = t; o.frequency.value = f; q.gain.value = v; l.type = 'lowpass'; l.frequency.value = 420; o.connect(l).connect(q).connect(amb); o.start(); });
    amb.gain.linearRampToValueAtTime(1, ac.currentTime + 3);
  }
  function tone(f, t, v, type = 'sine', at = 0, to) {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + t);
    g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + t);
    o.connect(g).connect(master); o.start(s); o.stop(s + t + .05);
  }
  function hiss(t, v, f, type = 'lowpass', at = 0) {
    const n = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(), s = ac.currentTime + at;
    n.buffer = noiseBuf; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t);
    n.connect(l).connect(g).connect(master); n.start(s, Math.random()); n.stop(s + t);
  }
  const FX = {
    type: () => hiss(.025, .05, 2600, 'highpass'),
    paper: () => { hiss(.16, .16, 2400, 'highpass'); hiss(.12, .1, 3200, 'highpass', .09); },
    click: () => { hiss(.03, .3, 1800); tone(1900, .03, .06, 'square'); },
    stamp: () => { hiss(.12, .7, 300); tone(92, .2, .6, 'sine', 0, 45); },
    bell: () => [1, 2.01, 2.76, 4.1, 5.4].forEach((m, i) => tone(880 * m, 2.6 / (i + 1), .22 / (i + 1))),
    ring: () => { for (let i = 0; i < 14; i++) tone(i % 2 ? 480 : 620, .06, .16, 'triangle', i * .06); },
    good: () => { tone(523, .25, .1, 'triangle'); tone(784, .4, .1, 'triangle', .1); },
    bad: () => { tone(140, .9, .3, 'sawtooth', 0, 52); tone(148, .9, .24, 'sawtooth', 0, 49); hiss(.5, .2, 700); },
    scare: () => { // tiếng thét: nhiều giọng lệch nhau, trượt lên rồi vỡ, kèm cú dội trầm
      [430, 457, 611, 648, 905, 962].forEach((f, i) => { tone(f, .5, .13, 'sawtooth', 0, f * 1.7); tone(f * 1.7, .95, .12, 'sawtooth', .42, f * (.7 + i * .04)); });
      hiss(1.3, .9, 2300, 'bandpass'); hiss(.8, .6, 4200, 'highpass', .1); tone(62, 1.5, .8, 'sine', 0, 27); tone(41, 1.6, .6, 'triangle', .05, 24); },
    shriek: () => { [520, 551, 733].forEach(f => tone(f, .9, .07, 'sawtooth', 0, f * .35)); hiss(.9, .3, 1900, 'bandpass'); },
    crack: () => { for (let i = 0; i < 7; i++) { hiss(.03, .5, 1500 + Math.random() * 1800, 'bandpass', i * .09 + Math.random() * .05); } tone(70, .8, .25, 'sawtooth', 0, 48); },
    turn: () => { for (let i = 0; i < 12; i++) hiss(.035, .6, 1200 + Math.random() * 2200, 'bandpass', i * .07); [98, 104, 147].forEach(f => tone(f, 1.5, .16, 'sawtooth', 0, f * 3.4)); tone(44, 1.8, .6, 'sine', .3, 30); },
    radio: () => { hiss(.09, .22, 2400, 'bandpass'); tone(1320, .05, .05, 'square', .06); hiss(.12, .1, 3200, 'bandpass', .12); },
    knock3: () => [0, .19, .38].forEach(t => { hiss(.06, .9, 220, 'lowpass', t); tone(92, .12, .5, 'sine', t, 58); }),
    knock2: () => [0, .62].forEach(t => { hiss(.1, 1, 150, 'lowpass', t); tone(58, .3, .7, 'sine', t, 33); }),
    spark: () => { for (let i = 0; i < 6; i++) hiss(.02, .5, 4200 + Math.random() * 2500, 'highpass', i * .04); tone(120, .2, .15, 'sawtooth', 0, 60); },
    thud: () => { tone(70, .4, .8, 'sine', 0, 32); hiss(.18, .5, 300, 'lowpass'); },
    peek: () => { tone(1180, .14, .05, 'sawtooth', 0, 760); hiss(.16, .28, 3000, 'bandpass'); tone(48, .5, .4, 'sine', 0, 34); },
    breath: () => { hiss(1.3, .13, 700, 'bandpass'); hiss(1.5, .11, 520, 'bandpass', 1.4); tone(58, 2.4, .1, 'sine'); },
    shutter: () => { for (let i = 0; i < 11; i++) hiss(.07, .22, 900, 'bandpass', i * .06); hiss(.2, .6, 200, 'lowpass', .7); },
    lose: () => { tone(660, 1.4, .12, 'sine', 0, 110); tone(664, 1.4, .1, 'sine', .03, 108); },
    end: () => [262, 330, 392, 523].forEach((f, i) => tone(f, 2.6, .1, 'triangle', i * .32))
  };
  return {
    boot, play(k) { if (ac && on) try { FX[k](); } catch { } },
    set(v) { on = v; if (master) master.gain.linearRampToValueAtTime(v ? .8 : 0, ac.currentTime + .1); }, get on() { return on; }
  };
})();
