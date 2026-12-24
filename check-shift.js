// Kiểm tra ca trực: tiền, pin, khách thêm, ví, và ước lượng xem mỗi đêm có đủ giờ, đủ pin không.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = name => fs.readFileSync(path.join(__dirname, 'public/js', name + '.js'), 'utf8');
const { Story, Shift } = new Function('window', src('art') + '\n' + src('story') + '\n' + src('shift') + '\nreturn { Story, Shift: window.Shift };')({});
const run = (night, duo = false) => ({
  night, duo, shift: Shift.start(night, duo), i: 0, batt: Shift.power(night, duo, {}), full: Shift.power(night, duo, {})
});
const seeded = seed => () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);

/* ---------- luồng ca trực ---------- */
for (let k = 1; k <= Story.NIGHTS.length; k++) {
  const n = Story.NIGHTS[k - 1];
  const r = run(k);
  assert.ok(r.batt <= 5);
  assert.ok(run(k, true).shift.ms > r.shift.ms);
  // Khách trong truyện giữ nguyên thứ tự, kể cả khi đã hết giờ.
  const late = run(k);
  Shift.tick(late, 1000000);
  for (let i = 0; i < n.q.length; i++) {
    late.i = i; Shift.enter(late);
    assert.equal(Shift.queue(late)[i], n.q[i]);
  }
  late.i++;
  assert.equal(Shift.queue(late)[late.i], undefined);
  assert.equal(Shift.record(late, true), ' · Đã chốt doanh thu');
  assert.equal(late.shift.earned, 0);
  assert.equal(Shift.lost(late), k !== 7);

  // Nhận thêm nhiều khách rồi tự chốt sổ.
  r.i = n.q.length - 1;
  for (let i = 0; i < 24; i++) {
    Shift.enter(r);
    assert.equal(Shift.queue(r)[r.i++].type, 'offer');
    Shift.enter(r);
    assert.equal(Shift.queue(r)[r.i++].extra, true);
  }
  r.shift.closeAt = ++r.i;
  assert.equal(Shift.queue(r)[r.i], n.q.at(-1));
  r.i++;
  assert.equal(Shift.queue(r)[r.i], undefined);

  // Còn vài giây thì quầy tự đóng, không mời một khách chắc chắn không kịp.
  for (const [ms, type] of [[15000, 'offer'], [14999, n.q.at(-1).type], [0, n.q.at(-1).type]]) {
    const end = run(k);
    end.i = n.q.length - 1; end.shift.ms = ms;
    Shift.enter(end);
    assert.equal(Shift.queue(end)[end.i].type, type);
  }

  // Lưu, tải lại, rồi hết giờ giữa lúc có khách thêm.
  const done = run(k);
  done.i = n.q.length;
  Shift.tick(done, 1000000);
  const resumed = JSON.parse(JSON.stringify(done));
  Shift.resume(resumed);
  Shift.enter(resumed);
  assert.ok(Shift.queue(resumed)[resumed.i].extra);
  resumed.i++;
  Shift.enter(resumed);
  assert.equal(Shift.queue(resumed)[resumed.i], n.q.at(-1));
  const old = { night: k, i: n.q.length - 1 };
  Shift.resume(old);
  assert.equal(Shift.queue(old)[old.i], n.q.at(-1));

  // Hai ghế ra cùng một khách dù pin khác nhau, và khách chỉ mang dấu hiệu đã học.
  const a = run(k, true), b = run(k, true), dead = run(k);
  b.batt = dead.batt = 0;
  const rng1 = seeded(k), rng2 = seeded(k), rng3 = seeded(k + 50);
  let hidden = 0;
  const mix = { give: 0, refuse: 0, bell: 0 };
  for (let i = 0; i < 1000; i++) {
    a.i = b.i = n.q.length + i * 2;
    const c = Shift.visitor(a, rng1), needsLamp = !!(c.noShadow || c.glow);
    assert.deepEqual(c, Shift.visitor(b, rng2));
    if (needsLamp && c.sol !== 'give') { hidden++; assert.equal(i % 3, 0); }
    const plain = Shift.visitor(dead, rng3);
    assert.ok(!plain.noShadow && !plain.glow);
    assert.ok(!c.sign && c.tk.date > 0 && c.tk.date <= n.date && c.tk.date === c.bk.date);
    const over = n.date - c.tk.date > 7;
    for (const [flag, rule] of [[c.noShadow, n.rules.includes(18) ? 18 : 2], [c.fingers > 5, 5], [c.glow, 9], [c.red, 7], [c.pay, 8], [over, 'p2']]) {
      if (flag) assert.ok(n.rules.includes(rule));
    }
    const mismatch = ['no', 'name', 'item'].some(key => c.tk[key] !== c.bk[key]);
    // Tính lại đáp án từ chính các dòng nội quy của đêm đó, không nhìn vào twist.
    const has = q => n.rules.includes(q), plainBell = c.fingers > 5 || c.glow, age = n.date - c.tk.date;
    const acc = [].concat(c.look.acc || []), sum = [...c.tk.no].reduce((t, d) => t + +d, 0), loud = ['radio', 'clock', 'tape', 'jar'].includes(c.tk.item);
    const swap = d => !has(35) || d === 'give' ? d : d === 'bell' ? 'refuse' : 'bell';
    const decision = swap(plainBell || c.noShadow && !has(18) || c.tears && has(14) || acc.includes('nonla') && has(22) || c.look.cloth === 'rain' && has(24) || has(30) && !age ? 'bell' :
      c.noShadow ? 'give' :
      over || c.red || c.pay || has(16) && age > 3 || has(12) && +c.tk.no % 2 === 0 || has(26) && sum > 15 || has(28) && loud || has(32) && (i + 1) % 3 === 0 ? 'refuse' :
      mismatch !== has(20) ? 'refuse' : 'give');
    assert.equal(c.sol, decision, `Đêm ${k}: ${c.why}`);
    assert.ok(c.why.length > 5 && !/undefined|\.\.|: \.|,,/.test(c.why), c.why);
    mix[c.sol]++;
  }
  // Không đêm nào được phép qua bằng cách bấm mãi một nút.
  if (k > 7) assert.ok(Math.max(...Object.values(mix)) <= 620 && Math.min(...Object.values(mix)) >= 120, `Đêm ${k} lệch: ${JSON.stringify(mix)}`);
  if (process.env.THU) console.log(k, JSON.stringify(mix));
  assert.equal(hidden > 0, n.rules.includes(2) || n.rules.includes(9));
}

/* ---------- tiền và pin thưởng ---------- */
const worker = run(1);
worker.batt = 0;
Shift.record(worker, false, false);
assert.equal(worker.shift.earned, 0);
Shift.record(worker, false, true);
assert.equal(worker.shift.earned, 5000);
Shift.record(worker, true, false, true);
Shift.record(worker, true, false, true);
assert.equal(Shift.bonus(worker), 0);
Shift.record(worker, true, false, true);
assert.equal(worker.batt, 1);
assert.equal(Shift.bonus(worker), 0);
Shift.record(worker, true);
assert.equal(Shift.bonus(worker), 20000);
assert.ok(Shift.prompt(worker).includes(Shift.currency(25000)));
assert.ok(Shift.report(worker).includes(Shift.currency(20000)));
assert.ok(!Shift.report(worker, true).includes(Shift.currency(20000)));
assert.ok(Shift.passed(worker) && !Shift.lost(worker));
Shift.record(worker, false, false); // sai thì bị phạt
assert.equal(worker.shift.earned, 35000);
Shift.record(worker, true);
for (let i = 0; i < 3; i++) Shift.record(worker, true, false, true);
assert.equal(Shift.bonus(worker), 30000);
const save = { wallet: 10000 };
assert.deepEqual(Shift.pay(save, worker), { earned: 75000, bonus: 30000 });
assert.equal(save.wallet, 40000);
assert.equal(save.earned, 40000);
assert.equal(Shift.power(2, false, { nf: { 1: { reserve: 1 } } }), Shift.power(2, false, {}) + 1);
// Đồ mua ở tạp hoá chỉ có tác dụng khi trực một mình.
const kit = { shop: { cell: [1, 0, 0], watch: [1, 0, 0], charm: [1, 0, 0] } };
assert.equal(Shift.power(3, false, kit), Shift.power(3, false, {}) + 1);
assert.equal(Shift.power(3, true, kit), Shift.power(3, true, {}));
assert.equal(Shift.start(3, false, kit).ms, Shift.start(3, false).ms + 20000);
assert.equal(Shift.start(3, true, kit).ms, Shift.start(3, true).ms);
assert.equal(Shift.mind(3, false, kit), 4);
assert.equal(Shift.mind(3, true, kit), 3);
const endless = run(0);
for (let i = 0; i < 5; i++) Shift.record(endless, true);
assert.equal(Shift.bonus(endless), 20000);

/* ---------- hạn chờ trong ca vô tận ---------- */
for (let i = 0; i <= 200; i++) {
  assert.equal(Shift.patience(i, false, false), Math.max(13, 34 - i * .7));
  assert.equal(Shift.patience(i, true, false), Math.max(26, 60 - i));
  for (const duo of [false, true]) {
    assert.ok(Shift.patience(i, duo, true) >= Shift.patience(i, duo, false) + 7);
    assert.ok(Shift.patience(i + 1, duo, true) <= Shift.patience(i, duo, true));
  }
}

/* ---------- đủ giờ, đủ pin ----------
   Số giây cho từng việc, đo theo bản 3D. careful: người chơi kỹ, đọc hết lời, hỏi một câu.
   sharp: người đã thuộc bài. come tính cả lúc khách đi vào, trip là đi lấy đồ rồi quay lại. */
const PACE = {
  careful: { come: 2.5, read: 17, docs: 6.5, look: 2, ask: 1.5, lamp: 3.5, trip: night => [11, 9][night - 1] ?? 7, act: 2, recall: 1.5 },
  sharp: { come: 2.5, read: 60, docs: 3.5, look: 1, ask: 0, lamp: 3, trip: () => 5, act: 1.5, recall: 0 }
};
const matches = c => ['no', 'name', 'item'].every(k => c.tk[k] === c.bk[k]);
// Khách không lộ gì nếu chưa soi đèn, kể cả khách có thẻ đỏ vì thẻ nằm ở kệ sau lưng.
const unclear = (c, date) => matches(c) && date - c.tk.date <= 7 && !c.pay && !(c.fingers > 5);
const lampOnly = c => (c.noShadow || c.glow) && !(c.fingers > 5);
function need(c, night, p) {
  const n = Story.NIGHTS[night - 1], doubt = unclear(c, n.date);
  return p.come + c.line.length / p.read + p.docs + p.look + p.act + p.recall +
    (p.ask && c.ask ? p.ask + c.ask[0][1].length / p.read : 0) +
    (doubt && n.rules.includes(2) ? p.lamp : 0) +
    (c.sol === 'give' || c.red && doubt ? p.trip(night) : 0);
}
const newRules = night => Story.NIGHTS[night - 1].rules.filter(k => night === 1 || !Story.NIGHTS[night - 2].rules.includes(k));
const reading = (night, p) => 3 + newRules(night).reduce((t, k) => t + Story.RULES[k].t.length, night === 1 ? 200 : 0) / p.read;
const guests = night => Story.NIGHTS[night - 1].q.filter(e => e.type === 'c');
const story = (night, p) => reading(night, p) + guests(night).reduce((t, c) => t + need(c, night, p), 0);
function extraNeed(night, p) {
  const r = run(night), random = seeded(night * 77);
  let t = 0;
  for (let i = 0; i < 600; i++) t += need(Shift.visitor(r, random), night, p);
  return t / 600;
}

// Chơi thử cả đêm bằng đúng các hàm của game. Trả về đã qua đêm chưa: đủ chỉ tiêu và chưa quên hết.
function play(night, p, skill, slow, random) {
  const r = run(night);
  let mem = Shift.mind(night, false, {});
  Shift.tick(r, reading(night, p) * slow * 1000);
  for (; ; r.i++) {
    Shift.enter(r);
    const e = Shift.queue(r)[r.i];
    if (Shift.lost(r)) return false;
    if (!e || e.type === 'offer' && Shift.met(r)) return Shift.met(r);
    if (e.type !== 'c') continue;
    const c = e.extra ? Shift.visitor(r, random) : e;
    Shift.tick(r, need(c, night, p) * slow * (.8 + random() * .4) * 1000);
    const right = r.shift.ms > 0 && random() < skill;
    if (!right && !--mem) return false;
    Shift.record(r, right, false, e.extra);
  }
}
const chance = (night, p, skill, slow) => {
  const random = seeded(night * 991);
  let won = 0;
  for (let i = 0; i < 800; i++) won += play(night, p, skill, slow, random);
  return won / 800;
};
// Ba kiểu người: chơi ẩu, làm kỹ mà mới gặp đêm này lần đầu, và đã nắm chắc luật sau một hai lần trượt.
const LEARNT = Object.fromEntries(Object.entries(PACE.careful).map(([k, v]) => {
  const w = PACE.sharp[k];
  return [k, typeof v === 'function' ? n => (v(n) + w(n)) / 2 : k === 'read' ? 26 : (v + w) / 2];
}));

const table = [];
for (let k = 1; k <= Story.NIGHTS.length; k++) {
  const n = Story.NIGHTS[k - 1], list = guests(k), time = Shift.start(k).ms / 1000, charges = Shift.power(k, false, {});
  const careful = story(k, PACE.careful);

  // Đủ pin cho khách phải soi mới biết, thêm hai lần soi khách thường và một lần soi chữ khi có quy tắc giả mới.
  const hidden = list.filter(lampOnly).length, doubts = list.filter(c => unclear(c, n.date)).length;
  const fakes = n.strike && newRules(k).some(key => Story.RULES[key].fake) ? 1 : 0;
  assert.ok(charges >= hidden + Math.min(2, doubts - hidden) + (doubts > 1 ? fakes : 0), 'Thiếu pin đêm ' + k);
  // Ca đôi: khách trong truyện đổi ghế sau hai người, mỗi ghế phải soi đủ khách của mình bằng pin ban đầu.
  if (k <= 7) for (const host of [0, 1]) {
    const mine = list.filter((c, i) => lampOnly(c) && (Math.floor(i / 2) % 2 === host) === !!c.glow).length;
    assert.ok(Shift.power(k, true, {}) > mine, 'Thiếu pin ca đôi đêm ' + k);
  }

  const weak = chance(k, PACE.careful, .7, 1.2), first = chance(k, PACE.careful, .88, 1), learnt = chance(k, LEARNT, .96, 1);
  table.push({
    'Đêm': k, 'Giờ': time, 'Chỉ tiêu': Shift.goal(k) / 1000 + 'k', 'Pin': charges, 'Được sai': Shift.mind(k, false, {}) - 1, 'Khách sẵn': list.length,
    'Cần (kỹ)': Math.round(careful), 'Chơi ẩu': Math.round(weak * 100) + '%', 'Lần đầu': Math.round(first * 100) + '%', 'Nắm luật': Math.round(learnt * 100) + '%'
  });
  if (k === 7) { assert.ok(time <= 90, 'Đêm 7 phải ngắn'); continue; } // đêm kết truyện, không xét chỉ tiêu
  if (process.env.THU) continue;
  assert.ok(weak <= .25, 'Đêm ' + k + ' chơi ẩu vẫn qua');
  assert.ok(first >= (k === 1 ? .5 : .25) && first <= (k === 1 ? .85 : .7), 'Đêm ' + k + ' lần đầu phải khó mà không vô vọng');
  assert.ok(learnt >= .8, 'Đêm ' + k + ' nắm luật rồi thì phải qua được');
}
// Ca vô tận 3D: đầu ca người chơi kỹ dư gần gấp đôi giờ, cuối ca chỉ người giỏi mới theo kịp.
const [slowest, fastest] = ['careful', 'sharp'].map(p => extraNeed(6, PACE[p]));
assert.ok(Shift.patience(0, false, true) >= slowest * 1.8);
assert.ok(Shift.patience(99, false, true) < slowest && Shift.patience(99, false, true) > fastest * 1.3);
console.table(table);

/* ---------- ví tiền khi gộp hai bản lưu ---------- */
async function open(local, remote) {
  const disk = { 'qtl:save': JSON.stringify(local) };
  const localStorage = { getItem: k => disk[k] ?? null, setItem: (k, v) => { disk[k] = v; }, removeItem: k => { delete disk[k]; } };
  const fetch = async () => ({ ok: true, status: 200, json: async () => ({ user: remote && { id: 1, name: 'x' }, save: remote }) });
  const Store = new Function('window', 'localStorage', 'sessionStorage', 'location', 'fetch', src('store') + '\nreturn Store;')({}, localStorage, localStorage, { protocol: 'http:' }, fetch);
  await Store.init(() => { });
  return { wallet: Store.save.wallet, disk: JSON.parse(disk['qtl:save']) };
}
(async () => {
  for (const [mine, theirs, want] of [
    [{ wallet: 30000, at: 1 }, { wallet: 20000, at: 2 }, 30000],
    [{ wallet: 20000, at: 2 }, { wallet: 30000, at: 1 }, 30000],
    [{ wallet: 40000, at: 5 }, { wallet: 40000, at: 5 }, 40000],
    [{ wallet: 50000, at: 1 }, { at: 9 }, 50000],
    [{ at: 9 }, { wallet: 50000, at: 1 }, 50000],
    [{ at: 1 }, { at: 2 }, 0],
    [{ wallet: 10000, at: 1 }, null, 10000],
    // Mua ở máy này, máy kia còn bản cũ: tiền đã tiêu không quay lại.
    [{ wallet: 10000, earned: 50000, shop: { cell: [1, 40000, 0] }, at: 2 }, { wallet: 50000, earned: 50000, at: 9 }, 10000],
    [{ wallet: 50000, at: 9 }, { wallet: 10000, earned: 50000, shop: { cell: [1, 40000, 0] }, at: 2 }, 10000],
    [{ wallet: 30000, earned: 50000, shop: { incense: [1, 20000, 1] }, at: 3 }, { wallet: 40000, earned: 80000, shop: { cell: [1, 40000, 0] }, at: 2 }, 20000]
  ]) {
    const first = await open(mine, theirs);
    assert.equal(first.wallet, want);
    // Mở lại bao nhiêu lần cũng không cộng thêm.
    if (theirs) assert.equal((await open(first.disk, first.disk)).wallet, want);
  }
  console.log(`Ca trực: ${Story.NIGHTS.length} đêm, ${Story.NIGHTS.length}.000 lượt khách ghép đôi, giờ, pin, thưởng, ví, lưu và chơi tiếp đạt.`);
})().catch(e => { console.error(e); process.exit(1); });
