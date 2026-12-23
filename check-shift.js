const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = name => fs.readFileSync(path.join(__dirname, 'public/js', name + '.js'), 'utf8');
const { Story, Shift } = new Function('window', src('art') + '\n' + src('story') + '\n' + src('shift') + '\nreturn { Story, Shift: window.Shift };')({});
const run = (night, duo = false) => ({
  night, duo, shift: Shift.start(night, duo), i: 0, batt: Shift.power(night, duo, {}), full: Shift.power(night, duo, {})
});
const seeded = seed => () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);

for (let k = 1; k <= 7; k++) {
  const n = Story.NIGHTS[k - 1];
  const r = run(k);
  assert.ok(r.batt <= 5);
  assert.ok(run(k, true).shift.ms > r.shift.ms);
  // Missions before 02:17 retain their IDs, including after a timeout.
  const late = run(k);
  Shift.tick(late, 1000000);
  for (let i = 0; i < n.q.length; i++) {
    late.i = i; Shift.enter(late);
    assert.equal(Shift.queue(late)[i], n.q[i]);
  }
  late.i++;
  assert.equal(Shift.queue(late)[late.i], undefined);
  assert.equal(Shift.record(late, true), ' · Hết giờ tính tiền');
  assert.equal(late.shift.earned, 0);

  // Multiple extra guests, then voluntarily end the shift.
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

  // Save/reload, then expire during a bonus customer.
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

  // Identical random extra guests for both seats, respecting today's rules.
  const a = run(k, true), b = run(k, true);
  b.batt = 0;
  const rng1 = seeded(k), rng2 = seeded(k);
  for (let i = 0; i < 1000; i++) {
    const c = Shift.visitor(a, rng1);
    assert.deepEqual(c, Shift.visitor(b, rng2));
    assert.ok(!c.sign && c.tk.date > 0 && c.tk.date <= n.date && c.tk.date === c.bk.date);
    const late = n.date - c.tk.date > 7;
    for (const [flag, rule] of [[c.noShadow, 2], [c.fingers > 5, 5], [c.glow, 9], [c.red, 7], [c.pay, 8], [late, 'p2']]) {
      if (flag) assert.ok(n.rules.includes(rule));
    }
    const mismatch = ['no', 'name', 'item'].some(key => c.tk[key] !== c.bk[key]);
    const decision = c.noShadow || c.fingers > 5 || c.glow ? 'bell' :
      late || c.red || c.pay || mismatch ? 'refuse' : 'give';
    assert.equal(c.sol, decision);
  }
}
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
assert.equal(Shift.bonus(worker), 20000);
for (let i = 0; i < 3; i++) Shift.record(worker, true, false, true);
assert.equal(Shift.bonus(worker), 30000);
const save = { wallet: 10000 };
assert.deepEqual(Shift.pay(save, worker), { earned: 65000, bonus: 30000 });
assert.equal(save.wallet, 40000);
assert.equal(Shift.power(2, false, { nf: { 1: { reserve: 1 } } }), 5);
const endless = run(0);
for (let i = 0; i < 5; i++) Shift.record(endless, true);
assert.equal(Shift.bonus(endless), 20000);
console.log('Ca trực: 7 đêm, 7.000 lượt khách ghép đôi, thời gian, pin, thưởng, lưu và chơi tiếp đạt.');
