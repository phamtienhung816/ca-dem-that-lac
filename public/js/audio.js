/* Âm thanh và nhạc nền đều tự tổng hợp bằng WebAudio, không dùng file ngoài nên không vướng bản quyền. */
const Sound = (() => {
  let ac, master, amb, mus, hall, fxb, via = null, on = true, music = true, noiseBuf;
  function boot() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = on ? .8 : 0; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 12; lim.attack.value = .002; const post = ac.createGain(); post.gain.value = .52; master.connect(lim).connect(post).connect(ac.destination); // bộ nén tự nâng tiếng lên, nên hạ lại cho khỏi vỡ
    fxb = ac.createGain(); fxb.gain.value = 1.5; fxb.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    amb = ac.createGain(); amb.gain.value = 0; amb.connect(master);
    const rain = ac.createBufferSource(); rain.buffer = noiseBuf; rain.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 1400; lp.Q.value = .4;
    const g = ac.createGain(); g.gain.value = .11; rain.connect(lp).connect(g).connect(amb); rain.start();
    [[100, .022, 'sawtooth'], [200.6, .008, 'square'], [49, .05, 'sine']].forEach(([f, v, t]) => { const o = ac.createOscillator(), q = ac.createGain(), l = ac.createBiquadFilter(); o.type = t; o.frequency.value = f; q.gain.value = v; l.type = 'lowpass'; l.frequency.value = 420; o.connect(l).connect(q).connect(amb); o.start(); });
    amb.gain.linearRampToValueAtTime(1, ac.currentTime + 3); band();
  }
  function tone(f, t, v, type = 'sine', at = 0, to) {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at;
    o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + t);
    g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + t);
    o.connect(g).connect(fxb); o.start(s); o.stop(s + t + .05);
  }
  function hiss(t, v, f, type = 'lowpass', at = 0) {
    const n = ac.createBufferSource(), g = ac.createGain(), l = ac.createBiquadFilter(), s = ac.currentTime + at;
    n.buffer = noiseBuf; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.0001, s + t);
    n.connect(l).connect(g).connect(fxb); n.start(s, Math.random()); n.stop(s + t);
  }
  /* ---------- nhạc nền ----------
     bìa: hộp nhạc lên dây cót chơi một điệu ru giọng rê thứ, chậm dần rồi đứt; dưới là tiếng nền trầm và dàn dây lệch nửa cung.
     ca trực: không có giai điệu, chỉ có nền trầm, vài nốt đàn rời và tiếng động xa; càng quên nhiều tim càng đập nhanh.
     Không dùng tiếng gõ hay tiếng chuông trong nhạc, vì trong ca đó là tín hiệu thật. */
  const hz = n => 440 * 2 ** ((n - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  // mỗi ô nhịp ba phách: [phách, nốt]
  const TUNE = [[[0, 74], [1, 77], [2, 81]], [[0, 80]], [[0, 81], [1, 77], [2, 74]], [[0, 73]], [[0, 74], [1, 77], [2, 81]], [[0, 82], [2, 81]], [[0, 79], [1, 76], [2, 73]], [[0, 74]],
    [[0, 77], [1, 81], [2, 86]], [[0, 85]], [[0, 82], [1, 79], [2, 76]], [[0, 77]], [[0, 81], [1, 80], [2, 81]], [[0, 77], [2, 76]], [[0, 73], [1, 76], [2, 70]], [[0, 74]]];
  const BASS = [50, 0, 45, 0, 50, 0, 45, 0, 53, 0, 55, 0, 45, 0, 45, 0], REST = 5;
  let pads = {}, scene = '', fear = 0, tm = 0, at = { box: 0, str: 0, low: 0, far: 0, beat: 0 }, bar = 0;
  function out(node, v, wet, pan = 0) { // ra loa khô một phần, phần còn lại vào tiếng vang
    const g = ac.createGain(), w = ac.createGain(); g.gain.value = v; w.gain.value = wet; let n = node; if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(g); if (via) { g.connect(via); return g; } g.connect(mus); g.connect(w).connect(hall); return g;
  }
  function band() {
    mus = ac.createGain(); mus.gain.value = 0; mus.connect(master); hall = ac.createConvolver(); const len = Math.floor(ac.sampleRate * 3.6), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { const k = i / len; y += ((Math.random() * 2 - 1) - y) * (.62 - k * .5); d[i] = y * (1 - k) ** 3.2; } } hall.buffer = ir; hall.connect(mus);
    const pad = (notes, v, cut) => { // tiếng nền: răng cưa lệch nhau qua bộ lọc thở chậm
      const g = ac.createGain(), f = ac.createBiquadFilter(), l = ac.createOscillator(), a = ac.createGain(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 3; l.frequency.value = .06; a.gain.value = cut * .45; l.connect(a).connect(f.frequency); l.start();
      notes.forEach(([h, k, t]) => { const o = ac.createOscillator(), q = ac.createGain(); o.type = t || 'sawtooth'; o.frequency.value = h; q.gain.value = k; o.connect(q).connect(f); o.start(); }); f.connect(g); out(g, v, .5); return g.gain;
    };
    pads = { title: pad([[73.4, .3], [73.9, .3], [110.3, .3], [146.8, .3], [147.9, .26], [220.6, .16], [36.7, .1, 'sine']], .3, 620), shift: pad([[69.3, .3], [69.9, .28], [98, .28], [138.6, .28], [139.7, .24], [196, .14], [34.6, .1, 'sine']], .26, 520), dread: pad([[554, .1], [587, .1], [622, .1], [880, .05]], .2, 1500) };
    clearInterval(tm); tm = setInterval(plan, 180); level(); set2();
  }
  // một nốt hộp nhạc: âm chính và hai bồi âm lệch, tắt nhanh
  function box(n, t, v) { const f = hz(n) * 2 ** (rnd(-13, 9) / 1200), p = rnd(-.35, .35); [[1, 1, 1.9], [3.01, .34, .8], [5.43, .16, .35]].forEach(([m, k, d]) => note(f * m, t, d, v * k, 'sine', .75, p, .003)); }
  function note(f, t, d, v, type, wet, pan, a = .01, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.linearRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, (d - a) / 4.5); o.connect(g); out(g, 1, wet, pan); o.start(t); o.stop(t + d + .1);
  }
  function swell(t, notes, d, v) { // dàn dây: rít lên rồi lịm, trượt cao dần
    const g = ac.createGain(), f = ac.createBiquadFilter(), tr = ac.createOscillator(), td = ac.createGain(); f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1700, t + d * .55); f.frequency.linearRampToValueAtTime(600, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .55); g.gain.linearRampToValueAtTime(0, t + d); tr.frequency.value = 5.6; td.gain.value = v * .3; tr.connect(td).connect(g.gain); tr.start(t); tr.stop(t + d);
    notes.forEach(n => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(n), t); o.frequency.linearRampToValueAtTime(hz(n + .8), t + d); o.connect(f); o.start(t); o.stop(t + d); }); f.connect(g); out(g, 1, .8, rnd(-.5, .5));
  }
  function gust(t, d, v, a, b, q, pan = rnd(-.7, .7)) { // luồng ồn lọc hẹp: gió, tiếng rên của cửa, hơi thở
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + d * .6); f.frequency.linearRampToValueAtTime(a * .9, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .45); g.gain.linearRampToValueAtTime(0, t + d); n.connect(f).connect(g); out(g, 1, .7, pan); n.start(t, Math.random()); n.stop(t + d);
  }
  function whisper(t, v = .5) { const p = rnd(-.8, .8); for (let i = 0, x = t; i < 9; i++) { const d = rnd(.07, .2); [[any([500, 700, 900]), 6], [any([1500, 1900, 2300]), 9], [3300, 7]].forEach(([f, q]) => gust(x, d, v, f, f * rnd(.85, 1.2), q, p)); x += d + rnd(.02, .09); } }
  const FAR = [t => gust(t, rnd(5, 8), .16, 260, 520, 5), t => { gust(t, 1.6, .3, 380, 760, 28); gust(t + 1.1, 1.3, .24, 640, 420, 30); }, t => { for (let i = 0; i < 3; i++) note(rnd(900, 1300), t + i * rnd(.7, 1.3), .16, .07, 'sine', .9, .5, .002, rnd(1500, 2100)); }, t => whisper(t, .22), t => { note(98, t, 3.4, .12, 'sawtooth', .9, -.6, .5, 92); note(123, t, 3.4, .08, 'sawtooth', .9, -.6, .5, 116); }];
  function plan() { // xếp trước khoảng một giây
    const now = ac.currentTime, end = now + 1; if (ac.state !== 'running' || !on) return; for (const k in at) if (at[k] < now) at[k] = now + { box: 1.6, str: rnd(9, 15), low: rnd(2, 5), far: rnd(6, 12), beat: .4 }[k];
    if (scene === 'title') while (at.box < end) {
      const k = bar % (TUNE.length + REST), slow = .56 + (k > 11 ? (k - 11) * .07 : 0); if (k < TUNE.length) { TUNE[k].forEach(([b, n]) => { if (k < 2 || Math.random() > .06) box(n, at.box + b * slow + rnd(0, .018), .21); }); if (BASS[k]) note(hz(BASS[k]), at.box, 3, .13, 'triangle', .6, 0, .01); }
      bar++; at.box += 3 * slow;
    }
    if (at.str < end) { if (scene) swell(at.str, scene === 'shift' ? [61, 62, 67] : [62, 63, 69, 70], rnd(7, 10), scene === 'calm' ? .07 : .13); at.str += rnd(19, 31) - fear * 9; }
    if (at.low < end) { if (scene === 'shift' || scene === 'calm') { const n = any([37, 38, 43, 44, 49]); note(hz(n + 12), at.low, 5, .2, 'triangle', .9, rnd(-.3, .3), .008); note(hz(n + 12) * 2.01, at.low, 2.4, .08, 'sine', .9, 0, .004); } else { note(62, at.low, 2.6, .16, 'sine', .8, 0, .02, 34); note(124, at.low, 1.6, .08, 'triangle', .8, 0, .02, 70); }; at.low += rnd(6, 11); }
    if (at.far < end) { if (scene) any(FAR)(at.far); at.far += rnd(10, 22) - fear * 5; }
    if (scene === 'shift' && fear > .3) while (at.beat < end) { note(84, at.beat, .22, .16 + fear * .2, 'triangle', .15, 0, .01, 46); note(72, at.beat + .24, .24, .11 + fear * .15, 'triangle', .15, 0, .01, 40); at.beat += 1.5 - fear * .8; }
  }
  const slide = (p, v, s) => { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, s); };
  function level() { if (!ac || !pads.title) return; slide(pads.title, scene === 'title' ? 1 : scene === 'calm' ? .7 : 0, 1.2); slide(pads.shift, scene === 'shift' ? 1 : 0, 1.2); slide(pads.dread, scene === 'shift' && fear > .9 ? 1 : 0, fear > .9 ? .25 : .8); }
  const set2 = () => { if (mus) slide(mus.gain, !music || document.hidden ? 0 : scene === 'title' ? 1.35 : 1.1, document.hidden ? .1 : .5); if (amb) slide(amb.gain, document.hidden ? 0 : scene === 'shift' ? 1 : .45, .3); };
  document.addEventListener('visibilitychange', set2);

  // tiếng gầm: ba dây thanh lệch nhau bị ngắt quãng theo nhịp cổ họng, qua hai khoang miệng đang há dần, kèm hơi ướt
  function growl(d = 1.9, v = 1) {
    const t = ac.currentTime + .01, throat = ac.createGain(), rasp = ac.createOscillator(), depth = ac.createGain(), all = ac.createGain();
    rasp.type = 'triangle'; rasp.frequency.setValueAtTime(31, t); rasp.frequency.linearRampToValueAtTime(19, t + d); throat.gain.value = .5; depth.gain.value = .5; rasp.connect(depth).connect(throat.gain); rasp.start(t); rasp.stop(t + d);
    [[58, 74, 41], [61.5, 79, 43], [116, 151, 80]].forEach(([a, b, c], i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(b, t + d * .35); o.frequency.exponentialRampToValueAtTime(c, t + d); g.gain.value = i > 1 ? .3 : .5; o.connect(g).connect(throat); o.start(t); o.stop(t + d); });
    const n = ac.createBufferSource(), wet = ac.createGain(); n.buffer = noiseBuf; n.loop = true; wet.gain.value = .5; n.connect(wet).connect(throat); n.start(t, Math.random()); n.stop(t + d);
    [[210, 520, 5, 1.5], [820, 1500, 6, .8], [90, 70, 1, 1.1]].forEach(([a, b, q, k]) => { const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + d * .4); f.frequency.linearRampToValueAtTime(a, t + d); g.gain.value = k; throat.connect(f).connect(g).connect(all); });
    all.gain.setValueAtTime(0, t); all.gain.linearRampToValueAtTime(v, t + .16); all.gain.setValueAtTime(v, t + d * .55); all.gain.linearRampToValueAtTime(0, t + d); all.connect(fxb);
  }
  // tắt nhạc và tiếng mưa trong chớp mắt để cú thét nghe như nổ sát tai
  function duck(s) { for (const g of [amb, mus]) { if (!g) continue; const p = g.gain, v = p.value; p.cancelScheduledValues(ac.currentTime); p.setValueAtTime(.0001, ac.currentTime); p.setTargetAtTime(v, ac.currentTime + s, 1.2); } setTimeout(set2, s * 1000 + 3500); }
  // tiếng thét: chùm giọng cao trượt lên rồi vỡ, bị cắt 70 lần mỗi giây nên nghe rát và gai người
  function scream(d = 1.2, v = 1, h = 1) {
    const t = ac.currentTime + .005, cut = ac.createGain(), saw = ac.createOscillator(), dep = ac.createGain(), all = ac.createGain(); cut.gain.value = .55; dep.gain.value = .45; saw.type = 'square'; saw.frequency.setValueAtTime(74, t); saw.frequency.linearRampToValueAtTime(48, t + d); saw.connect(dep).connect(cut.gain); saw.start(t); saw.stop(t + d);
    [560, 593, 841, 902, 1260, 1337].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * .8 * h, t); o.frequency.exponentialRampToValueAtTime(f * 1.75 * h, t + d * .22); o.frequency.exponentialRampToValueAtTime(f * (.62 + i * .05) * h, t + d); g.gain.value = .2; o.connect(g).connect(cut); o.start(t); o.stop(t + d); });
    const n = ac.createBufferSource(), ng = ac.createGain(); n.buffer = noiseBuf; n.loop = true; ng.gain.value = .5; n.connect(ng).connect(cut); n.start(t, Math.random()); n.stop(t + d);
    [[1150, 3, 1.3], [2700, 4, 1.1], [500, 1.5, .6]].forEach(([f, q, k]) => { const b = ac.createBiquadFilter(), g = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = k; cut.connect(b).connect(g).connect(all); });
    all.gain.setValueAtTime(v, t); all.gain.setValueAtTime(v, t + d * .5); all.gain.linearRampToValueAtTime(0, t + d); all.connect(fxb);
  }
  const FX = {
    hover: () => { tone(1240, .07, .06, 'sine'); hiss(.04, .1, 3400, 'highpass'); },
    pick: () => { hiss(.05, .4, 900); tone(147, 1.1, .2, 'triangle'); tone(155.6, 1.1, .11, 'triangle', .02); tone(55, .7, .4, 'sine', 0, 36); },
    steps: () => { for (let i = 0; i < 4; i++) { hiss(.09, .5 + i * .14, 480, 'lowpass', i * .21); hiss(.035, .22 + i * .06, 2600, 'bandpass', i * .21 + .02); } },
    // một bước chân trên nền xi măng: gót rồi mũi, mỗi bước hơi khác
    foot: () => { const k = rnd(.85, 1.15); hiss(.07, .26 * k, 420 * k); hiss(.03, .1 * k, 2300 * k, 'bandpass', .012); tone(78 * k, .07, .13, 'sine', 0, 46); hiss(.05, .09 * k, 900 * k, 'bandpass', .085); },
    lift: () => { hiss(.17, .2, 1500, 'bandpass'); hiss(.1, .16, 2900, 'bandpass', .07); tone(205, .09, .05, 'triangle', .02, 300); }, // tay ôm, đồ rời mặt gỗ
    put: () => { hiss(.08, .5, 340); tone(118, .14, .34, 'sine', 0, 62); hiss(.03, .16, 1900, 'bandpass', .01); hiss(.06, .13, 520, 'lowpass', .1); },
    hatch: () => { for (let i = 0; i < 8; i++) hiss(.075, .1 + i * .018, 760 + i * 95, 'bandpass', i * .042); hiss(.34, .12, 2700, 'bandpass'); hiss(.07, .7, 420, 'lowpass', .36); tone(134, .13, .3, 'triangle', .36, 74); hiss(.03, .22, 2400, 'bandpass', .4); },
    // bảng lật chữ: loạt lá thép rơi dày rồi thưa dần
    board: () => { let t = 0; for (let i = 0; i < 26; i++) { const k = rnd(.7, 1.2); hiss(.022, .24 * k, 2100 * k, 'bandpass', t); hiss(.03, .15 * k, 620 * k, 'bandpass', t + .004); t += .019 + i * i * .00013 + rnd(0, .012); } hiss(.05, .3, 900, 'bandpass', t); },
    growl: () => { growl(); tone(39, 1.7, .5, 'sine', .05, 26); hiss(.8, .12, 520, 'bandpass', 1.2); },
    drag: () => { for (let i = 0; i < 3; i++) { hiss(.38, .5 + i * .1, 620, 'bandpass', i * .42); hiss(.08, .7, 300, 'lowpass', i * .42 + .3); } },
    lamp: () => { hiss(.02, .5, 2600, 'highpass'); tone(2300, .03, .06, 'square'); tone(100, 1.6, .05, 'sawtooth', .04); },
    zoom: () => { tone(420, .5, .05, 'sawtooth', 0, 980); hiss(.5, .14, 2600, 'bandpass'); hiss(.03, .4, 3200, 'highpass', .5); },
    batt: () => { hiss(.03, .4, 2400, 'bandpass'); tone(520, .07, .12, 'square', .05); tone(780, .12, .1, 'square', .12); },
    whisper: () => { via = fxb; whisper(ac.currentTime + .02, 1.1); via = null; }, // không đi qua nhạc nền, nên tắt nhạc vẫn nghe
    thunder: () => { hiss(.12, .5, 1800, 'bandpass'); hiss(2.6, .8, 240, 'lowpass', .1); hiss(3.4, .5, 130, 'lowpass', .5); tone(48, 2.4, .35, 'sine', .1, 28); },
    tick: () => { hiss(.02, .35, 2800, 'bandpass'); tone(1500, .02, .05, 'square'); },
    win: () => [294, 349, 440, 587].forEach((f, i) => { tone(f, 1.8, .1, 'triangle', i * .16); tone(f * 3.01, .5, .02, 'sine', i * .16); }),
    fail: () => { [220, 207.6, 155.6].forEach((f, i) => tone(f, 2.2, .13, 'triangle', i * .3, f * .94)); hiss(2.4, .16, 400, 'bandpass', .3); },
    type: () => hiss(.025, .05, 2600, 'highpass'),
    paper: () => { hiss(.16, .16, 2400, 'highpass'); hiss(.12, .1, 3200, 'highpass', .09); },
    click: () => { hiss(.03, .3, 1800); tone(1900, .03, .06, 'square'); },
    stamp: () => { hiss(.12, .7, 300); tone(92, .2, .6, 'sine', 0, 45); },
    bell: () => [1, 2.01, 2.76, 4.1, 5.4].forEach((m, i) => tone(880 * m, 2.6 / (i + 1), .22 / (i + 1))),
    ring: () => { for (let i = 0; i < 14; i++) tone(i % 2 ? 480 : 620, .06, .16, 'triangle', i * .06); },
    good: () => { tone(523, .25, .1, 'triangle'); tone(784, .4, .1, 'triangle', .1); },
    bad: () => { tone(140, .9, .3, 'sawtooth', 0, 52); tone(148, .9, .24, 'sawtooth', 0, 49); hiss(.5, .2, 700); },
    scare: () => { duck(1.6); scream(1.45, 1.25); hiss(.09, 1.6, 900, 'lowpass'); hiss(1.1, .8, 2300, 'bandpass'); tone(62, 1.5, 1, 'sine', 0, 27); tone(41, 1.6, .7, 'triangle', .05, 24); },
    // hù bất chợt: im bặt rồi thét ngay, ngắn và gắt hơn
    boo: () => { duck(1.3); scream(.85, 1.5); hiss(.06, 2, 1400, 'lowpass'); hiss(.6, 1, 2800, 'bandpass'); tone(74, 1.1, 1.1, 'sine', 0, 24); tone(52, 1.2, .8, 'square', 0, 22); },
    boo2: () => { duck(1.5); growl(1.15, 2.2); scream(.95, 1, .42); hiss(.08, 2, 700, 'lowpass'); tone(48, 1.3, 1.2, 'sine', 0, 20); },
    boo3: () => { duck(1.3); scream(.6, 1.2, 1.65); scream(.9, .7, .9); [1870, 1985, 2230].forEach(f => tone(f, .7, .07, 'sawtooth', 0, f * .6)); hiss(.05, 2, 2200, 'bandpass'); tone(88, .9, 1, 'sine', 0, 26); },
    cut: () => { duck(3.2); hiss(.05, .9, 1600, 'bandpass'); tone(120, .5, .3, 'sawtooth', 0, 30); tone(38, 2.6, .5, 'sine', .3, 30); gust(ac.currentTime + .5, 2.2, .3, 300, 700, 14, 0); },
    zap: () => { for (let i = 0; i < 5; i++) hiss(.025, .8, 3600 + Math.random() * 2500, 'highpass', i * .03); [311, 329, 466].forEach(f => tone(f, .4, .12, 'sawtooth', 0, f * 1.06)); tone(55, .4, .7, 'sine', 0, 32); },
    slam: () => { hiss(.05, 1.5, 700, 'lowpass'); hiss(.3, .8, 240, 'lowpass', .02); tone(66, .5, 1, 'sine', 0, 28); tone(210, .09, .3, 'square', 0, 90); },
    behind: () => { via = fxb; whisper(ac.currentTime + .1, 1.4); via = null; hiss(1.4, .16, 620, 'bandpass', .5); [0, .55].forEach(t => { hiss(.1, .5, 300, 'lowpass', t); tone(64, .12, .25, 'sine', t, 40); }); },
    cat: () => { hiss(1.1, .5, 5200, 'highpass'); hiss(.9, .35, 3000, 'bandpass', .05); growl(1.4, .55); tone(340, .9, .1, 'sawtooth', .1, 210); },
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
    boot, play(k) { // lần chạm đầu tiên loa còn đang thức dậy thì đợi một nhịp, không dồn tiếng lại
      if (!ac || !on) return; const go = () => { try { FX[k](); } catch { } }; if (ac.state === 'running') go(); else if (navigator.userActivation?.isActive) ac.resume().then(go, () => { });
    },
    // thử phát ngay khi mở trang: true nếu trình duyệt cho phép, false nếu còn đợi người chơi chạm
    async auto() { boot(); for (let i = 0; i < 6 && ac?.state !== 'running'; i++) await new Promise(r => setTimeout(r, 50)); return ac?.state === 'running'; },
    scene(k) { if (scene === k) return; scene = k; if (k !== 'shift') fear = 0; if (k === 'title') { bar = 0; at.box = 0; } level(); set2(); },
    fear(v) { fear = v; level(); }, music(v) { music = v; set2(); },
    set(v) { on = v; if (master) master.gain.linearRampToValueAtTime(v ? .8 : 0, ac.currentTime + .1); }, get on() { return on; }
  };
})();
