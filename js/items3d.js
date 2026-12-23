/* Món đồ thất lạc trên kệ. Đáy đặt ở y=0, mặt trước nhìn về +Z, gói trong khung rộng 0,30 cao 0,36 m.
   Khối cùng độ bóng được gộp thành một lưới, nên mỗi món chỉ tốn vài lượt vẽ. */
window.Items3D = (() => {
  const T = window.THREE, PI = Math.PI;
  if (!T) return {};
  const { sin, cos } = Math, shared = new Set();
  const keep = m => { shared.add(m); return m; };
  const phong = (shininess, specular) => keep(new T.MeshPhongMaterial({ vertexColors: true, shininess, specular, side: T.DoubleSide }));
  const MATTE = phong(12, 0x2a2622), SHINY = phong(72, 0xa89c88);
  const GLASS = keep(new T.MeshPhongMaterial({ color: 0x9fd8cc, transparent: true, opacity: .3, shininess: 90, specular: 0xffffff, depthWrite: false }));
  const GLOW = keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false }));

  // Mỗi hàm vẽ nhận (chất liệu, màu, vị trí...). Chất liệu: MATTE, SHINY, GLOW, GLASS.
  function kit() {
    const g = new T.Group(), lots = new Map(), at = new T.Object3D(), V = T.Vector3;
    function put(m, color, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, base) {
      at.position.set(x, y, z); at.rotation.set(rx, ry, rz); at.scale.set(sx, sy, sz); at.updateMatrix();
      const matrix = at.matrix.clone(); if (base) matrix.premultiply(base);
      if (!lots.has(m)) lots.set(m, []);
      lots.get(m).push({ geo, color, matrix });
    }
    const api = {
      g, put,
      box: (m, c, x, y, z, w, h, d, ...r) => put(m, c, new T.BoxGeometry(w, h, d), x, y, z, ...r),
      tube: (m, c, x, y, z, r1, r2, h, ...r) => put(m, c, new T.CylinderGeometry(r1, r2, h, 24), x, y, z, ...r),
      ball: (m, c, x, y, z, r, sx = 1, sy = 1, sz = 1) => put(m, c, new T.SphereGeometry(r, r < .02 ? 8 : 16, r < .02 ? 6 : 11), x, y, z, 0, 0, 0, sx, sy, sz),
      ring: (m, c, x, y, z, r, t, ...a) => put(m, c, new T.TorusGeometry(r, t, r < .01 ? 4 : 6, r < .01 ? 8 : 24), x, y, z, ...a),
      turn: (m, c, x, y, z, pts, ...a) => put(m, c, new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 28), x, y, z, ...a),
      line: (m, c, r, pts, ...a) => put(m, c, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new V(...p))), Math.max(6, pts.length * 3), r, 5), ...a),
      face(paint, x, y, z, w, h, rx = 0, ry = 0, rz = 0) {
        const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: Station3D.canvas(320, Math.round(320 * h / w), paint) }));
        o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o;
      },
      done() {
        for (const [m, parts] of lots) { const o = new T.Mesh(Station3D.merge(parts), m); if (m === GLOW) o.name = 'glow'; if (m === GLASS) o.renderOrder = 2; g.add(o); for (const p of parts) p.geo.dispose(); }
        // Căn đáy về 0, giữa theo chiều ngang, thu lại nếu lỡ to hơn ô kệ.
        const box = new T.Box3().setFromObject(g), size = box.getSize(new V()), k = Math.min(1, .3 / size.x, .35 / size.y, .38 / size.z);
        const root = new T.Group(); g.scale.setScalar(k); g.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
        root.add(g); root.userData.size = size.multiplyScalar(k); return root;
      }
    };
    return api;
  }
  const text = (c, t, x, y, size, color = '#33251d', width = 300, font = '700 @px Oswald,"Arial Narrow",Arial') => { c.fillStyle = color; c.font = font.replace('@', size); c.textAlign = 'center'; c.fillText(t, x, y, width); };
  document.fonts?.load('400 30px "Patrick Hand"', 'tiếng cười');
  const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const disc = (c, color, x, y, rx, ry = rx) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
  const stroke = (c, color, width, ...pts) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); };
  function age(c, w, h, a = .3) {  // giấy ố
    for (let i = 0; i < 9; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 70, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(98,66,28,${a * Math.random()})`); g.addColorStop(1, 'rgba(98,66,28,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  }

  const build = {
    // Ô mở, nằm nghiêng trên mép tán và móc cán.
    umbrella(k) {
      const N = 8, R = .15, H = .085, pos = [], idx = [], ribs = [];
      for (let i = 0; i < N * 4; i++) for (let j = 0; j <= 6; j++) {
        const a = i / (N * 4) * 2 * PI, s = j / 6, bay = Math.abs(sin(a * N / 2)), r = R * sin(s * PI / 2) * (1 - .1 * bay * s * s);
        pos.push(cos(a) * r, H * cos(s * PI / 2) + .018 * bay * s * s, sin(a) * r);
      }
      for (let i = 0; i < N * 4; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j, b = (i + 1) % (N * 4) * 7 + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const dome = new T.BufferGeometry(); dome.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); dome.setIndex(idx); dome.computeVertexNormals();
      const tilt = new T.Matrix4().makeRotationFromEuler(new T.Euler(.62, 0, .5)), P = (m, c, geo, ...a) => k.put(m, c, geo, a[0] || 0, a[1] || 0, a[2] || 0, 0, 0, 0, 1, 1, 1, tilt);
      const tube = (r, pts) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 5, r, 7);
      P(MATTE, 0x23272f, dome);
      for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, x = cos(a), z = sin(a); ribs.push([x, z]); P(SHINY, 0x5d6469, tube(.0018, [[0, H + .002, 0], [x * R * .5, H * .87 + .002, z * R * .5], [x * R * .87, H * .5, z * R * .87], [x * R, .001, z * R]])); }
      for (const [x, z] of ribs) P(SHINY, 0x8b9296, tube(.0014, [[0, -.03, 0], [x * R * .3, .02, z * R * .3], [x * R * .62, H * .74, z * R * .62]]));
      P(SHINY, 0xb9b4a4, new T.CylinderGeometry(.0035, .0035, .2, 8), 0, 0, 0); P(SHINY, 0xb9b4a4, new T.CylinderGeometry(.002, .005, .028, 8), 0, H + .012, 0);
      P(SHINY, 0x9a5a2c, tube(.0085, [[0, -.09, 0], [0, -.15, 0], [.004, -.178, 0], [.024, -.194, 0], [.044, -.18, 0], [.047, -.16, 0]])); P(SHINY, 0xc79a45, new T.CylinderGeometry(.0095, .0095, .008, 12), 0, -.092, 0);
    },
    jar(k) {
      k.tube(GLASS, 0xffffff, 0, .098, 0, .073, .073, .19); k.ring(SHINY, 0x9dc9be, 0, .006, 0, .069, .005, PI / 2); k.ring(SHINY, 0x9dc9be, 0, .19, 0, .069, .004, PI / 2);
      k.tube(MATTE, 0x8f3d22, 0, .207, 0, .074, .074, .03); k.tube(MATTE, 0xb86a3a, 0, .2235, 0, .06, .066, .006);
      const wave = []; for (let i = 0; i <= 18; i++) wave.push([-.056 + i * .0062, .1 + sin(i * 1.45) * .05 * sin(i / 18 * PI), sin(i * .7) * .018]);
      k.line(GLOW, 0xff5a3c, .0036, wave); for (let i = 0; i < 9; i++) k.ball(GLOW, 0xffc4a2, sin(i * 2.4) * .042, .035 + i * .016, cos(i * 1.7) * .035, .0022);
      k.box(MATTE, 0xe6dabb, 0, .036, .0745, .07, .034, .001); k.box(MATTE, 0x4a372a, 0, .04, .0755, .05, .003, .001); k.box(MATTE, 0x4a372a, -.008, .031, .0755, .034, .003, .001);
    },
    photo(k) {
      const L = -.17; k.box(SHINY, 0x6d3f1c, 0, .14, 0, .216, .272, .014, L); for (const s of [-1, 1]) { k.box(SHINY, 0x9a6430, s * .099, .1415, .009, .02, .272, .012, L); k.box(SHINY, 0x9a6430, 0, .14 + s * .125, .009 - s * .0213, .216, .02, .012, L); }
      k.box(MATTE, 0x3a2414, 0, .10, -.055, .05, .2, .006, .32);
      k.face((c, w, h) => {
        rect(c, '#d8c79f', 0, 0, w, h); rect(c, '#6f8f82', 20, 20, w - 40, h - 40); rect(c, '#57736a', 20, h * .66, w - 40, h * .3);
        disc(c, '#1d2126', 206, h + 18, 72, 150); disc(c, '#c79a78', 200, h * .39, 33, 42); disc(c, '#17120f', 203, h * .315, 36, 25); stroke(c, '#eee6d4', 15, [201, h * .54], [204, h * .68]); disc(c, '#7c2219', 203, h * .56, 9, 6);
        disc(c, '#ece7da', 112, h + 20, 78, 158); disc(c, '#efeade', 112, h * .43, 54, 70); disc(c, '#f8f5ea', 114, h * .43, 31, 41);
        c.fillStyle = '#d8c79f'; c.fillRect(0, h - 20, w, 20); c.fillRect(0, 0, 20, h); c.fillRect(w - 20, 0, 20, h); age(c, w, h, .4);
        stroke(c, '#efe8d4', 2, [70, 20], [150, h * .5], [120, h - 20]);
      }, 0, .1425, .0095, .184, .236, L);
    },
    clock(k) {
      const gold = 0xc99a42; k.turn(SHINY, gold, 0, .092, 0, [[0, -.016], [.07, -.014], [.084, -.006], [.088, .002], [.084, .01], [.076, .013], [.074, .010]], PI / 2);
      k.tube(SHINY, gold, 0, .188, 0, .011, .013, .02); k.ring(SHINY, gold, 0, .212, 0, .018, .0042);
      k.face((c, w) => {
        c.clearRect(0, 0, w, w); disc(c, '#efe6cb', 160, 160, 160); disc(c, '#e2d6b4', 160, 160, 84);
        for (let i = 0; i < 60; i++) { c.save(); c.translate(160, 160); c.rotate(i * PI / 30); rect(c, '#2a1d14', -1, -154, i % 5 ? 2 : 5, i % 5 ? 8 : 14); c.restore(); }
        for (let i = 0; i < 12; i++) text(c, 'XII I II III IV V VI VII VIII IX X XI'.split(' ')[i], 160 + sin(i * PI / 6) * 113, 172 - cos(i * PI / 6) * 113, 32);
        stroke(c, '#1d1510', 9, [160, 160], [214, 122]); stroke(c, '#1d1510', 6, [160, 160], [250, 196]); disc(c, '#8a1f18', 160, 160, 9); stroke(c, '#5a493a88', 2, [40, 90], [150, 150], [200, 270]);
      }, 0, .092, .0118, .146, .146).material.transparent = true;
      for (let i = 0; i < 46; i++) { const u = i / 45, v = Math.min(1, u / .5), a = Math.max(0, u - .5) * 7; k.ring(SHINY, gold, u < .5 ? .016 + sin(v * PI * .5) * .085 : .101 - (1 - cos(a)) * .09, u < .5 ? .226 - v * v * .22 : .006, .004 + v * .03 + sin(a) * .03, .0058, .0017, i % 2 ? PI / 2 : .3, i * .5, 0); }
      k.box(MATTE, 0x2a1d17, 0, .012, -.012, .07, .024, .05);
    },
    sandal(k) {
      const outline = () => { const s = new T.Shape(); s.moveTo(-.03, -.09); s.bezierCurveTo(-.04, -.03, -.03, .0, -.046, .045); s.bezierCurveTo(-.058, .1, -.02, .122, .008, .12); s.bezierCurveTo(.05, .115, .054, .07, .044, .03); s.bezierCurveTo(.034, -.01, .042, -.05, .034, -.09); s.bezierCurveTo(.026, -.125, -.022, -.125, -.03, -.09); return s; };
      const sole = (d, b) => new T.ExtrudeGeometry(outline(), { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 12 });
      const base = new T.Matrix4().makeRotationFromEuler(new T.Euler(-1.02, .0, .42)), put = (m, c, geo, z) => k.put(m, c, geo, 0, 0, z, 0, 0, 0, 1, 1, 1, base);
      put(MATTE, 0x8e2a24, sole(.012, .004), 0); put(MATTE, 0xe0604a, sole(.006, .003), .016);
      const strap = pts => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 20, .0075, 8);
      put(SHINY, 0xf1d9a0, strap([[-.047, .012, .02], [-.034, .045, .05], [.004, .078, .054], [.004, .082, .026]]), 0); put(SHINY, 0xf1d9a0, strap([[.045, .008, .02], [.036, .042, .05], [.006, .078, .054], [.004, .082, .026]]), 0);
      k.put(SHINY, 0xf2b632, new T.SphereGeometry(.012, 12, 8), .004, .074, .062, 0, 0, 0, 1, 1, .7, base); for (let i = 0; i < 6; i++) k.put(MATTE, 0xfff3d8, new T.SphereGeometry(.008, 10, 8), .004 + sin(i * PI / 3) * .015, .074 + cos(i * PI / 3) * .015, .058, 0, 0, 0, 1, 1, .5, base);
    },
    letter(k) {
      const L = -.26; k.box(MATTE, 0xd9cba4, 0, .088, -.002, .262, .176, .006, L); k.box(MATTE, 0x5b3a24, 0, .02, -.03, .16, .04, .03);
      k.face((c, w, h) => {
        rect(c, '#efe3c1', 0, 0, w, h); for (let i = -1; i < 40; i++) { c.fillStyle = i % 2 ? '#a4322d' : '#35596b'; for (const [x, y, a, b] of [[i * 24, 0, 13, 9], [i * 24, h - 9, 13, 9], [0, i * 24, 9, 13], [w - 9, i * 24, 9, 13]]) c.fillRect(x, y, a, b); }
        c.fillStyle = '#e2d3aa'; c.beginPath(); c.moveTo(9, 9); c.lineTo(160, 126); c.lineTo(w - 9, 9); c.fill(); stroke(c, '#94815b', 3, [9, 9], [160, 126], [w - 9, 9]); stroke(c, '#b5a57e', 2, [9, h - 9], [122, 98]); stroke(c, '#b5a57e', 2, [w - 9, h - 9], [198, 98]); age(c, w, h, .35);
      }, 0, .0885, .0018, .258, .172, L);
      k.put(SHINY, 0x9c231c, new T.CylinderGeometry(.019, .021, .007, 14), 0, .076, .0085, PI / 2 + L); k.put(SHINY, 0xb9382d, new T.TorusGeometry(.011, .0024, 6, 16), 0, .077, .0122, L);
    },
    keys(k) {
      const steel = 0xbcb8aa, gold = 0xd0a047, one = (a, color, z, len) => {
        const base = new T.Matrix4().makeRotationZ(a).setPosition(sin(a) * .036, .215 - cos(a) * .036, z), p = (geo, x, y, ...r) => k.put(SHINY, color, geo, x, y, 0, r[0] || 0, r[1] || 0, r[2] || 0, 1, 1, 1, base);
        p(new T.TorusGeometry(.024, .0085, 8, 22), 0, -.028); p(new T.CylinderGeometry(.0062, .0062, len, 10), 0, -.05 - len / 2); p(new T.CylinderGeometry(.0095, .0095, .008, 10), 0, -.058);
        for (const [y, w] of [[0, .026], [.014, .017], [.026, .023]]) p(new T.BoxGeometry(w, .008, .007), w / 2, -.045 - len + y);
      };
      k.ring(SHINY, steel, 0, .215, 0, .038, .0042); one(-.52, gold, .008, .095); one(-.05, steel, 0, .11); one(.44, gold, -.008, .09);
      k.box(MATTE, 0x9a2b22, .062, .185, .016, .03, .052, .004, 0, .2, .7); k.line(SHINY, steel, .0016, [[.03, .235, 0], [.045, .222, .012], [.046, .205, .016]]);
      k.box(MATTE, 0x4a2d1b, 0, .012, -.02, .17, .024, .05); k.box(MATTE, 0x4a2d1b, 0, .13, -.028, .02, .25, .014); k.tube(SHINY, steel, 0, .25, -.008, .0035, .0035, .04, PI / 2);
    },
    tape(k) {
      const L = -.2; k.box(MATTE, 0x23272a, 0, .092, 0, .27, .172, .024, L); k.box(MATTE, 0x34393c, 0, .026, .017, .17, .046, .012, L);
      k.face((c, w, h) => {
        rect(c, '#23272a', 0, 0, w, h); rect(c, '#eadfbd', 16, 14, w - 32, h - 66); rect(c, '#c4472f', 16, 58, w - 32, 13); rect(c, '#d98b32', 16, 74, w - 32, 7); text(c, 'tiếng cười, mùa hè', 160, 46, 30, '#2b3d60', 270, '400 @px "Patrick Hand",Arial');
        rect(c, '#15181a', 72, 88, 176, 50); for (const x of [104, 216]) { disc(c, '#e9e2cc', x, 113, 19); disc(c, '#23272a', x, 113, 9); for (let i = 0; i < 6; i++) { c.save(); c.translate(x, 113); c.rotate(i * PI / 3); rect(c, '#23272a', -2, -17, 4, 7); c.restore(); } } rect(c, '#5b3f2b', 134, 98, 52, 30); for (const x of [10, w - 10]) for (const y of [10, h - 10]) disc(c, '#6d7474', x, y, 5); age(c, w, h, .22);
      }, 0, .0945, .0125, .264, .166, L);
      for (const s of [-1, 1]) k.tube(MATTE, 0x0b0c0d, s * .055, .024, .026, .006, .006, .004, PI / 2 + L); k.line(MATTE, 0x4a2f22, .0022, [[.05, .01, .025], [.09, .004, .05], [.03, .005, .07], [-.05, .003, .062], [-.1, .004, .085]]);
    },
    bear(k) {
      const fur = 0x86552f, dark = 0x6b4224, pale = 0xc79b6b;
      k.ball(MATTE, fur, 0, .095, 0, .08, 1, 1.12, .84); k.ball(MATTE, pale, 0, .088, .033, .052, 1, 1.12, .72); k.ball(MATTE, fur, 0, .222, .005, .066, 1.06, .95, .95);
      for (const s of [-1, 1]) { k.ball(MATTE, fur, s * .055, .278, 0, .025, 1, 1, .6); k.ball(MATTE, pale, s * .055, .277, .009, .016, 1, 1, .5); k.ball(MATTE, dark, s * .086, .128, .016, .032, .8, 1.55, .9); k.ball(MATTE, dark, s * .055, .034, .068, .038, .9, .9, 1.45); k.ball(MATTE, pale, s * .055, .036, .119, .024, 1, 1, .3); }
      k.ball(MATTE, pale, 0, .206, .055, .031, 1.05, .82, .8); k.ball(SHINY, 0x120d0b, 0, .219, .08, .0105, 1.2, .8, .7); k.line(MATTE, 0x241611, .0018, [[0, .212, .083], [0, .2, .081], [-.012, .192, .077]]); k.line(MATTE, 0x241611, .0018, [[0, .2, .081], [.012, .192, .077]]);
      k.ball(SHINY, 0x0d0a09, -.026, .238, .059, .0095); for (const s of [-1, 1]) k.line(MATTE, 0x120d0b, .0026, [[.016, .238 + s * .011, .062], [.038, .238 - s * .011, .056]]);
      k.line(MATTE, 0xefe2c4, .0016, [[-.01, .15, .062], [.006, .115, .068], [-.004, .07, .066]]); for (let i = 0; i < 5; i++) k.box(MATTE, 0xefe2c4, -.003 + sin(i) * .003, .142 - i * .016, .0675, .016, .002, .002);
      k.box(MATTE, 0xa32a21, -.019, .162, .062, .036, .024, .012, 0, 0, .2); k.box(MATTE, 0xa32a21, .019, .162, .062, .036, .024, .012, 0, 0, -.2); k.ball(MATTE, 0x7e1d17, 0, .162, .068, .0095);
    },
    lunch(k) {
      const steel = 0xb4bfbb; for (let i = 0; i < 3; i++) { k.tube(SHINY, [0x86bdac, 0xe8dfc6, 0xe8dfc6][i], 0, .044 + i * .068, 0, .08, .078, .06); k.tube(SHINY, steel, 0, .077 + i * .068, 0, .083, .083, .007); }
      k.turn(SHINY, 0x86bdac, 0, .218, 0, [[.081, 0], [.079, .008], [.062, .018], [.03, .024], [0, .025]]); k.ball(SHINY, 0x23211e, 0, .25, 0, .013, 1, .8, 1);
      for (const s of [-1, 1]) { k.box(SHINY, steel, s * .087, .118, 0, .005, .226, .02); k.box(SHINY, steel, s * .087, .236, 0, .012, .014, .024); } k.line(SHINY, steel, .0058, [[-.087, .23, 0], [-.084, .275, 0], [-.05, .315, 0], [0, .325, 0], [.05, .315, 0], [.084, .275, 0], [.087, .23, 0]]); k.line(MATTE, 0x2c2a26, .0098, [[-.035, .3205, 0], [0, .325, 0], [.035, .3205, 0]]);
      for (let i = 0; i < 5; i++) k.ball(MATTE, 0xb83129, sin(i * 1.257) * .0155, .112 + cos(i * 1.257) * .0155, .0785, .0105, 1, 1, .35); k.ball(MATTE, 0xe2b13c, 0, .112, .0805, .007, 1, 1, .4); for (const s of [-1, 1]) k.ball(MATTE, 0x4d7a4e, s * .033, .097, .0725, .012, 1.4, .6, .3);
    },
    // Soi vào không thấy mình: trong gương có người khác đang nhắm mắt.
    mirror(k) {
      const gold = 0xbe9140; k.put(SHINY, gold, new T.TorusGeometry(.081, .0105, 10, 34), 0, .235, 0, 0, 0, 0, 1, 1.18, 1); k.put(SHINY, 0x6c4c1c, new T.CylinderGeometry(.08, .08, .008, 30), 0, .235, -.007, PI / 2, 0, 0, 1, 1, 1.18);
      for (let i = 0; i < 12; i++) k.ball(SHINY, gold, sin(i * PI / 6) * .09, .235 + cos(i * PI / 6) * .106, 0, .0085);
      const glass = k.face((c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#8fb3b0'); g.addColorStop(.45, '#31504f'); g.addColorStop(1, '#0f2223'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        disc(c, '#0a1415', 168, h * .42, 78, 104); disc(c, '#0a1415', 168, h * .78, 92, 120); disc(c, '#9fb0a4', 168, h * .47, 48, 70); for (const s of [-1, 1]) { c.strokeStyle = '#1b2c2b'; c.lineWidth = 5; c.beginPath(); c.arc(168 + s * 21, h * .43, 13, .25, 2.9); c.stroke(); } stroke(c, '#4b2626', 5, [152, h * .58], [168, h * .585], [185, h * .57]);
        c.fillStyle = '#ffffff30'; c.beginPath(); c.moveTo(30, 0); c.lineTo(120, 0); c.lineTo(20, h); c.lineTo(-60, h); c.fill(); stroke(c, '#e7f4f0', 2.4, [250, 0], [206, 120], [236, 190], [196, h]); stroke(c, '#e7f4f0', 1.6, [206, 120], [120, 160]);
      }, 0, .235, .0025, .15, .15 * 1.18); glass.geometry.dispose(); glass.geometry = new T.CircleGeometry(.075, 34); glass.scale.y = 1.18; glass.material.emissive.setHex(0x101c1c);
      k.turn(SHINY, gold, 0, 0, 0, [[0, 0], [.012, .003], [.0165, .014], [.011, .028], [.0095, .07], [.0125, .1], [.009, .118], [.02, .135], [.028, .142]]);
      k.box(MATTE, 0x3b2316, 0, .012, -.03, .11, .024, .07); k.box(MATTE, 0x3b2316, 0, .09, -.034, .03, .17, .012);
    },
    radio(k) {
      k.box(SHINY, 0x8a2f22, 0, .098, 0, .27, .17, .076); k.box(SHINY, 0x4e1812, 0, .008, 0, .25, .016, .07); k.box(SHINY, 0xc79a45, 0, .185, 0, .272, .007, .078); k.box(SHINY, 0xc79a45, 0, .012, .0385, .27, .005, .003);
      k.face((c, w, h) => {
        rect(c, '#d8c79c', 0, 0, w, h); disc(c, '#241a15', 86, h / 2, 76); for (let i = 0; i < 11; i++) { const y = h / 2 - 60 + i * 12, r = Math.sqrt(4900 - (y - h / 2) ** 2); rect(c, '#cbb98c', 86 - r, y, r * 2, 5); } c.strokeStyle = '#b98f42'; c.lineWidth = 6; c.beginPath(); c.arc(86, h / 2, 76, 0, 7); c.stroke();
        rect(c, '#2b1f19', 176, 14, 132, 58); rect(c, '#f1dfa6', 181, 19, 122, 48); text(c, '88  94  100  106', 242, 44, 19, '#3a2a20', 112); rect(c, '#b8301f', 262, 19, 4, 48); for (let i = 0; i < 12; i++) rect(c, '#3a2a20', 188 + i * 9.6, 52, 2, i % 3 ? 7 : 12); text(c, 'SAO ĐÊM', 242, 98, 24, '#7c241a', 120); age(c, w, h, .3);
      }, 0, .1, .0386, .25, .15);
      for (const x of [.045, .096]) { k.tube(SHINY, 0x2b1f19, x, .05, .045, .0175, .0195, .016, PI / 2); k.box(SHINY, 0xe8dcbc, x, .058, .0535, .003, .011, .002); }
      k.tube(SHINY, 0xd0ccbe, .098, .262, -.028, .0022, .0032, .17, 0, 0, -.34); k.ball(SHINY, 0xd0ccbe, .1265, .342, -.028, .005); k.line(SHINY, 0xc9c4b2, .005, [[-.1, .186, 0], [-.095, .214, 0], [0, .222, 0], [.06, .214, 0], [.066, .186, 0]]);
    },
    cage(k) {
      const w = 0xb98a48, wood = 0x7b4b22; k.tube(MATTE, wood, 0, .012, 0, .108, .112, .024); for (const y of [.09, .185]) k.ring(SHINY, w, 0, y, 0, .098, .003, PI / 2);
      for (let i = 0; i < 16; i++) { const a = i * PI / 8 + .1, x = cos(a) * .098, z = sin(a) * .098; if (i === 4) continue; k.line(SHINY, w, .0024, [[x, .02, z], [x, .185, z], [x * .86, .24, z * .86], [x * .45, .278, z * .45], [0, .29, 0]]); }
      k.ball(SHINY, w, 0, .294, 0, .009); k.ring(SHINY, w, 0, .318, 0, .018, .0032); k.tube(MATTE, wood, 0, .115, 0, .0048, .0048, .19, 0, 0, PI / 2);
      k.tube(SHINY, 0xdfe3d6, -.05, .036, .03, .016, .012, .02); for (const [x, z, a] of [[.03, .045, .6], [.055, .01, 2]]) k.box(MATTE, 0xf2efe2, x, .027, z, .036, .002, .009, 0, a);
      // cửa lồng mở
      k.line(SHINY, w, .0024, [[.02, .03, .096], [.02, .085, .096]]); k.put(SHINY, w, new T.TorusGeometry(.03, .0024, 6, 4), .062, .058, .118, 0, -.5, PI / 4); k.line(SHINY, w, .002, [[.062, .034, .118], [.062, .082, .118]]);
    },
    // Thẻ nhân viên, ô tên bị cào mất.
    name(k) {
      const L = -.22; k.box(SHINY, 0xe9e3cc, 0, .094, 0, .262, .172, .006, L); k.box(MATTE, 0x4a2d1b, 0, .018, -.012, .2, .036, .05); k.box(SHINY, 0xaeb3ac, 0, .184, -.021, .036, .02, .012, L);
      k.face((c, w, h) => {
        rect(c, '#f1ead2', 0, 0, w, h); rect(c, '#1b5a4c', 0, 0, w, 52); text(c, 'BẾN XE LIÊN TỈNH', 160, 38, 30, '#f1ead2'); rect(c, '#8fa39a', 16, 68, 88, 112); disc(c, '#2b3432', 60, 190, 42, 48); disc(c, '#c9b69c', 60, 116, 24, 31); disc(c, '#14100e', 60, 98, 27, 17); c.save(); c.beginPath(); c.rect(0, 180, w, h); c.clip(); rect(c, '#f1ead2', 0, 180, w, h); c.restore();
        for (let i = 0; i < 13; i++) stroke(c, i % 2 ? '#1a1412' : '#efe7cf', 4, [38 + Math.random() * 44, 88 + Math.random() * 50], [38 + Math.random() * 44, 92 + Math.random() * 54]);
        text(c, 'TÊN', 134, 92, 22, '#6b5a48'); rect(c, '#bcae8d', 116, 100, 188, 40); for (let i = 0; i < 30; i++) stroke(c, i % 3 ? '#231a15' : '#e9dfc4', 3.4, [118 + Math.random() * 176, 103 + Math.random() * 33], [130 + Math.random() * 170, 104 + Math.random() * 34]); text(c, 'TRỰC ĐÊM', 176, 172, 26, '#a4322d', 130); age(c, w, h, .3);
      }, 0, .0945, .0042, .254, .164, L);
      k.line(MATTE, 0xa2281f, .0045, [[-.008, .19, -.024], [-.06, .225, -.03], [-.115, .16, -.01], [-.128, .06, .03], [-.09, .006, .06], [0, .005, .078], [.09, .006, .06], [.128, .06, .03], [.115, .16, -.01], [.06, .225, -.03], [.008, .19, -.024]]);
    },
    year(k) {
      const L = -.13; k.box(MATTE, 0xe9dfc2, 0, .135, -.006, .216, .262, .022, L); k.box(MATTE, 0x8f261d, 0, .247, -.034, .222, .05, .028, L);
      k.face((c, w, h) => {
        rect(c, '#f1e8cf', 0, 0, w, h); rect(c, '#a4322d', 0, 0, w, 74); text(c, 'NĂM CŨ', 160, 57, 50, '#fbeed2');
        for (let r = 0; r < 6; r++) for (let q = 0; q < 6; q++) { const x = 38 + q * 49, y = 112 + r * 48; text(c, r * 6 + q + 1 > 31 ? '' : r * 6 + q + 1, x, y + 10, 27, '#4b3f34', 40); if (r * 6 + q < 31) { stroke(c, '#a8241b', 5, [x - 15, y - 15], [x + 14, y + 13]); stroke(c, '#a8241b', 5, [x + 14, y - 16], [x - 14, y + 14]); } }
        c.fillStyle = '#c5b487'; c.beginPath(); c.moveTo(w, h - 78); c.lineTo(w - 78, h); c.lineTo(w, h); c.fill(); c.fillStyle = '#fff8e2'; c.beginPath(); c.moveTo(w, h - 78); c.lineTo(w - 78, h); c.lineTo(w - 66, h - 62); c.fill(); age(c, w, h, .34);
      }, 0, .1365, .0062, .21, .25, L);
      for (const x of [-.066, 0, .066]) k.ring(SHINY, 0xaab0a8, x, .274, -.03, .013, .0032, 0, PI / 2); k.box(MATTE, 0x3b2316, 0, .11, -.05, .05, .22, .008, .26);
    },
    candy(k) {
      const gold = 0xdcab4c; k.tube(SHINY, 0xb4301f, 0, .062, 0, .104, .104, .112); for (const [y, h] of [[.008, .014], [.118, .014]]) k.tube(SHINY, gold, 0, y, 0, .1065, .1065, h); k.tube(MATTE, 0x5e3312, 0, .1255, 0, .098, .098, .002);
      k.face((c, w, h) => { rect(c, '#b4301f', 0, 0, w, h); c.fillStyle = '#efdcac'; c.beginPath(); c.moveTo(160, 6); c.lineTo(w - 6, h / 2); c.lineTo(160, h - 6); c.lineTo(6, h / 2); c.fill(); text(c, 'KẸO', 160, h / 2 + 30, 84, '#9c2318', 170); age(c, w, h, .25); }, 0, .064, .1055, .11, .082);
      const wrap = (x, z, c, a) => { k.ball(SHINY, c, x, .143, z, .0185, 1.25, .85, 1); for (const s of [-1, 1]) k.put(SHINY, c, new T.ConeGeometry(.013, .02, 8), x + cos(a) * s * .03, .143, z - sin(a) * s * .03, 0, a, s * PI / 2); };
      wrap(-.045, .035, 0x5fa588, .3); wrap(.03, .05, gold, -.5); wrap(.055, -.015, 0xdb7f78, .9); wrap(-.02, -.02, 0xe9e0c4, 1.4); wrap(-.06, -.04, 0xb4301f, -.2); k.put(SHINY, gold, new T.CylinderGeometry(.106, .106, .018, 28), .02, .15, -.09, 1.12);
    },
    // Hình nhân mặc đúng bộ đồ của người trực.
    you(k) {
      const cloth = 0xd8a441, dark = 0xa67a2b, skin = 0xe8cdb0, hair = 0x1d191b, jean = 0x34435b;
      k.turn(MATTE, cloth, 0, .03, 0, [[0, 0], [.056, .004], [.064, .02], [.06, .07], [.048, .112], [.03, .128], [0, .132]]); k.ring(MATTE, dark, 0, .156, .004, .032, .012, PI / 2 - .2); k.box(MATTE, dark, 0, .075, .061, .062, .03, .006, -.08);
      k.ball(MATTE, skin, 0, .212, 0, .052, .96, 1.06, .95); k.ball(MATTE, hair, 0, .23, -.008, .0555, 1.02, .9, 1); for (const [x, y, a] of [[-.03, .24, .5], [-.008, .246, .15], [.016, .245, -.2], [.036, .236, -.6]]) k.put(MATTE, hair, new T.ConeGeometry(.016, .045, 7), x, y, .044, PI - .35, 0, a);
      for (const s of [-1, 1]) { k.ball(MATTE, cloth, s * .066, .11, .014, .023, .85, 2, .95); k.ball(MATTE, skin, s * .062, .063, .032, .0135); k.ball(MATTE, jean, s * .03, .03, .062, .027, .92, .85, 2.1); k.ball(MATTE, 0xe6dfcc, s * .03, .028, .122, .019, 1, 1.25, .9); k.ball(SHINY, 0x0c0909, s * .019, .206, .0475, .0068); }
      k.line(MATTE, 0x4b2020, .0018, [[-.014, .185, .0455], [0, .182, .048], [.014, .185, .0455]]); for (let i = 0; i < 4; i++) k.box(MATTE, 0x4b2020, -.0105 + i * .007, .1835, .0482, .0016, .008, .001);
      k.line(MATTE, 0xa2281f, .0022, [[-.03, .16, .03], [-.014, .13, .056], [0, .118, .062], [.014, .13, .056], [.03, .16, .03]]); k.box(MATTE, 0xf3ead0, 0, .102, .066, .046, .034, .003, -.08); k.box(MATTE, 0xa2281f, 0, .11, .0675, .034, .005, .002, -.08); k.box(MATTE, 0x4b3f34, 0, .098, .0685, .028, .003, .002, -.08);
    }
  };
  function make(id) { const k = kit(); (build[id] || build.letter)(k); const o = k.done(); o.name = id; return o; }

  // Thẻ kho: số viết to, thẻ đỏ thì đỏ hẳn cả tấm.
  function tag(no, red) {
    const map = Station3D.canvas(256, 158, (c, w, h) => {
      rect(c, red ? '#c81d12' : '#f0e8d0', 0, 0, w, h); for (let i = 0; i < 300; i++) rect(c, i % 2 ? '#3a1f0c18' : '#ffffff20', Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1.5);
      c.strokeStyle = red ? '#ffe3cf' : '#7a5f43'; c.lineWidth = 5; c.strokeRect(9, 9, w - 18, h - 18); disc(c, red ? '#5a0e08' : '#4a3827', 128, 25, 9); text(c, no, 128, 128, 96, red ? '#fff4e4' : '#231a14', 226, 'bold @px "Courier New",monospace');
    });
    const o = new T.Mesh(new T.PlaneGeometry(.17, .105), new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: red ? 0x7a2a20 : 0x3a372e, emissiveMap: map })); o.name = 'tag'; return o;
  }
  const drop = o => { o?.removeFromParent(); o?.traverse(x => { x.geometry?.dispose(); const m = x.material; if (m && !shared.has(m)) { m.map?.dispose(); m.dispose(); } }); };
  return { make, tag, drop, IDS: Object.keys(build) };
})();
