/* Quầy nhìn từ mắt người trực: đi lại, nhìn quanh, cầm đồ, soi đèn, đưa đồ cho khách.
   Phần này chỉ lo hình và thao tác. Luật chơi ở game.js, hai bên nói chuyện qua:
     game gọi   desk.open / seat / guest / papers / end / give / pose ...
     desk gọi   desk.on.act / rules / lamp / phone / pass / tip ...
   Trạng thái khách (soi đèn, hoá quỷ, chuông...) đọc thẳng từ lớp CSS của #stage, nên bản 2D và 3D luôn khớp nhau. */
window.Counter3D = (() => {
  const T = window.THREE, PI = Math.PI, $ = s => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const turnTo = (a, b) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return d; };
  const V = (x, y, z) => new T.Vector3(x, y, z), TOP = .961, EYE = 1.6;

  // chỗ đứng: [x, z, hướng nhìn, ngẩng cúi]
  const VIEWS = {
    all: { desk: [0, 1.8, 0, -.33], store: [0, 2.28, PI, -.13] },
    both: { desk: [.42, 1.8, 0, -.3], store: [.42, 2.28, PI, -.13] },
    front: { desk: [0, 1.8, 0, -.33], store: [.55, 1.62, PI, -.2] },
    back: { desk: [.14, 3.58, .13, -.27], store: [0, 3.05, PI, -.12] }
  };
  const FREE = { all: [1.35, 1.5, 3.35], both: [1.35, 1.5, 3.35], front: [1.35, 1.5, 2.1], back: [1.35, 3.02, 3.6] }; // |x|, z gần, z xa
  const WAY = [V(-1.5, 0, -3.6), V(-1, 0, -1.1), V(0, 0, .05)];

  function build({ scene, camera, renderer, station, props, items }) {
    if (!T || !window.People3D || !window.Room3D || !window.Items3D?.make) return null;
    const room = Room3D.build({ scene, station, renderer });
    const live = new T.Group(); scene.add(live); live.visible = false;
    const stage = $('#stage').classList, game = $('#s-game'), layer = $('#spots');
    const on = {}, call = (k, ...a) => on[k]?.(...a);
    const path = new T.CatmullRomCurve3(WAY), v1 = V(), v2 = V();
    let shown = false, seat = 'all', time = 0, calm = false;

    /* ---------- người trực ---------- */
    const me = { x: 0, z: 1.8, a: 0, p: -.33, bob: 0, step: 0, sway: 0 }, keys = {}, mouse = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
    const push = { x: 0, y: 0, id: null }; // cần tròn trên màn cảm ứng: x sang phải, y tới trước, từ -1 tới 1
    let trip = null, focus = 0, side = 1, shake = 0, nod = null;
    camera.rotation.order = 'YXZ';
    const rig = new T.Group(); camera.add(rig); scene.add(camera); rig.visible = false;
    const tall = () => camera.aspect < .9;
    function view(name) {
      const v = VIEWS[seat][name].slice(); if (seat === 'both') v[0] *= side;
      if (tall()) { v[3] -= name === 'desk' ? .06 + clamp((800 - innerHeight) / 1700, 0, .07) : .14; // máy thấp: cúi thêm để mặt bàn không khuất sau nút
        if (seat !== 'front' && seat !== 'back') v[1] += name === 'desk' ? .12 : -.3; }
      return v;
    }
    const atDesk = () => Math.cos(me.a) > .2, away = () => Math.cos(me.a) < 0;
    function go(name, then, quick) {
      const [x, z, a, p] = view(name), far = Math.hypot(x - me.x, z - me.z);
      if (quick || calm && !then) { Object.assign(me, { x, z, a, p }); trip = null; return then?.(); }
      trip = { from: { ...me }, x, z, p, da: turnTo(me.a, a), t: 0, d: .5 + far * .36, then, step: 0 };
    }
    const place = () => atDesk() ? 'desk' : 'store';
    function walk(dt) {
      if (trip) {
        trip.t += dt / trip.d; const k = ease(clamp(trip.t, 0, 1)), f = trip.from;
        me.x = mix(f.x, trip.x, k); me.z = mix(f.z, trip.z, k); me.a = f.a + trip.da * k; me.p = mix(f.p, trip.p, k);
        if (Math.hypot(trip.x - f.x, trip.z - f.z) > .5) stride(dt, 1);
        if (trip.t >= 1) { const g = trip.then; trip = null; g?.(); }
        return;
      }
      const f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) + push.y, s = (keys.d ? 1 : 0) - (keys.s ? 1 : 0) + push.x, r = (keys.l ? 1 : 0) - (keys.r ? 1 : 0);
      me.a += r * dt * 1.9; if (!f && !s) return;
      const n = Math.hypot(f, s), v = dt * 2 / Math.max(1, n), sin = Math.sin(me.a), cos = Math.cos(me.a), [w, near, end] = FREE[seat], ox = me.x, oz = me.z;
      me.x = clamp(me.x + (-sin * f + cos * s) * v, -w, w); me.z = clamp(me.z + (-cos * f - sin * s) * v, near, end);
      if (Math.hypot(me.x - ox, me.z - oz) > v * n * .2) stride(dt, .8 * Math.min(1, n));
    }
    function stride(dt, k) { me.step += dt * 1.9; me.sway = Math.min(1, me.sway + dt * 5) * k; if (me.step > 1) { me.step -= 1; call('sound', 'foot'); } }

    /* ---------- tay, đèn ---------- */
    const v3e = new T.Euler(); let hands = null, carry = null, torchUp = false;
    const torch = items.lamp.clone(); torch.position.set(-.25, -.22, -.5); torch.rotation.set(.1, -.16, 0); torch.visible = false; rig.add(torch);
    torch.traverse(o => { if (o.name === 'contact') o.visible = false; });
    const beam = new T.SpotLight(0xffefcf, 0, 7.5, .52, .6, 1.1); beam.castShadow = true; beam.shadow.mapSize.set(1024, 1024);
    beam.shadow.camera.near = .35; beam.shadow.camera.far = 6; beam.shadow.bias = -.0015; beam.shadow.normalBias = .02; beam.shadow.radius = 3;
    live.add(beam, beam.target); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    function takeLamp(v) { if (torchUp === v) return; torchUp = v; game.classList.toggle('torch', v); call('sound', v ? 'lift' : 'put'); }
    function dress(look) {
      if (hands) { hands.left.removeFromParent(); hands.right.removeFromParent(); }
      hands = Room3D.hands?.(look || {}) || null; if (!hands) return;
      rig.add(hands.left, hands.right); hands.left.visible = hands.right.visible = false;
      hands.left.position.set(-.25, -.235, -.46); hands.right.position.set(.24, -.3, -.56);
    }

    /* ---------- khách ---------- */
    let guest = null, leaving = [], form = 0, talking = false, gestAt = 0, gest = null;
    function kill(g) { g.m.dispose(); g.extra?.removeFromParent(); }
    function newGuest(look, o = {}) {
      if (guest) depart(guest, 'back');
      const m = People3D.create(look, o); m.group.position.copy(WAY[0]); live.add(m.group);
      guest = { m, o, look, t: 0, mode: 'in', demon: 0, a: 0, ghost: !!(o.noShadow || o.fingers > 5 || o.glow), healed: false, reach: 0 }; form = 0; offHook = false; room.puddle && (room.puddle.visible = false);
      if (calm) guest.t = 9;
    }
    function depart(g, how) {
      if (!g || g.mode === 'out' || g.mode === 'sink') return;
      g.mode = how === 'sink' ? 'sink' : 'out'; g.how = how; g.t = 0; g.from = g.m.group.position.clone(); if (g === guest) guest = null; leaving.push(g);
    }
    function sweep() { leaving.forEach(kill); leaving = []; if (guest) kill(guest); guest = null; }
    function face(g, dx, dz, dt, rate = 7) { g.a += turnTo(g.a, Math.atan2(dx, dz)) * Math.min(1, dt * rate); g.m.group.rotation.y = g.a; }
    function animate(g, t, dt) {
      const p = g.m.group.position, lit = stage.contains('lit'), here = g === guest; g.t += dt; let walking = 0, gesture = null;
      const wild = here && (stage.contains('fiend') || stage.contains('scare')) && !g.healed;
      if (g.mode === 'in') {
        const D = 1.75, k = clamp(g.t / D, 0, 1); path.getPoint(k, p); walking = clamp((1 - k) * 6, 0, 1); path.getTangent(k, v1);
        if (k < .86) face(g, v1.x, v1.z, dt, 9); else face(g, camera.position.x - p.x, camera.position.z - p.z, dt);
        if (k >= 1) { g.mode = 'stay'; g.t = 0; call('arrived'); }
      } else if (g.mode === 'stay') {
        p.x = mix(p.x, WAY[2].x, dt * 4); p.z = mix(p.z, wild ? .16 : WAY[2].z, dt * 2); face(g, clamp(camera.position.x, -.8, .8) - p.x, Math.max(.8, camera.position.z) - p.z, dt, 3);
        if (gest) { gesture = gest; if (t - gestAt > 1.8) gest = null; }
      } else if (g.mode === 'lunge') {
        face(g, camera.position.x - p.x, camera.position.z - p.z, dt, 30); if (g.t > 1.1) g.gone = true;
      } else if (g.mode === 'sink') {
        const k = clamp((g.t - .35) / 1.15, 0, 1); p.y = -1.75 * k * k; g.m.group.scale.set(1 + k * .25, 1, 1 + k * .25); g.m.fade?.(1 - k * k);
        if (room.puddle) { room.puddle.visible = true; room.puddle.scale.setScalar(.3 + .9 * ease(k)); }
        if (g.t > 1.7) g.gone = true;
      } else {
        const wait = g.how === 'cower' ? .9 : g.how === 'item' ? .7 : .25, D = g.how === 'cower' ? 1.5 : 2.5, k = clamp((g.t - wait) / D, 0, 1), u = 1 - k; if (g.how === 'cower' && k < .1) gesture = 'cower';
        if (k > 0) { path.getPoint(u, v1); path.getTangent(u, v2); const s = 1 - Math.min(1, k * 5); p.x = v1.x + (g.from.x - WAY[2].x) * s; p.z = v1.z + (g.from.z - WAY[2].z) * s; face(g, -v2.x, -v2.z, dt, 6); walking = k < 1 ? 1 : 0; }
        if (k >= 1) g.gone = true;
      }
      const want = g.healed ? 0 : g.mode === 'sink' ? 1 : g.mode === 'lunge' ? 1 : wild ? 1 : here && form === 1 ? .52 : 0;
      g.demon = mix(g.demon, want, Math.min(1, dt * (want > g.demon ? 9 : 4))); g.reach = mix(g.reach, wild ? 1 : 0, Math.min(1, dt * 1.4));
      if (g.mode === 'stay' && wild && !calm) p.x += Math.sin(t * 39) * .006;
      const dx = camera.position.x - p.x, dz = camera.position.z - p.z;
      g.m.update(t, dt, { walk: walking, talking: talking && here && g.mode === 'stay', demon: g.demon, lit: lit && here, healed: g.healed, lookX: clamp(turnTo(g.a, Math.atan2(dx, dz)), -.6, .6), lookY: .04, gesture, gestureT: t - gestAt, reach: g.reach, carry: !!g.item, calm });
      if (g.mode === 'lunge') { // cổ quỷ dài ngắn khác nhau nên canh theo đầu: mặt dừng cách mắt nửa mét
        g.m.group.updateMatrixWorld(true); g.m.head.getWorldPosition(v1).sub(p); camera.getWorldDirection(v2); const k = Math.min(1, g.t / .3), e = k * k;
        p.set(mix(g.from.x, camera.position.x + v2.x * .56 - v1.x, e), mix(g.from.y, camera.position.y + v2.y * .56 + .03 - v1.y, e), mix(g.from.z, camera.position.z + v2.z * .56 - v1.z, e));
      }
    }

    /* ---------- giấy tờ và đồ trên quầy ---------- */
    const own = new T.Group(); live.add(own);
    const trash = o => { if (!o) return; o.removeFromParent(); o.traverse(x => { x.geometry?.dispose(); for (const m of [].concat(x.material || [])) { m.map?.dispose(); m.dispose(); } }); };
    let ticket = null, ledger = null, still = null, slip = 9, heldPaper = { stub: false, book: false }, stampAt = 9;
    // xếp lại mặt quầy cho vừa tầm mắt: màn ngang trải rộng, màn dọc dồn vào giữa; ra trang bìa thì trả về chỗ cũ
    const SPREAD = { phone: [-1.02, .66, .25], light: [-1.24, .5, .32], bell: [.5, .5, -.18], lamp: [.5, .8, -.32], rules: [-.46, .66, .08], stamp: [-.72, .76, .2], stub: [-.16, .72, .06], book: [.18, .76, -.05] };
    const NARROW = { ...SPREAD, phone: [-.62, .58, .3], light: [-1.02, .5, .4], lamp: [.37, .86, -.3], rules: [.41, .6, -.12], stamp: [-.36, .84, .2], stub: [-.17, .64, .09], book: [.04, .86, -.05], bell: [.22, .48, -.1] };
    const ORIGIN = Object.fromEntries(Object.entries(items).map(([k, o]) => [k, [o.position.clone(), o.rotation.y]])), home = {}; let laid = null;
    function lay(plan) {
      if (laid === plan) return; laid = plan; for (const k in SPREAD) home[k] = plan ? V(plan[k][0], TOP, plan[k][1]) : null;
      for (const k in ORIGIN) { const o = items[k], q = plan?.[k]; o.position.copy(q ? home[k] : ORIGIN[k][0]); o.rotation.y = q ? q[2] : ORIGIN[k][1]; }
      if (plan && seat === 'back') rulesHome(); if (ledger && plan && seat !== 'back') ledger.position.copy(home.book);
    }
    // người ngồi trong kho có nội quy, chuông và con dấu trên bàn của mình
    function rulesHome() {
      const deep = seat === 'back' && room.at?.backRules; items.rules.position.copy(deep || home.rules); items.rules.rotation.y = deep ? -.1 : laid.rules[2];
      if (home.stamp0) home.stamp.copy(home.stamp0); if (items.bell) items.bell.position.copy(deep ? room.at.backBell : home.bell); if (deep) { home.stamp0 = home.stamp.clone(); home.stamp.copy(room.at.backStamp); }
    }
    function papers(p) {
      trash(ticket); trash(ledger); ticket = ledger = null; heldPaper.stub = heldPaper.book = false; sheets(); if (room.money) room.money.visible = false;
      stock(null); if (!p) return;
      const deep = seat === 'back';
      if (!deep && p.tk) { ticket = Props3D.make('stub', p.tk); own.add(ticket); slip = calm ? 9 : -1.7; }
      if (seat !== 'front' && p.bk) { ledger = Props3D.make('book', p.bk); ledger.position.copy(deep && room.at?.backBook || home.book); ledger.rotation.y = -.07; ledger.scale.setScalar(deep ? .8 : .88); own.add(ledger); }
      if (room.money) room.money.visible = !!p.pay && !deep;
      if (p.shelf && seat !== 'front') stock(p.bk, p.red, p.tk);
      if (seat === 'front' && p.shelf) coming = { item: p.bk.item, no: p.bk.no, red: p.red };
    }
    function sheets() { const d = $('#docs').classList; d.toggle('stubUp', heldPaper.stub); d.toggle('bookUp', heldPaper.book); }
    function lift(which) {
      const has = { stub: !!ticket, book: !!ledger }; if (which === 'both') { const up = heldPaper.stub || heldPaper.book; heldPaper.stub = !up && has.stub; heldPaper.book = !up && has.book; }
      else if (has[which]) heldPaper[which] = !heldPaper[which]; else return; sheets(); call('sound', 'paper');
    }
    function setStill(id) { if (still) { Items3D.drop(still); still = null; } if (id) { still = Items3D.make(id); still.position.set(.02, TOP, .72); own.add(still); } }

    /* ---------- kệ kho ---------- */
    let fillers = [], things = [], target = null, coming = null, seed = 1, passed = null;
    const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const RANGES = Room3D.RANGES || [[0, 419], [420, 469], [470, 999]], bayOf = no => Math.max(0, RANGES.findIndex(([a, b]) => +no >= a && +no <= b));
    function thing(no, item, red, slot) {
      const g = new T.Group(), body = Items3D.make(item), tag = Items3D.tag(no, red); g.add(body, tag);
      tag.position.copy(slot.tag).sub(slot.pos); g.position.copy(slot.pos); g.rotation.y = 0; body.rotation.y = PI; tag.rotation.y = PI; live.add(g); // kệ nhìn về phía người trực, tức -Z
      return { no, item, red, slot, g, tag, home: true };
    }
    const lose = x => { if (!x) return; if (carry === x) setCarry(null); if (passed === x) passed = null; Items3D.drop(x.g); };
    function stockNight(s) {
      fillers.forEach(lose); fillers = []; seed = (Math.abs(s | 0) % 2147483000) + 7; const pool = Object.keys(Art.ITEMS).filter(k => k !== 'you' && k !== 'name');
      RANGES.forEach(([a, b], bay) => {
        const free = room.slots.filter(o => o.bay === bay).sort(() => rnd() - .5);
        for (let i = 0; i < 3; i++) { const no = Math.max(bay ? a : 103, a) + Math.floor(rnd() * (Math.min(b, 960) - Math.max(bay ? a : 103, a))); fillers.push(thing(String(no).padStart(4, '0'), pool[Math.floor(rnd() * pool.length)], false, free[i])); }
      });
    }
    function stock(x, red, tk) {
      things.forEach(lose); things = []; target = null; coming = null; if (passed) lose(passed); passed = null; if (!x) return;
      for (const f of fillers) f.g.visible = f.no !== x.no && f.no !== tk?.no;
      const taken = new Set(fillers.map(f => f.slot)), free = bay => room.slots.filter(o => o.bay === bay && !taken.has(o));
      const put = (no, item, r) => { const list = free(bayOf(no)), s = list[Math.floor(rnd() * list.length)]; if (!s) return null; taken.add(s); const o = thing(no, item, r, s); things.push(o); return o; };
      target = put(x.no, x.item, red);
      const near = x.no.slice(0, 3) + (+x.no[3] + 1) % 10; // món mồi: lệch đúng một chữ số
      if (hard && near !== tk?.no && !fillers.some(f => f.no === near)) put(near, x.item, false);
    }
    let hard = false, warm = null;
    // dựng sẵn vật liệu dạng quỷ, để lúc nó hoá quỷ hình không khựng
    function preheat() { if (warm) return; warm = People3D.create({}, { glow: 1, noShadow: 1, fingers: 6 }); warm.group.visible = false; live.add(warm.group); renderer.compile(scene, camera); }
    function setCarry(x) {
      if (carry === x) return; carry = x;
      if (x) { rig.add(x.g); x.g.rotation.set(.12, PI - .2, 0); x.g.scale.setScalar(.62); x.tag.position.set(.13, .12, -.13); x.home = false; } call('held', x);
    }
    function shelve() { const x = carry; if (!x) return; setCarry(null); if (x === passedFrom) { toHatch(x); return; } x.tag.position.copy(x.slot.tag).sub(x.slot.pos); live.add(x.g); x.g.position.copy(x.slot.pos); x.g.rotation.set(0, 0, 0); x.g.scale.setScalar(1); x.home = true; }
    let passedFrom = null;
    function toHatch(x) { live.add(x.g); x.g.position.copy(room.at?.hatch || V(.65, 1.13, 2.45)); x.g.rotation.set(0, seat === 'front' ? 0 : PI, 0); x.g.scale.setScalar(.85); x.home = false; passed = x; }
    function pick(x) { if (carry) shelve(); setCarry(x); if (passed === x) passed = null; call('sound', 'lift'); }
    function drop() { if (!carry) return; shelve(); call('sound', 'put'); }

    /* Xin trả đồ. Đúng món đang cầm và đang đứng trước khách thì trả lời true, còn không thì dắt người chơi đi lấy. */
    function give() {
      if (seat === 'front') {
        if (carry && atDesk()) return true;
        if (carry || passed) return false;
        call('tip', 'wait'); return false;
      }
      if (!target) return true;
      if (!carry) return false;
      if (carry !== target) { call('tip', 'wrong'); call('sound', 'put'); return false; }
      if (seat === 'back') { const x = carry; setCarry(null); toHatch(x); call('sound', 'hatch'); call('pass'); return true; }
      return atDesk();
    }
    // người kia vừa đặt món đồ lên ô chuyền tay
    function receive() { if (passed || carry || !coming) return; const s = { pos: V(0, 0, 0), tag: V(-.1, .05, -.12) }; passed = passedFrom = thing(coming.no, coming.item, coming.red, s); coming = null; toHatch(passed); call('sound', 'hatch'); }

    /* khách ra về sau khi đã chốt */
    function end(a, o = {}) {
      const g = guest; heldPaper.stub = heldPaper.book = false; sheets(); if (seat !== 'back' && !atDesk()) go('desk'); if (a === 'refuse') stampAt = 0; if (room.money) room.money.visible = false;
      if (!g || o.scare) { if (carry && a === 'give') lose(carry), things = things.filter(x => x !== target), target = null; return; }
      if (a === 'give') {
        if (o.right) g.healed = !g.ghost; const x = carry || passed;
        if (x) { setCarry(null); passed = null; things = things.filter(y => y !== x); if (target === x) target = null; x.tag.visible = false; if (g.m.hold) { x.g.position.set(0, 0, 0); x.g.rotation.set(0, 0, 0); g.m.hold(x.g, .8); } else { g.m.group.add(x.g); x.g.position.set(0, 1.02, .34); x.g.rotation.set(0, PI, 0); x.g.scale.setScalar(.8); } g.item = x; }
        trash(ticket); ticket = null; g.t = 0; setTimeout(() => depart(g, 'item'), 500);
      } else if (a === 'bell') { if (g.ghost) setTimeout(() => depart(g, 'sink'), o.delay ?? 500); else depart(g, 'cower'); }
      else setTimeout(() => { trash(ticket); ticket = null; depart(g, 'back'); }, 850);
    }
    function lunge() { const g = guest; if (!g) return; g.mode = 'lunge'; g.t = 0; g.from = g.m.group.position.clone(); shake = 1; if (away() && !trip) me.a += turnTo(me.a, 0); }

    /* ---------- ca đôi: người bên kia vách ---------- */
    let mate = null;
    function setMate(look, name) { if (mate) mate.m.dispose(); mate = null; if (!look) return; const m = People3D.create(look, { relaxed: true }); live.add(m.group); mate = { m, name, x: 0, z: 3.3, a: 0, to: null, h: '', item: null, ge: null, gt: 0, en: -1 }; }
    function pose(p) {
      if (!mate || !p) return; if (!mate.to) Object.assign(mate, { x: p.x, z: p.z, a: p.a }); mate.to = p;
      if (p.e && p.e[0] !== mate.en) { if (mate.en >= 0 || p.e[0]) { mate.ge = p.e[1]; mate.gt = time; } mate.en = p.e[0]; }
      if (p.h !== mate.h) { mate.h = p.h; if (mate.item) Items3D.drop(mate.item); mate.item = p.h && Art.ITEMS[p.h] ? Items3D.make(p.h) : null; if (mate.item) { if (mate.m.hold) mate.m.hold(mate.item, .8); else { mate.m.group.add(mate.item); mate.item.position.set(0, 1.02, .34); } } else mate.m.hold?.(null); }
    }
    function drawMate(t, dt) {
      if (!mate) return; const p = mate.to || { x: -.42 * side, z: seat === 'back' ? 1.8 : seat === 'front' ? 3.4 : 1.8, a: 0, m: 0 }, k = Math.min(1, dt * 7), g = mate.m.group;
      const ox = mate.x, oz = mate.z; mate.x = mix(mate.x, p.x, k); mate.z = mix(mate.z, p.z, k); mate.a += turnTo(mate.a, p.a) * k; g.position.set(mate.x, 0, mate.z); g.rotation.y = mate.a + PI; g.visible = Math.hypot(mate.x - camera.position.x, mate.z - camera.position.z) > .45; // đứng chồng lên nhau thì đừng nhìn xuyên đầu bạn mình
      if (mate.ge && t - mate.gt > 1.8) mate.ge = null; const w = dt ? clamp(Math.hypot(mate.x - ox, mate.z - oz) / dt / 1.4, 0, 1) : 0, look = Math.atan2(me.x - mate.x, me.z - mate.z);
      mate.m.update(t, dt, { walk: w, talking: false, demon: 0, lit: false, lookX: clamp(turnTo(g.rotation.y, look), -.6, .6), lookY: 0, gesture: mate.ge, gestureT: t - mate.gt, carry: !!mate.item });
    }
    let gn = 0, ge = [0, ''];
    function gesture(k) { ge = [++gn, k]; nod = { k, t: 0 }; }

    /* ---------- màn hình camera trong kho ---------- */
    const eye = new T.PerspectiveCamera(47, 1.33, .1, 9); eye.position.set(.22, 2.16, 1.52); eye.lookAt(.3, 1.3, -.7); // đặt lệch phải để bóng trên tường không nấp sau lưng khách
    const film = new T.WebGLRenderTarget(448, 336), tv = new T.ShaderMaterial({
      uniforms: { film: { value: film.texture }, t: { value: 0 }, n: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D film;uniform float t,n;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){float g=h(floor(u*vec2(150.,112.))+floor(t*18.)),b=h(vec2(floor(u.y*24.),floor(t*9.)));vec2 q=u+vec2((b-.5)*.09*n,0.);
      vec3 c=texture2D(film,q).rgb;float l=pow(dot(c,vec3(.35,.5,.15)),.62)*1.35;l=mix(l,g*.75,clamp(n,0.,1.)*.86);l*=.8+.2*sin(u.y*520.);l*=1.-.55*length(u-.5);
      gl_FragColor=vec4(l*vec3(.78,1.05,.86)+vec3(.01,.03,.02),1.);
      #include <colorspace_fragment>
      }` });
    let screenMat = null, filmAt = 0, noise = 1;
    function shoot(t) {
      if (!room.screen || seat !== 'back') return; if (!screenMat) { screenMat = room.screen.material; room.screen.material = tv; }
      const clear = stage.contains('zoom'); noise = mix(noise, clear ? .1 : 1, .12); tv.uniforms.t.value = t % 100; tv.uniforms.n.value = noise;
      if (t - filmAt < (clear ? .07 : .25)) return; filmAt = t;
      const all = [guest, ...leaving].filter(Boolean); all.forEach(g => g.m.group.visible = true); rig.visible = false; if (mate) mate.m.group.visible = false;
      aim(-1.05, 1.4, 1.25, .1, 1.45, .05, 9); renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(film); renderer.render(scene, eye); renderer.setRenderTarget(null);
      beam.intensity = 0; all.forEach(g => g.m.group.visible = false); rig.visible = true; if (mate) mate.m.group.visible = true;
    }
    function aim(x, y, z, tx, ty, tz, power) { beam.position.set(x, y, z); beam.target.position.set(tx, ty, tz); beam.target.updateMatrixWorld(); beam.intensity = power; }

    /* ---------- điểm chạm: mỗi món đồ là một nút thật, bàn phím và ngón tay đều bấm được ---------- */
    const spots = new Map(); let best = null;
    // tag: có nhãn chữ khi lại gần. Đồ trên mặt bàn chỉ có chấm sáng, tên để cho trình đọc màn hình.
    function spot(id, o) { spots.set(id, { id, r: .1, y: 0, ...o }); }
    const front = () => seat !== 'back', shop = () => !!guest && !!call('open'); // có khách cầm phiếu đang đợi
    spot('phone', { obj: items.phone, y: .1, r: .16, label: () => 'Điện thoại', act: () => call('phone'), show: () => front() && !!call('calling'), hot: () => stage.contains('ringing') });
    spot('lamp', { pos: () => home.lamp, y: .04, r: .11, label: () => torchUp ? 'Đặt đèn pin xuống' : 'Cầm đèn pin', act: () => takeLamp(!torchUp), show: () => front() && !!home.lamp && !stage.contains('lit') });
    spot('rules', { obj: items.rules, y: .02, r: .15, label: () => 'Nội quy', act: () => call('rules'), show: () => seat !== 'front' });
    spot('bell', { obj: items.bell, y: .06, r: .09, label: () => 'Chuông', act: () => call('act', 'bell'), show: shop });
    spot('stub', { pos: () => ticket?.position, y: .01, r: .11, label: () => 'Phiếu', act: () => lift('stub'), show: () => !!ticket && slip >= 1 && !heldPaper.stub && !carry });
    spot('book', { pos: () => ledger?.position, y: .03, r: .15, label: () => 'Sổ', act: () => lift('book'), show: () => !!ledger && !heldPaper.book && !carry });
    if (room.stamp) spot('stamp', { obj: room.stamp, y: .05, r: .08, label: () => 'Từ chối', act: () => call('act', 'refuse'), show: shop });
    spot('guest', { pos: () => guest && v1.set(guest.m.group.position.x, 1.3, guest.m.group.position.z + .2), r: .24, label: () => carry ? 'Đưa cho khách' : 'Hỏi khách', act: () => carry ? call('act', 'give') : call('ask'), show: () => front() && shop() && guest.mode === 'stay', hot: () => !!carry });
    spot('home', { pos: () => carry?.slot && carry !== passedFrom && !carry.home ? carry.slot.pos : null, y: .1, r: .15, label: () => 'Cất lại', act: drop, show: () => seat !== 'front' && !!carry, far: 2.9 });
    spot('hatch', { pos: () => room.at?.hatch, y: .12, r: .17, label: () => seat === 'front' ? 'Lấy món đồ' : 'Đưa qua ô cửa', act: () => seat === 'front' ? pick(passed) : call('act', 'give'), show: () => seat === 'front' ? !!passed : seat === 'back' && !!carry && shop(), hot: () => true });
    spot('monitor', { pos: () => room.at?.monitor, r: .2, label: () => `Phóng to · ${call('cells') ?? ''}`, act: () => call('lamp'), show: () => seat === 'back' && shop() && !stage.contains('zoom') });
    spot('mate', { tag: 1, pos: () => mate && v1.set(mate.x, 1.35, mate.z), r: .16, label: () => mate.name, act: () => call('knock'), show: () => !!mate && (seat === 'front' || seat === 'back') && !carry && seen() });
    // chỉ thấy nhau khi tầm mắt lọt qua ô chuyền tay
    function seen() { const h = room.at?.hatch, d = mate.z - me.z; if (!h || Math.abs(d) < .1) return false; return Math.abs(me.x + (mate.x - me.x) * (h.z - me.z) / d - h.x) < .33; }
    function touchables() { return [...things, ...fillers]; }
    function shelfSpots() {
      const want = new Set(touchables().filter(x => x.home && x.g.visible)); for (const [id, s] of spots) if (s.thing && !want.has(s.thing)) { s.el?.remove(); spots.delete(id); }
      for (const x of want) { const id = 'k' + x.no; if (!spots.has(id) || spots.get(id).thing !== x) spot(id, { thing: x, pos: () => x.g.position, y: .12, r: .15, label: () => carry ? 'Đổi' : 'Cầm', act: () => pick(x), show: () => seat !== 'front' && shop(), far: 2.9 }); }
    }
    function button(s) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'spot'; b.dataset.id = s.id; b.innerHTML = '<i></i>' + (s.tag ? '<span></span>' : ''); layer.append(b); s.el = b;
      b.onclick = e => { e.stopPropagation(); if (!moved) s.act(); if (e.detail) b.blur(); }; return b;
    }
    function layout() {
      if (!layer) return; const W = innerWidth, H = innerHeight, f = H / 2 / Math.tan(camera.fov * PI / 360), touch = matchMedia('(pointer:coarse)').matches; let near = null, nd = 1e9; const aim3 = locked(), busy = trip || stage.contains('scare') || guest?.mode === 'lunge' || game.classList.contains('tasking') || game.classList.contains('reading');
      shelfSpots();
      for (const s of spots.values()) {
        let ok = !busy && s.show(), p = null;
        if (ok) { p = s.obj ? s.obj.getWorldPosition(v2) : (p = s.pos()) && v2.copy(p); ok = !!p; }
        if (ok) { v2.y += s.y; const d = v2.distanceTo(camera.position); v2.applyMatrix4(camera.matrixWorldInverse); const z = -v2.z; ok = z > .2 && d < (s.far || 3.4); if (ok) { const x = W / 2 + v2.x / z * f, y = H / 2 - v2.y / z * f, r = Math.max(touch ? 24 : 16, s.r / z * f); ok = x > -r * .4 && x < W + r * .4 && y > 0 && y < H; if (ok) {
          const el = s.el || button(s), gap = Math.hypot(x - W / 2, y - H * .5), q = gap + (s.hot?.() && !aim3 ? -400 : 0); if (q < nd && (!aim3 || gap < r + 26)) { nd = q; near = s; }
          if (Math.abs(x - (s.x || 0)) + Math.abs(y - (s.yy || 0)) + Math.abs(r - (s.rr || 0)) > .6 || s.off) { s.x = x; s.yy = y; s.rr = r; el.style.transform = `translate(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px)`; el.style.width = el.style.height = (2 * r).toFixed(1) + 'px'; }
          const l = s.label(); if (s.text !== l) { s.text = l; if (s.tag) el.lastChild.textContent = l; el.setAttribute('aria-label', s.thing ? `Món số ${s.thing.no}: ${Art.ITEMS[s.thing.item][0]}` : l); } el.classList.toggle('hot', !!s.hot?.()); el.classList.toggle('far', !!s.thing && s !== best);
          if (s.off !== false) { s.off = false; el.hidden = false; }
        } } }
        if (!ok && s.off !== true) { s.off = true; if (s.el) s.el.hidden = true; }
      }
      if (best !== near) { best?.el?.classList.remove('near'); best = near; best?.el?.classList.add('near'); }
    }

    /* ---------- chuột, tay chạm, phím ---------- */
    /* Nhìn quanh như Minecraft: vuốt hay rê sang phải thì quay sang phải, đưa lên thì ngước lên.
       Máy tính: bấm vào cảnh hoặc bắt đầu đi là khoá chuột, Esc để hiện chuột lại. */
    let drag = null, moved = false, ours = false, freed = false;
    const locked = () => document.pointerLockElement === game;
    const look = (dx, dy, k) => { me.a -= dx * k; me.p = clamp(me.p - dy * k, -1.25, 1.1); trip = null; };
    const needMouse = () => !!document.querySelector('dialog[open]') || ['reading', 'tasking'].some(c => game.classList.contains(c)) || on.papersNeedMouse?.() && (heldPaper.stub || heldPaper.book) || !!document.activeElement?.matches?.('input,textarea');
    const lock = () => { if (locked() || !game.requestPointerLock || !matchMedia('(pointer:fine)').matches) return; try { game.requestPointerLock()?.catch?.(() => { }); } catch { } };
    function pointerLock() { // mỗi khung hình: chỗ nào cần con trỏ thì thả ra, xong việc thì khoá lại
      if (locked() && (!shown || needMouse())) { ours = shown; document.exitPointerLock(); }
      else if (ours && shown && !needMouse() && !locked()) { ours = false; lock(); }
    }
    document.addEventListener('pointerlockchange', () => { const l = locked(); game.classList.toggle('aim', l); mouse.x = mouse.y = 0; if (l) freed = ours = false; else if (!ours) freed = true; });
    document.addEventListener('mousemove', e => { if (locked()) look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0023); });
    game.addEventListener('mousedown', e => { if (locked() && !e.button) { e.preventDefault(); const n = $('#bNext'); if (n) n.click(); else if (best) best.act(); else if (heldPaper.stub || heldPaper.book) api.dropPapers(); } else if (locked() && e.button === 2) call('lamp'); });
    game.addEventListener('contextmenu', e => e.preventDefault());
    game.addEventListener('pointerdown', e => {
      if (!shown || locked() || drag || e.target.closest('button:not(.spot),input,a,#rulesPane,#radio,#task,#stick')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; moved = false;
    });
    addEventListener('pointermove', e => {
      if (!shown || locked() || push.id === e.pointerId) return;
      if (e.pointerType === 'mouse') { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; }
      if (!drag || drag.id !== e.pointerId) return;
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 7) { moved = true; drag.x = e.clientX; drag.y = e.clientY; } if (!moved) return;
      look(e.clientX - drag.x, e.clientY - drag.y, clamp(3.4 / innerWidth, .003, .005)); drag.x = e.clientX; drag.y = e.clientY;
    });
    // vuốt để nhìn thì đừng tính là bấm; bấm vào khoảng trống trong cảnh thì khoá chuột
    game.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } else if (shown && !needMouse() && !e.target.closest('button,input,a,#docs .doc,#acts,#radio,#hud,#speech')) { if (heldPaper.stub || heldPaper.book) api.dropPapers(); else call('skip'); lock(); } }, true);
    const letGo = e => { if (drag?.id === e.pointerId) { drag = null; setTimeout(() => moved = false); } };
    addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
    const stick = $('#stick'), knob = stick?.querySelector('i');
    const halt = () => { push.x = push.y = 0; push.id = null; if (knob) knob.style.transform = ''; };
    function steer(e) {
      const b = stick.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / (R * .8), y = (b.top + R - e.clientY) / (R * .8); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
      knob.style.transform = `translate(${(x * R * .52).toFixed(1)}px,${(-y * R * .52).toFixed(1)}px)`; if (n < .2) x = y = 0; else trip = null; push.x = x; push.y = y;
    }
    stick?.addEventListener('pointerdown', e => { if (push.id !== null) return; e.preventDefault(); push.id = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch { } steer(e); });
    stick?.addEventListener('pointermove', e => { if (push.id === e.pointerId) steer(e); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stick?.addEventListener(k, e => { if (push.id === e.pointerId) halt(); });
    $('#pad')?.addEventListener('contextmenu', e => e.preventDefault());
    const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 's', KeyD: 'd', ArrowLeft: 'l', ArrowRight: 'r' };
    function key(e, down) {
      if (!shown) return false; const m = MOVE[e.code]; if (m) { if (down && trip) trip = null; if (down && !e.repeat && !freed && !needMouse()) lock(); keys[m] = down ? 1 : 0; return true; } if (!down || e.repeat) return false;
      switch (e.code) { case 'KeyL': if (seat !== 'back' && !torchUp) { takeLamp(true); return true; } return false; case 'KeyQ': drop(); return true; case 'KeyC': lift('both'); return true; case 'KeyR': call('rules'); return true; case 'KeyE': best?.act(); return true; }
      return false;
    }
    // nút bám theo cảnh nằm sát mép: đừng để trình duyệt tự cuộn màn chơi tới nút đang chọn
    for (const e of [game, layer, $('#app')]) e?.addEventListener('scroll', () => { if (shown) e.scrollTop = e.scrollLeft = 0; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = 0; halt(); });

    /* ---------- mỗi khung hình ---------- */
    function draw(t, dt) {
      time = t; lay(tall() ? NARROW : SPREAD); walk(dt); me.sway = Math.max(0, me.sway - dt * 2.4);
      const lit = stage.contains('lit') && seat !== 'back', zoom = stage.contains('zoom') && seat === 'back', still0 = calm ? 0 : 1;
      focus = mix(focus, lit || zoom ? 1 : 0, Math.min(1, dt * 5)); shake = Math.max(0, shake - dt * .9);
      const bob = Math.sin(me.step * PI * 2) * .017 * me.sway * still0, mx = lean.x = mix(lean.x, drag ? 0 : mouse.x, Math.min(1, dt * 7)), my = lean.y = mix(lean.y, drag ? 0 : mouse.y, Math.min(1, dt * 7)); me.bob = bob;
      let x = me.x, y = EYE + bob + Math.sin(t * 1.3) * .004 * still0, z = me.z, a = me.a - mx * .085 * still0, p = me.p - my * .05 * still0;
      const port = tall(); let fov = port ? clamp(2 * Math.atan(Math.tan(.42) / camera.aspect) * 180 / PI, 60, 74) : clamp(55 + (1.5 - camera.aspect) * 8, innerHeight < 480 ? 58 : 50, 62) + (seat === 'back' ? 9 : 0);
      if (focus > .002) {
        const k = ease(focus);
        if (seat === 'back' && room.at?.monitor) { const m = room.at.monitor; x = mix(x, m.x, k); y = mix(y, m.y + .02, k); z = mix(z, m.z + (port ? .62 : .47), k); a += turnTo(a, 0) * k; p = mix(p, -.03, k); fov = mix(fov, 48, k); }
        else { fov = mix(fov, fov * .92, k); if (p < -.12) p = mix(p, -.12, k * .7); }
      }
      if (nod) { nod.t += dt; const s = Math.sin(nod.t * 11) * Math.max(0, 1 - nod.t / 1.2) * .05; if (nod.k === 'nod') p += s; if (nod.k === 'shake') a += s; if (nod.t > 1.2) nod = null; }
      camera.position.set(x, y, z); camera.rotation.set(p + (Math.random() - .5) * shake * .05 * still0, a, bob * .35 + (Math.random() - .5) * shake * .05 * still0); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();

      room.update(t, dt, { calm, haunted: stage.contains('haunted'), shut: stage.contains('shut') });
      if (guest) animate(guest, t, dt); for (const g of leaving) animate(g, t, dt); if (guest?.gone) { kill(guest); guest = null; } if (leaving.some(g => g.gone)) { leaving.filter(g => g.gone).forEach(kill); leaving = leaving.filter(g => !g.gone); }
      const blind = seat === 'back'; if (guest) guest.m.group.visible = !blind; for (const g of leaving) g.m.group.visible = !blind;
      drawMate(t, dt);

      // phiếu trượt từ tay khách sang mặt quầy, chuông và ống nghe nhúc nhích
      if (ticket) { if (guest?.mode === 'in') slip = Math.min(slip, 0); else if (slip < 1) slip = Math.min(1, slip < 0 ? 0 : slip + dt * 2.4); const k = ease(clamp(slip, 0, 1)); ticket.visible = slip > 0 && !heldPaper.stub; ticket.position.set(mix(-.12, home.stub.x, k), TOP + Math.sin(k * PI) * .05, mix(.38, home.stub.z, k)); ticket.rotation.y = mix(-.6, .09, k); }
      if (ledger) ledger.visible = !heldPaper.book; items.rules.visible = seat !== 'front' && !game.classList.contains('reading');
      const ring = stage.contains('ringing'), rec = items.phone.getObjectByName('receiver'); if (rec) { rec.position.y = .124 + (ring ? Math.abs(Math.sin(t * 55)) * .007 : 0) + (offHook ? .09 : 0); rec.rotation.z = ring ? Math.sin(t * 61) * .035 : offHook ? .35 : 0; }
      if (room.stamp) { stampAt += dt; const s = room.stamp; if (stampAt < .75 && ticket && !blind) { const k = stampAt / .75, down = Math.sin(Math.min(1, k * 1.15) * PI), q = Math.min(1, k * 3) * (k > .7 ? (1 - k) / .3 : 1); s.position.set(mix(home.stamp.x, home.stub.x + .03, q), TOP + .16 * Math.max(0, down - (k > .3 && k < .6 ? 1 : 0)) + .01, mix(home.stamp.z, home.stub.z, q)); } else s.position.copy(home.stamp); }

      // đèn pin
      torch.visible = torchUp && seat !== 'back'; items.lamp.visible = !torchUp && seat !== 'back';
      if (hands) { hands.left.visible = torch.visible; hands.right.visible = !!carry; }
      if (guest?.mode === 'lunge') { guest.m.head.getWorldPosition(v1); aim(camera.position.x + .25, camera.position.y - .5, camera.position.z, v1.x, v1.y, v1.z, 5 * (Math.random() > .25 ? 1 : .3)); renderer.shadowMap.needsUpdate = true; }
      else if (lit) { // đèn rọi theo hướng nhìn, đặt lệch trái để bóng khách đổ sang phải
        v1.set(0, 0, -1).applyEuler(v3e.set(camera.rotation.x + clamp(-camera.rotation.x * .9, 0, .32), camera.rotation.y, 0, 'YXZ')); const c = camera.position, d = clamp(v1.z < -.2 ? (c.z - .05) / -v1.z : 2.6, .8, 4), sx = Math.cos(camera.rotation.y), sz = Math.sin(camera.rotation.y), w = seat === 'front' ? .1 : .82;
        aim(c.x - sx * w - sz * .5, seat === 'front' ? c.y + .02 : 1.33, c.z + sz * w - sx * .5, c.x + v1.x * d, c.y + v1.y * d, c.z + v1.z * d, (seat === 'front' ? 9 : 14) * flick(t)); renderer.shadowMap.needsUpdate = true;
      }
      else if (beam.intensity) beam.intensity = 0;
      if (carry) { const s = Math.sin(t * 1.7) * .004 + bob * .5; carry.g.position.set(port ? .06 : .16, (port ? -.13 : -.175) + s, port ? -.7 : -.6); hands?.right.position.set(carry.g.position.x + .01, carry.g.position.y - .02, carry.g.position.z + .03); }
      rig.visible = true; shoot(t); pointerLock(); layout();
      game.classList.toggle('inStore', place() === 'store');
      if (on.pose) call('pose', { x: me.x, z: me.z, a: me.a, h: carry?.item || '', e: ge, m: trip || keys.f || keys.b || keys.s || keys.d || push.x || push.y ? 1 : 0 });
    }
    const flick = t => calm ? 1 : 1 - (Math.sin(t * 23) > .985 ? .5 : 0) - Math.sin(t * 7) * .02;
    let offHook = false;

    /* ---------- mặt ngoài ---------- */
    function show(v) {
      if (shown === v) return; shown = v; lay(v ? tall() ? NARROW : SPREAD : null); live.visible = rig.visible = v; room.show(v);
      items.stub.visible = items.book.visible = items.parcel.visible = !v; items.rules.visible = items.lamp.visible = true; for (const k in keys) keys[k] = 0;
      if (!v) { sweep(); papers(null); setStill(null); setMate(null); game.classList.remove('reading'); $('#hint') && ($('#hint').textContent = ''); beam.intensity = 0; camera.rotation.order = 'YXZ'; }
    }
    function setSeat(s, o = {}) {
      const same = seat === s; seat = s; if (o.side) side = o.side; const split = s === 'front' || s === 'back'; room.split?.(split ? 1 : 0);
      if (same && !o.force) return; if (carry) shelve();
      rulesHome();
      if (screenMat && s !== 'back') { room.screen.material = screenMat; screenMat = null; } noise = 1; focus = 0;
      go('desk', null, !!o.quick);
    }
    const api = {
      on, show, draw, key, go, give, end, lunge, papers, receive, pose, gesture, drop, lift, layout,
      open(o = {}) { calm = !!on.calm?.(); sweep(); papers(null); setStill(null); hard = !!o.hard; stockNight(o.seed || 1); dress(o.look); room.banner?.(o.title || '', o.sub || ''); room.board?.(o.board || ''); stampAt = 9; offHook = false; go('desk', null, true); preheat(); },
      seat: setSeat, mate: setMate, guest: newGuest, leave: how => depart(guest, how || 'back'), still: setStill,
      clear() { if (guest) depart(guest, 'back'); form = 0; },
      form(n) { form = n; }, talk(v) { talking = v; if (v && guest?.mode === 'stay' && !form) { gest = ['nod', 'nod', 'point'][Math.floor(Math.random() * 3)]; gestAt = time; } }, clock: (h, m) => room.clock?.(h, m), hook(v) { offHook = v; },
      canLamp: () => seat === 'back' || torchUp, get torch() { return torchUp; }, takeLamp, get held() { return carry; }, get ready() { return !!carry && (seat === 'front' || carry === target); }, get seatNow() { return seat; }, get place() { return place(); },
      dropPapers() { heldPaper.stub = heldPaper.book = false; sheets(); }, get papersUp() { return heldPaper.stub || heldPaper.book; },
      get debug() { return { me, guest, leaving, spots, things, fillers, target, passed, beam, room, mate, renderer }; }
    };
    return api;
  }
  return { build };
})();
