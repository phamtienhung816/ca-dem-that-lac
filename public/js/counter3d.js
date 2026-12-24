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
    const turn = { a: 0, p: 0 }, pace = { f: 0, s: 0, r: 0 }; // turn: phần góc nhìn chưa quay tới; pace: đà đi, để lúc nhìn và lúc đi đều êm
    const near1 = (rate, dt) => 1 - Math.exp(-rate * dt);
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
      turn.a = turn.p = pace.f = pace.s = pace.r = 0; if (quick || calm && !then) { Object.assign(me, { x, z, a, p }); trip = null; return then?.(); }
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
      if (hover.on && !locked() && (asking() || !needMouse())) { turn.a -= atEdge(hover.x / innerWidth * 2 - 1) * dt * 2.4; turn.p = clamp(me.p + turn.p - atEdge(hover.y / innerHeight * 2 - 1) * dt * .9, -1.25, 1.1) - me.p; }
      const q = near1(locked() ? 45 : 40, dt), da = turn.a * q, dp = turn.p * q; me.a += da; turn.a -= da; me.p += dp; turn.p -= dp;
      let f = (keys.f ? 1 : 0) - (keys.b ? 1 : 0) + push.y, s = (keys.d ? 1 : 0) - (keys.s ? 1 : 0) + push.x; const r = (keys.l ? 1 : 0) - (keys.r ? 1 : 0), far = Math.max(1, Math.hypot(f, s)), go = near1(f || s ? 13 : 11, dt);
      pace.f = mix(pace.f, f / far, go); pace.s = mix(pace.s, s / far, go); pace.r = mix(pace.r, r, near1(14, dt)); me.a += pace.r * dt * 1.9;
      f = pace.f; s = pace.s; const n = Math.hypot(f, s); if (n < .01) return;
      const v = dt * (fast ? 2.7 : 2), sin = Math.sin(me.a), cos = Math.cos(me.a), [w, near, end] = FREE[seat], ox = me.x, oz = me.z;
      me.x = clamp(me.x + (-sin * f + cos * s) * v, -w, w); me.z = clamp(me.z + (-cos * f - sin * s) * v, near, end);
      if (n > .2 && Math.hypot(me.x - ox, me.z - oz) > v * n * .2) stride(dt, n);
    }
    function stride(dt, k) { me.step += dt * 1.9; me.sway = mix(me.sway, k, near1(8, dt)); if (me.step > 1) { me.step -= 1; call('sound', 'foot'); } }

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
    let lunges = Math.floor(Math.random() * 3), guest = null, leaving = [], form = 0, talking = false, gestAt = 0, gest = null;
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
        g.style ??= lunges++ % 3; face(g, camera.position.x - p.x, camera.position.z - p.z, dt, 30); if (g.t > 1.1) g.gone = true;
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
        g.m.group.updateMatrixWorld(true); g.m.head.getWorldPosition(v1).sub(p); camera.getWorldDirection(v2); const k = Math.min(1, g.t / .3), e = g.style === 2 ? [0, .3, .3, .75, .75, 1][Math.floor(k * 5)] : k * k; // 0 lao thẳng, 1 chồm qua quầy, 2 giật từng nấc
        p.set(mix(g.from.x, camera.position.x + v2.x * .56 - v1.x, e), mix(g.from.y, camera.position.y + v2.y * .56 + .03 - v1.y, e), mix(g.from.z, camera.position.z + v2.z * .56 - v1.z, e)); if (g.style === 1) { p.y += Math.sin(k * PI) * .4; p.x += Math.sin(k * PI) * .5; }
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
    let made = 0, fillers = [], things = [], target = null, coming = null, seed = 1, passed = null;
    const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
    const RANGES = Room3D.RANGES || [[0, 419], [420, 469], [470, 999]], bayOf = no => Math.max(0, RANGES.findIndex(([a, b]) => +no >= a && +no <= b));
    function thing(no, item, red, slot) {
      const g = new T.Group(), body = Items3D.make(item), tag = Items3D.tag(no, red); g.add(body, tag);
      tag.position.copy(slot.tag).sub(slot.pos); g.position.copy(slot.pos); g.rotation.y = 0; body.rotation.y = PI; tag.rotation.y = PI; live.add(g); // kệ nhìn về phía người trực, tức -Z
      return { uid: ++made, no, item, red, slot, g, tag, home: true };
    }
    const lose = x => { if (!x) return; if (carry === x) setCarry(null); if (passed === x) passed = null; Items3D.drop(x.g); };
    function stockNight(s) {
      fillers.forEach(lose); fillers = []; seed = (Math.abs(s | 0) % 2147483000) + 7; const pool = Object.keys(Art.ITEMS).filter(k => k !== 'you' && k !== 'name');
      RANGES.forEach(([a, b], bay) => {
        const free = room.slots.filter(o => o.bay === bay).sort(() => rnd() - .5);
        for (let i = 0; i < 3; i++) { const no = Math.max(bay ? a : 103, a) + Math.floor(rnd() * (Math.min(b, 960) - Math.max(bay ? a : 103, a))); if (fillers.some(f => +f.no === no)) { i--; continue; } fillers.push(thing(String(no).padStart(4, '0'), pool[Math.floor(rnd() * pool.length)], false, free[i])); }
      });
    }
    function stock(x, red, tk) {
      if (carry && fillers.includes(carry)) shelve(); fillers.forEach(f => f.put && berth(f)); things.forEach(lose); things = []; target = null; coming = null; if (passed) lose(passed); passed = null; if (!x) return;
      for (const f of fillers) f.g.visible = f.no !== x.no && f.no !== tk?.no;
      const taken = new Set(fillers.map(f => f.slot)), free = bay => room.slots.filter(o => o.bay === bay && !taken.has(o));
      const put = (no, item, r) => { const list = free(bayOf(no)), s = list[Math.floor(rnd() * list.length)]; if (!s) return null; taken.add(s); const o = thing(no, item, r, s); things.push(o); return o; };
      target = put(x.no, x.item, red);
      const near = x.no.slice(0, 3) + (+x.no[3] + 1) % 10; // món mồi: lệch đúng một chữ số
      if (hard && near !== tk?.no && !fillers.some(f => f.no === near)) put(near, x.item, false);
    }
    let hard = false, fast = false, warm = null, warmKid = false;
    // dựng sẵn vật liệu dạng quỷ, để lúc nó hoá quỷ hình không khựng
    const FOES = [{ hair: 'long', hairc: '#0b0b0d', cloth: 'aodai', color: 'cream', face: 'drown', age: 30 }, { hair: 'thin', hairc: '#c9c4b8', cloth: 'uniform', color: 'navy', face: 'grin', age: 71 }, { hair: 'bun', hairc: '#3a2a22', cloth: 'baba', color: 'plum', face: 'claw', age: 58 }, { hair: 'fringe', hairc: '#0b0b0d', cloth: 'hoodie', color: 'red', face: 'drown', age: 9, kid: 1 }];
    let foe = Math.floor(Math.random() * 4);
    function preheat(look) { // look: đúng con quỷ vừa bị xử sai; không có thì lấy lần lượt trong danh sách
      if (haunter) return; if (warm) { live.remove(warm.group); warm.dispose(); } foe = (foe + 1) % FOES.length; const l = look || FOES[foe]; warmKid = !!l.kid;
      warm = People3D.create({ ...l, skin: 'z', face: ['drown', 'grin', 'claw'].includes(l.face) ? l.face : ['drown', 'grin', 'claw'][foe % 3] }, { glow: 1, noShadow: 1, fingers: 6, kid: l.kid }); warm.group.visible = false; live.add(warm.group); renderer.compile(scene, camera);
    }
    function setCarry(x) {
      if (carry === x) return; carry = x;
      if (x) { rig.add(x.g); x.g.rotation.set(.12, PI - .2, 0); x.g.scale.setScalar(.62); x.tag.position.set(.13, .12, -.13); x.home = false; } call('held', x);
    }
    function shelve() { const x = carry; if (!x) return; setCarry(null); if (x === passedFrom) toHatch(x); else berth(x); }
    function berth(x) { x.tag.position.copy(x.slot.tag).sub(x.slot.pos); live.add(x.g); x.g.position.copy(x.slot.pos); x.g.rotation.set(0, 0, 0); x.g.scale.setScalar(1); x.home = true; x.put = false; }
    /* Bấm vào mặt quầy thì đặt món đang cầm xuống đó, bấm vào kệ thì cất về chỗ cũ, bấm vào chính món đồ cũng là bỏ xuống. nx, ny từ -1 tới 1. */
    const ray = new T.Raycaster(), v2d = new T.Vector2();
    function setDown(nx = 0, ny = 0) {
      const x = carry; if (!x || trip || haunter) return false; ray.setFromCamera(v2d.set(nx, ny), camera); const o = ray.ray.origin, d = ray.ray.direction, mine = ray.intersectObject(x.g, true).length > 0;
      const k = (TOP - o.y) / d.y, hx = o.x + d.x * k, hz = o.z + d.z * k, top = k > 0 && Math.abs(hx) < 1.6 && hz > .3 && hz < 1.45;
      if ((seat === 'all' || seat === 'both') && !away() && (top || mine)) {
        setCarry(null); live.add(x.g); x.g.position.set(clamp(top ? hx : me.x + .3, -1.25, 1.25), TOP, clamp(top ? hz : .95, .5, 1)); x.g.rotation.set(0, PI, 0); x.g.scale.setScalar(.85); x.tag.position.set(-.1, .05, -.12); x.home = x.put = true; call('sound', 'put'); return true;
      }
      const s = (4.1 - o.z) / d.z, sy = o.y + d.y * s; if (mine || away() && s > 0 && sy > 0 && sy < 2.5) { drop(); return true; } return false;
    }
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

    /* ---------- thứ không có trong danh sách khách ----------
       Dùng lại hình quỷ dựng sẵn ở preheat(). Trả về Promise xong khi nó đã đi, hoặc null nếu lúc này không có chỗ cho nó. */
    let haunter = null;
    const black = v => document.documentElement.classList.toggle('black', v), close = v => document.documentElement.classList.toggle('boo', v), gloom = v => document.documentElement.classList.toggle('gloom', v);
    function endProwl() { if (!haunter) return; const h = haunter; haunter = null; warm.group.visible = false; if (h.kind === 'ring') stage.remove('ringing'); black(false); close(false); gloom(false); h.done(); }
    /* Mỗi kiểu: at() đặt chỗ, trả false nếu lúc này không hợp; go() chạy từng khung, trả về có hiện hình không.
       Trong kho: behind đứng sau lưng, shelf mặt kẹt giữa kệ chỗ món vừa nhấc, hang treo ngược từ trần lúc quay ra.
       Ở quầy, giữa hai khách: dark cúp điện tiến lại, rise bật lên từ gầm quầy, rush chạy từ sân mưa vào, ring chuông điện thoại rồi đứng cạnh máy. */
    const atCounter = () => !guest && leaving.length < 2, turnBack = () => { if (away()) me.a += turnTo(me.a, 0); };
    const HAUNT = {
      behind: {
        at(p, sin, cos) { p.set(clamp(me.x + sin * 1.15, -1.15, 1.15), 0, me.z + cos * 1.15); return p.z >= 1.5 && p.z <= 3.4 && Math.hypot(p.x - me.x, p.z - me.z) >= .8 && 'behind'; }, // không thì sau lưng là mặt quầy hoặc vách
        go(h, p, c) {
          camera.getWorldDirection(v2); const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz);
          if (d > 1.9 || h.t > 16) { endProwl(); return false; } if ((v2.x * dx + v2.z * dz) / d > .8) pounce(h); return true; // đi xa hay mãi không quay lại thì nó thôi
        }
      },
      shelf: { at(p, sin, cos, x) { if (!x?.slot || !away()) return false; p.set(x.slot.pos.x, x.slot.pos.y + .14 - (warmKid ? 1.15 : 1.6), 4.42); return 'peek'; }, go(h) { if (h.t > .6) pounce(h); return true; } },
      hang: {
        at(p, sin, cos) { if (away()) return false; p.set(me.x - sin * .85, 3.6, me.z - cos * .85); return 'steps'; },
        go(h, p, c) { if (h.t < .75) return false; if (!h.n) { h.n = 1; call('scared', 'slam'); } h.flip = 1; p.y = mix(4.4, c.y + (warmKid ? 1.2 : 1.62), Math.min(1, (h.t - .75) / .1)); if (h.t > 1.35) pounce(h); return true; }
      },
      dark: {
        desk: 1, at() { gloom(true); return 'cut'; },
        go(h, p) { // chớp ba lần, mỗi lần gần hơn một bước
          const AT = [[.7, 1, -2.7], [1.45, 1.62, -1.25], [2.05, 2.2, -.15]], hit = AT.findIndex(([a, b]) => h.t >= a && h.t < b); black(hit < 0);
          if (hit >= 0) { p.set([-1.5, .55, me.x * .5][hit], 0, AT[hit][2]); if (h.n <= hit) { h.n = hit + 1; call('scared', 'zap'); turnBack(); } }
          if (h.t > 2.75) { p.set(me.x * .6, 0, .05); pounce(h); } return hit >= 0;
        }
      },
      rise: { desk: 1, at(p) { p.set(clamp(me.x * .5, -.6, .6), -1.8, .02); turnBack(); return 'knock2'; }, go(h, p) { if (h.t < 1.3) return false; if (!h.n) { h.n = 1; call('scared', 'slam'); } p.y = mix(-1.8, 0, Math.min(1, (h.t - 1.3) / .13)); if (h.t > 1.75) pounce(h); return true; } },
      rush: { desk: 1, at(p) { p.copy(WAY[0]); turnBack(); return 'steps'; }, go(h, p) { const k = clamp((h.t - .8) / 1.15, 0, 1); if (!h.n && k) { h.n = 1; call('scared', 'shriek'); } path.getPoint(k * k, p); h.walk = 1; if (k === 1) pounce(h); return h.t > .3; } },
      ring: { desk: 1, at(p) { p.set(-.95, 0, .06); turnBack(); return 'ring'; }, go(h) { if (!h.n && h.t > 1) { h.n = 1; call('scared', 'ring'); } stage.toggle('ringing', h.t < 1.9); black(h.t > 1.9 && h.t < 2.2); if (h.t > 2.2 && h.n < 2) { h.n = 2; call('scared', 'peek'); } if (h.t > 2.85) pounce(h); return h.t > 2.2; } }
    };
    function prowl(kind, x) {
      const H = HAUNT[kind]; if (!H || haunter || calm || !shown || !warm || trip || seat === 'back' || H.desk && !atCounter() || guest?.mode === 'lunge' || stage.contains('fiend')) return null;
      const g = warm.group; g.scale.setScalar(1); g.rotation.set(0, 0, 0); const cue = H.at(g.position, Math.sin(me.a), Math.cos(me.a), x); if (!cue) return null;
      return new Promise(done => { haunter = { kind, t: 0, n: 0, done, lunge: 0, style: lunges++ % 3 }; call('scared', cue); });
    }
    function pounce(h) { h.lunge = .001; h.from = warm.group.position.clone(); shake = 1.3; gloom(false); black(false); close(true); call('scared', ['boo', 'boo2', 'boo3'][h.style]); }
    function stalk(t, dt) {
      const h = haunter, g = warm.group, p = g.position, c = camera.position; h.t += dt; let show, power = 0;
      if (h.lunge) { // lao tới sát mặt rồi tối om
        h.lunge += dt; const end = .62 + h.style * .12; show = h.lunge < end; black(!show || (h.style === 1 ? h.lunge > .12 && h.lunge < .24 : h.lunge > .3 && h.lunge < .35)); if (h.lunge > end + .43) return endProwl();
      } else { show = HAUNT[h.kind].go(h, p, c); if (haunter !== h) return; }
      g.visible = show; if (!show) return;
      g.rotation.set(0, Math.atan2(c.x - p.x, c.z - p.z), h.flip ? PI : 0);
      warm.update(t, dt, { demon: 1, reach: h.walk && !h.lunge ? 0 : 1, walk: h.walk && !h.lunge ? 1 : 0, lit: true, lookX: 0, lookY: .04, calm });
      if (h.lunge) {
        g.updateMatrixWorld(true); warm.head.getWorldPosition(v1).sub(p); camera.getWorldDirection(v2); const k = Math.min(1, h.lunge / (h.style === 1 ? .2 : .16)), e = h.style === 1 ? +(k > .6) : k * k; // kiểu 1: tắt phụt một cái, sáng lại đã ở sát mặt
        p.set(mix(h.from.x, c.x + v2.x * .44 - v1.x, e), mix(h.from.y, c.y + v2.y * .44 + .07 - v1.y, e), mix(h.from.z, c.z + v2.z * .44 - v1.z, e)); if (h.style === 2) p.x += Math.sin(k * PI) * .6; if (k === 1) p.x += Math.sin(t * 91) * .03;
        power = Math.random() > .3 ? 7 : 1;
      } else if (h.kind !== 'behind') power = 6;
      if (power) { warm.head.getWorldPosition(v1); aim(c.x + .25, c.y - .55, c.z, v1.x, v1.y, v1.z, power); renderer.shadowMap.needsUpdate = true; }
    }

    /* ---------- mèo mun mua ở tạp hoá ---------- */
    let cat = null, catAt = -9;
    function setCat(v) {
      if (cat) { trash(cat.g); cat = null; } if (!v) return;
      const g = new T.Group(), fur = new T.MeshStandardMaterial({ color: 0x1b1b20, roughness: .82 }), eye = new T.MeshStandardMaterial({ color: 0xffd257, emissive: 0xffb52e, emissiveIntensity: .9 });
      const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1, m = fur) => { const b = new T.Mesh(new T.SphereGeometry(r, 20, 14), m.clone()); b.position.set(x, y, z); b.scale.set(sx, sy, sz); b.castShadow = true; g.add(b); return b; };
      ball(.075, 0, .075, -.02, .92, 1, 1.15); ball(.055, 0, .125, .02, .9, 1.25, .9); const head = new T.Group(); head.position.set(0, .205, .045); g.add(head);
      const part = b => { head.add(b); return b; }; part(ball(.05, 0, 0, 0, 1.08, .92, .95)); part(ball(.02, 0, -.014, .04, 1.2, .8, .8));
      for (const s of [-1, 1]) { const ear = new T.Mesh(new T.ConeGeometry(.02, .045, 4), fur.clone()); ear.position.set(s * .032, .05, 0); ear.rotation.z = -s * .28; head.add(ear); part(ball(.0095, s * .019, .006, .042, 1, .8, .6, eye)).name = 'eye'; ball(.018, s * .028, .018, .06, .9, 1, 1.5); }
      const tail = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, .03, -.08), V(.09, .02, -.09), V(.12, .025, 0), V(.07, .02, .07)]), 20, .012, 8), fur.clone()); g.add(tail);
      g.position.set(.86, TOP, .66); g.rotation.y = .5; live.add(g); cat = { g, head, tail, eyes: head.children.filter(o => o.name === 'eye') };
    }
    function purr(t) { const k = clamp(1 - (t - catAt) / 2.6, 0, 1); cat.g.scale.set(1 + k * .12, 1 + k * .3 + Math.sin(t * 2.1) * .012, 1 + k * .1); cat.g.position.x = .86 + (k > .2 ? Math.sin(t * 70) * .002 : 0); cat.head.rotation.y = k > 0 ? -1.9 * Math.min(1, k * 3) : Math.sin(t * .5) * .5; for (const e of cat.eyes) { e.scale.y = k > 0 ? 1.25 : Math.sin(t * .9) > .985 ? .1 : .8; e.material.emissiveIntensity = .9 + k * 2.6; } }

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
    spot('phone', { obj: items.phone, y: .1, r: .16, label: () => 'Nhấc máy', act: () => call('phone'), show: () => front() && !!call('calling'), hot: () => stage.contains('ringing') });
    spot('lamp', { pos: () => home.lamp, y: .04, r: .11, label: () => torchUp ? 'Đặt đèn pin xuống' : 'Cầm đèn pin', act: () => takeLamp(!torchUp), show: () => front() && !!home.lamp && !stage.contains('lit') });
    spot('rules', { obj: items.rules, y: .02, r: .15, label: () => 'Đọc nội quy', act: () => call('rules'), show: () => seat !== 'front' });
    spot('bell', { obj: items.bell, y: .06, r: .09, label: () => 'Bấm chuông', act: () => call('act', 'bell'), show: shop });
    spot('stub', { pos: () => ticket?.position, y: .01, r: .11, label: () => 'Xem phiếu', act: () => lift('stub'), show: () => !!ticket && slip >= 1 && !heldPaper.stub && !carry });
    spot('book', { pos: () => ledger?.position, y: .03, r: .15, label: () => 'Tra sổ', act: () => lift('book'), show: () => !!ledger && !heldPaper.book && !carry });
    if (room.stamp) spot('stamp', { obj: room.stamp, y: .05, r: .08, label: () => 'Đóng dấu từ chối', act: () => call('act', 'refuse'), show: shop });
    spot('guest', { pos: () => guest && v1.set(guest.m.group.position.x, 1.3, guest.m.group.position.z + .2), r: .24, label: () => carry ? 'Đưa cho khách' : 'Hỏi khách', act: () => carry ? call('act', 'give') : call('ask'), show: () => front() && shop() && guest.mode === 'stay', hot: () => !!carry });
    spot('home', { pos: () => carry?.slot && carry !== passedFrom && !carry.home ? carry.slot.pos : null, y: .1, r: .15, label: () => 'Cất lại', act: drop, show: () => seat !== 'front' && !!carry, far: 2.9 });
    spot('hatch', { pos: () => room.at?.hatch, y: .12, r: .17, label: () => seat === 'front' ? 'Nhận đồ từ kho' : 'Chuyển đồ ra quầy', act: () => seat === 'front' ? pick(passed) : call('act', 'give'), show: () => seat === 'front' ? !!passed : seat === 'back' && !!carry && shop(), hot: () => true });
    spot('monitor', { pos: () => room.at?.monitor, r: .2, label: () => `Phóng to · Còn ${call('cells') ?? 0} pin`, act: () => call('lamp'), show: () => seat === 'back' && shop() && !stage.contains('zoom') });
    spot('mate', { tag: 1, pos: () => mate && v1.set(mate.x, 1.35, mate.z), r: .16, label: () => mate.name, act: () => call('knock'), show: () => !!mate && (seat === 'front' || seat === 'back') && !carry && seen() });
    // chỉ thấy nhau khi tầm mắt lọt qua ô chuyền tay
    function seen() { const h = room.at?.hatch, d = mate.z - me.z; if (!h || Math.abs(d) < .1) return false; return Math.abs(me.x + (mate.x - me.x) * (h.z - me.z) / d - h.x) < .33; }
    function touchables() { return [...things, ...fillers]; }
    function shelfSpots() {
      const want = new Set(touchables().filter(x => x.home && x.g.visible)); for (const [id, s] of spots) if (s.thing && !want.has(s.thing)) { s.el?.remove(); spots.delete(id); }
      for (const x of want) { const id = 'k' + x.uid; if (!spots.has(id)) spot(id, { thing: x, pos: () => x.g.position, y: .12, r: .15, label: () => carry ? 'Đổi' : 'Cầm', act: () => pick(x), show: () => seat !== 'front' && shop(), far: 2.9 }); }
    }
    function button(s) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'spot'; b.dataset.id = s.id; b.innerHTML = '<i></i>' + (s.tag ? '<span></span>' : ''); layer.append(b); s.el = b;
      b.onclick = e => { e.stopPropagation(); if (!moved) use(s); if (e.detail) b.blur(); }; return b;
    }
    function layout() {
      if (!layer) return; const W = Fit.w, H = Fit.h, f = H / 2 / Math.tan(camera.fov * PI / 360), touch = matchMedia('(pointer:coarse)').matches; let near = null, nd = 1e9; const aim3 = locked(), busy = trip || stage.contains('scare') || haunter && (haunter.kind !== 'behind' || haunter.lunge) || guest?.mode === 'lunge' || game.classList.contains('tasking') || game.classList.contains('reading');
      shelfSpots();
      for (const s of spots.values()) {
        let ok = !busy && s.show(), p = null;
        if (ok) { p = s.obj ? s.obj.getWorldPosition(v2) : (p = s.pos()) && v2.copy(p); ok = !!p; }
        if (ok) { v2.y += s.y; const d = v2.distanceTo(camera.position); v2.applyMatrix4(camera.matrixWorldInverse); const z = -v2.z; ok = z > .2 && d < (s.far || 3.4); if (ok) { const x = W / 2 + v2.x / z * f, y = H / 2 - v2.y / z * f, r = Math.max(touch ? 24 : 16, s.r / z * f); ok = x > -r * .4 && x < W + r * .4 && y > 0 && y < H; if (ok) {
          const el = s.el || button(s), gap = Math.hypot(x - W / 2, y - H * .5), q = gap + (s.hot?.() && !aim3 ? -400 : 0); if (q < nd && (!aim3 || gap < r + (carry ? 2 : 26))) { nd = q; near = s; }
          if (Math.abs(x - (s.x || 0)) + Math.abs(y - (s.yy || 0)) + Math.abs(r - (s.rr || 0)) > .6 || s.off) { s.x = x; s.yy = y; s.rr = r; el.style.transform = `translate(${(x - r).toFixed(1)}px,${(y - r).toFixed(1)}px)`; const px = Math.round(2 * r) + 'px'; if (s.px !== px) el.style.width = el.style.height = s.px = px; }
          const l = s.label(); if (s.text !== l) { s.text = l; if (s.tag) el.lastChild.textContent = l; el.setAttribute('aria-label', s.thing ? `Món số ${s.thing.no}: ${Art.ITEMS[s.thing.item][0]}` : l); } el.classList.toggle('hot', !!s.hot?.()); el.classList.toggle('far', !!s.thing && s !== best);
          if (s.off !== false) { s.off = false; el.hidden = false; }
        } } }
        if (!ok && s.off !== true) { s.off = true; if (s.el) s.el.hidden = true; }
      }
      if (best !== near) { best?.el?.classList.remove('near'); best = near; best?.el?.classList.add('near'); }
    }

    /* ---------- chuột, tay chạm, phím ---------- */
    /* Nhìn quanh như Minecraft: vuốt hay rê sang phải thì quay sang phải, đưa lên thì ngước lên.
       Máy tính: di chuột là quay, không phải giữ nút. Vào ca là khoá chuột ngay, Esc thì tạm dừng.
       Lúc chưa khoá được (trình duyệt đòi bấm một cái đã, hoặc cấm hẳn) thì con trỏ vẫn hiện để bấm thẳng vào đồ, đưa ra gần mép thì màn hình quay theo. */
    let drag = null, moved = false, ours = false, retry = 0, fresh = 0; // fresh: vừa khoá chuột xong, trình duyệt có thể báo vài cú giật lớn, bỏ qua tới lúc này
    const locked = () => document.pointerLockElement === game;
    const look = (dx, dy, k) => { trip = null; turn.a -= dx * k; turn.p = clamp(me.p + turn.p - dy * k, -1.25, 1.1) - me.p; };
    const needMouse = () => !!document.querySelector('dialog[open]') || ['reading', 'tasking', 'asking'].some(c => game.classList.contains(c)) || !!$('#acts .opt') || on.papersNeedMouse?.() && (heldPaper.stub || heldPaper.book) || !!document.activeElement?.matches?.('input,textarea');
    const lock = () => { if (locked() || !game.requestPointerLock || !matchMedia('(pointer:fine)').matches) return; try { game.requestPointerLock()?.catch?.(() => { }); } catch { } };
    const hover = { on: false, x: 0, y: 0 }, atEdge = v => Math.sign(v) * clamp((Math.abs(v) - .62) / .36, 0, 1) ** 1.5;
    const asking = () => game.classList.contains('asking');
    function use(s) { if (asking() && s.id !== 'guest') call('ask'); s.act(); } // làm việc khác thì cất bảng câu hỏi đi
    function pointerLock() { // mỗi khung hình: chỗ nào cần con trỏ thì thả ra, xong việc thì khoá lại
      if (asking() && (keys.f || keys.b || keys.s || keys.d || spots.get('guest')?.off)) call('ask'); // quay đi hoặc bước đi cũng vậy
      if (locked() && (!shown || needMouse())) { ours = shown; document.exitPointerLock(); }
      else if (ours && shown && !needMouse() && !locked() && time > retry && time > down && navigator.userActivation?.isActive !== false) { retry = time + .4; lock(); }
    }
    document.addEventListener('pointerlockchange', () => { const l = locked(); fresh = l ? performance.now() + 250 : 0; game.classList.toggle('aim', l); mouse.x = mouse.y = 0; hover.on = false; hover.x = NaN; if (l) ours = false; else if (!ours && shown) { ours = true; retry = time + 1.3; call('pause'); } }); // bấm Esc: trình duyệt chỉ cho khoá lại sau hơn một giây
    document.addEventListener('mousemove', e => { if (!locked()) return; if (Math.abs(e.movementX) + Math.abs(e.movementY) > (performance.now() < fresh ? 60 : 400)) return; look(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0023 * (call('speed') || 1)); });
    /* Lúc khoá chuột, nhấn xuống là dùng món đồ ngay. Nhả ra trình duyệt còn gửi thêm một cú click: bỏ nó đi, không thì món vừa cầm bị đặt xuống liền.
       Lúc chưa khoá thì đợi bấm xong mới khoá, để cú click còn trúng đúng món đang trỏ. */
    let used = false, down = 0;
    addEventListener('pointerdown', e => { used = false; if (e.pointerType === 'mouse') down = Infinity; }, true);
    for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => { if (down) down = time + .08; }, true);
    addEventListener('click', e => { if (used && e.isTrusted) { used = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    game.addEventListener('mousedown', e => { if (locked() && !e.button) { e.preventDefault(); used = true; const n = $('#bNext'); if (n) n.click(); else if (best) use(best); else if (heldPaper.stub || heldPaper.book) api.dropPapers(); else setDown(); } else if (locked() && e.button === 2) call('lamp'); });
    game.addEventListener('contextmenu', e => e.preventDefault());
    game.addEventListener('pointerdown', e => {
      if (!shown || locked() || drag || e.pointerType === 'mouse' || e.target.closest('button:not(.spot),input,a,#rulesPane,#radio,#task,#stick')) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; moved = false;
    });
    addEventListener('pointermove', e => {
      if (!shown || locked() || push.id === e.pointerId) return;
      if (e.pointerType === 'mouse') {
        const still = e.clientX === hover.x && e.clientY === hover.y, near = Math.hypot(e.clientX - hover.x, e.clientY - hover.y) < innerWidth / 2; hover.x = e.clientX; hover.y = e.clientY; // lúc khoá và nhả, trình duyệt báo con trỏ nhảy về góc (0,0)
        hover.on = (asking() || !needMouse()) && !e.target.closest?.('button:not(.spot),#acts,#hud,#radio,#docs .doc'); if (still || !near) hover.on = false; mouse.x = hover.on ? hover.x / innerWidth * 2 - 1 : 0; mouse.y = hover.on ? hover.y / innerHeight * 2 - 1 : 0; return;
      }
      if (!drag || drag.id !== e.pointerId) return;
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 5) { moved = true; drag.x = e.clientX; drag.y = e.clientY; } if (!moved) return;
      look(e.clientX - drag.x, e.clientY - drag.y, clamp(6 / innerWidth, .0052, .008) * (call('speed') || 1)); drag.x = e.clientX; drag.y = e.clientY;
    });
    document.documentElement.addEventListener('mouseleave', () => { hover.on = false; });
    // vuốt để nhìn thì đừng tính là bấm; bấm vào khoảng trống trong cảnh thì khoá chuột
    game.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } else if (shown && game.classList.contains('asking') && !e.target.closest('button,#acts,#radio,#hud,#speech')) call('ask'); else if (shown && !needMouse() && !e.target.closest('button,input,a,#docs .doc,#acts,#radio,#hud,#speech')) { if (heldPaper.stub || heldPaper.book) api.dropPapers(); else if (!setDown(e.clientX / Fit.w * 2 - 1, 1 - e.clientY / Fit.h * 2)) call('skip'); lock(); } }, true);
    const letGo = e => { if (drag?.id === e.pointerId) { drag = null; setTimeout(() => moved = false); } };
    addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
    const stick = $('#stick'), knob = stick?.querySelector('i');
    const halt = () => { push.x = push.y = 0; push.id = null; if (knob) knob.style.transform = ''; };
    function steer(e) {
      const b = stick.getBoundingClientRect(), R = b.width / 2; let x = (e.clientX - b.left - R) / (R * .8), y = (b.top + R - e.clientY) / (R * .8); const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
      knob.style.transform = `translate(${(x * R * .52).toFixed(1)}px,${(-y * R * .52).toFixed(1)}px)`; const m = clamp((Math.min(1, n) - .14) / .86, 0, 1); if (m) trip = null; const h = Math.hypot(x, y) || 1; push.x = x / h * m; push.y = y / h * m;
    }
    stick?.addEventListener('pointerdown', e => { if (push.id !== null) return; e.preventDefault(); push.id = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch { } steer(e); });
    stick?.addEventListener('pointermove', e => { if (push.id === e.pointerId) steer(e); });
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) stick?.addEventListener(k, e => { if (push.id === e.pointerId) halt(); });
    $('#pad')?.addEventListener('contextmenu', e => e.preventDefault());
    const MOVE = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 's', KeyD: 'd', ArrowLeft: 'l', ArrowRight: 'r' };
    function key(e, down) {
      if (!shown) return false; const m = MOVE[e.code]; if (m) { if (down && trip) trip = null; keys[m] = down ? 1 : 0; return true; } if (!down || e.repeat) return false;
      switch (e.code) { case 'KeyL': if (seat !== 'back' && !torchUp) { takeLamp(true); return true; } return false; case 'KeyQ': if (!setDown()) drop(); return true; case 'KeyC': lift('both'); return true; case 'KeyR': call('rules'); return true; case 'KeyE': if (best) use(best); return true; }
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
      const bob = Math.sin(me.step * PI * 2) * .013 * me.sway * still0, mx = lean.x = mix(lean.x, drag ? 0 : mouse.x, Math.min(1, dt * 7)), my = lean.y = mix(lean.y, drag ? 0 : mouse.y, Math.min(1, dt * 7)); me.bob = bob;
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
      if (haunter) stalk(t, dt); if (cat) purr(t);
      game.classList.toggle('inStore', place() === 'store');
      if (on.pose) call('pose', { x: me.x, z: me.z, a: me.a, h: carry?.item || '', e: ge, m: trip || keys.f || keys.b || keys.s || keys.d || push.x || push.y ? 1 : 0 });
    }
    const flick = t => calm ? 1 : 1 - (Math.sin(t * 23) > .985 ? .5 : 0) - Math.sin(t * 7) * .02;
    let offHook = false;

    /* ---------- mặt ngoài ---------- */
    function show(v) {
      if (shown === v) return; shown = v; ours = v && !locked(); retry = 0; hover.on = false; hover.x = NaN; mouse.x = mouse.y = 0; lay(v ? tall() ? NARROW : SPREAD : null); live.visible = rig.visible = v; room.show(v);
      items.stub.visible = items.book.visible = items.parcel.visible = !v; items.rules.visible = items.lamp.visible = true; for (const k in keys) keys[k] = 0;
      if (!v) { endProwl(); sweep(); papers(null); setStill(null); setMate(null); game.classList.remove('reading'); $('#hint') && ($('#hint').textContent = ''); beam.intensity = 0; camera.rotation.order = 'YXZ'; }
    }
    function setSeat(s, o = {}) {
      const same = seat === s; seat = s; if (o.side) side = o.side; const split = s === 'front' || s === 'back'; room.split?.(split ? 1 : 0);
      if (same && !o.force) return; if (carry) shelve();
      rulesHome();
      if (screenMat && s !== 'back') { room.screen.material = screenMat; screenMat = null; } noise = 1; focus = 0;
      go('desk', null, !!o.quick);
    }
    const api = {
      on, show, draw, key, prowl, mark: preheat, hiss() { catAt = time; }, go, give, end, lunge, papers, receive, pose, gesture, drop, lift, layout,
      open(o = {}) { calm = !!on.calm?.(); sweep(); papers(null); setStill(null); hard = !!o.hard; fast = !!o.fast; endProwl(); setCat(!!o.cat); stockNight(o.seed || 1); dress(o.look); room.banner?.(o.title || '', o.sub || ''); room.board?.(o.board || ''); stampAt = 9; offHook = false; go('desk', null, true); preheat(); },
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
