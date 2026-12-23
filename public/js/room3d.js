/* Phần chỉ có trong màn chơi 3D: sảnh chờ, sân bến mưa, cửa cuốn, vách ca đôi, đồ phụ trên quầy.
   Toạ độ mét, +Z đi từ sảnh vào kho, giống station3d.js. */
window.Room3D = (() => {
  const T = window.THREE, PI = Math.PI;
  if (!T) return {};
  const RANGES = [[0, 419], [420, 469], [470, 999]];
  const { sin, cos, min, max, random } = Math;
  const TITLE = '"Oswald","Arial Narrow",Arial,sans-serif';
  const clamp = n => max(0, min(1, n)), ease = k => k * k * (3 - 2 * k);
  const canvas = (w, h, paint) => Station3D.canvas(w, h, paint);

  // Gom khối cùng loại vật liệu thành một lưới duy nhất.
  const cube = new T.BoxGeometry(), dummy = new T.Object3D();
  function pen() {
    const parts = [];
    const put = (geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
      parts.push({ geo, color, matrix: dummy.matrix.clone() });
    };
    return {
      put,
      box: (color, x, y, z, w, h, d, rx, ry, rz) => put(cube, color, x, y, z, rx, ry, rz, w, h, d),
      tube: (color, x, y, z, r1, r2, h, rx, ry, rz, n = 14) => put(new T.CylinderGeometry(r1, r2, h, n), color, x, y, z, rx, ry, rz),
      line: (color, r, pts, n = 5) => put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pts.length * 4, r, n), color),
      mesh(material, parent) {
        const o = new T.Mesh(Station3D.merge(parts), material);
        parent?.add(o); return o;
      }
    };
  }

  /* ---------- Vẽ bề mặt ---------- */
  function speck(c, w, h, n, colors, long = 1) {
    for (let i = 0; i < n; i++) { c.fillStyle = colors[i % colors.length]; c.fillRect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 3 * long); }
  }
  // Mảng sơn bong: lộ vữa lốm đốm, mép trên tối, mép dưới bắt sáng.
  function flake(c, x, y, r, tone) {
    const n = 20 + r / 3 | 0, p = [], a1 = random() * 6, a2 = random() * 6, flat = 1 + random() * .9;
    for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, k = r * (.72 + .2 * sin(a * 2 + a1) + .14 * sin(a * 5 + a2) + (random() - .5) * .34); p.push([x + cos(a) * k * flat, y + sin(a) * k]); }
    const path = (dx, dy) => { c.beginPath(); p.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a + dx, b + dy)); c.closePath(); };
    path(0, 1.6); c.fillStyle = '#dfe2cb70'; c.fill();
    path(0, -1.3); c.fillStyle = '#0c141290'; c.fill();
    path(0, 0); c.fillStyle = tone; c.fill();
    if (r > 9) { c.save(); c.clip(); for (let i = 0; i < r * 2.4; i++) { c.fillStyle = i % 2 ? '#1a1f1a30' : '#d5d0b820'; c.fillRect(x + (random() - .5) * r * 3.6, y + (random() - .5) * r * 2, 1 + random() * r * .3, 1 + random() * 2); } c.restore(); }
  }
  function crack(c, x, y, len, color = '#0c1614a0') {
    c.strokeStyle = color; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y);
    let a = random() * 6.3;
    for (let i = 0; i < len; i++) { a += (random() - .5) * 1.3; x += cos(a) * 9; y += sin(a) * 9; c.lineTo(x, y); }
    c.stroke();
  }
  function drip(c, x, y, len, w, rgb) {
    const g = c.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, `rgba(${rgb},.5)`); g.addColorStop(.3, `rgba(${rgb},.24)`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w * .2, y + len); c.lineTo(x - w * .2, y + len); c.fill();
  }
  function mold(c, x, y, r, rgb, a = .3) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const say = (c, t, x, y, size, color, width = 999, font = TITLE, align = 'center', weight = 700) => {
    c.fillStyle = color; c.textAlign = align; c.font = `${weight} ${size}px ${font}`; c.fillText(t, x, y, width);
  };

  // Tường sảnh: vôi trắng xanh bong tróc, chân tường sơn dầu xanh thẫm. m: số mét rộng.
  function plaster(m) {
    const S = 236;
    return canvas(Math.round(m * S), Math.round(3.7 * S), (c, w, h) => {
      const dado = h - 1.12 * S;
      c.fillStyle = '#a7b3a2'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#2a5d52'; c.fillRect(0, dado, w, h - dado);
      for (let i = 0; i < 46; i++) mold(c, random() * w, random() * h, 60 + random() * 190, i % 2 ? '38,58,48' : '214,219,190', .13);
      speck(c, w, h, w * 7, ['#0a16120e', '#fffbe012', '#24382f18'], 14);
      c.fillStyle = '#123a33'; c.fillRect(0, dado - 5, w, 9); c.fillStyle = '#d6dcc02e'; c.fillRect(0, dado + 4, w, 2);
      const tones = ['#6b7065', '#797a6a', '#5c645b', '#686758'];
      // Bong nhiều sát trần, trên vạch sơn và ở chân tường.
      for (let i = 0; i < m * 52; i++) {
        const spot = i % 5, y = spot < 2 ? dado + (random() - .5) * 95 : spot < 4 ? h - Math.pow(random(), 2.2) * 210 : Math.pow(random(), 2) * h * .6;
        flake(c, random() * w, y, 2.5 + Math.pow(random(), 4) * 44, tones[i % 4]);
      }
      for (let i = 0; i < m * 3; i++) crack(c, random() * w, random() * h, 14 + random() * 26);
      for (let i = 0; i < m * 3.4; i++) drip(c, random() * w, random() < .6 ? 0 : dado, 120 + random() * 330, 10 + random() * 38, i % 3 ? '26,40,32' : '88,52,24');
      const low = c.createLinearGradient(0, h - 190, 0, h); low.addColorStop(0, '#07110f00'); low.addColorStop(1, '#07110fcc'); c.fillStyle = low; c.fillRect(0, h - 190, w, 190);
      const top = c.createLinearGradient(0, 0, 0, 210); top.addColorStop(0, '#08120fc4'); top.addColorStop(1, '#08120f00'); c.fillStyle = top; c.fillRect(0, 0, w, 210);
    });
  }
  function notice(c, x, y, w, h, title, tone, turn) {
    c.save(); c.translate(x, y); c.rotate(turn);
    c.fillStyle = '#07100e70'; c.fillRect(4, 5, w, h); c.fillStyle = tone; c.fillRect(0, 0, w, h);
    say(c, title, w / 2, 27, 23, '#8c261d', w - 14);
    c.fillStyle = '#3b3d37b0'; for (let i = 0; i < (h - 60) / 11; i++) c.fillRect(12, 42 + i * 11, (w - 24) * (.55 + random() * .45), 3.5);
    mold(c, w * random(), h * random(), w * .6, '86,62,28', .4); c.restore();
  }

  /* ---------- Dựng phòng ---------- */
  function build({ scene, station }) {
    const group = new T.Group(); group.name = 'room'; group.visible = false; scene.add(group);
    const { maps, lights } = station, basic = o => new T.MeshBasicMaterial(o);
    const paint = new T.MeshLambertMaterial({ vertexColors: true });
    const flat = new T.PlaneGeometry(), live = [];  // live: canvas có chữ, vẽ khi phông chữ tải xong
    function card(material, x, y, z, w, h, parent = group, ry = 0) {
      const o = new T.Mesh(flat, material); o.position.set(x, y, z); o.scale.set(w, h, 1); o.rotation.y = ry; parent.add(o); return o;
    }
    const add = (color, opacity) => basic({ map: maps.glow, color, opacity, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
    // Canvas vẽ lại được. paint nhận (c, w, h).
    function sheet(w, h, draw) {
      const map = canvas(w, h, draw), c = map.image.getContext('2d');
      const redraw = () => { c.clearRect(0, 0, w, h); draw(c, w, h); map.needsUpdate = true; };
      live.push(redraw); return { map, redraw };
    }

    /* Sảnh chờ */
    const WALL = -1.6, EDGE = -.35, WIDE = 6.6, JAMB = -3.3;
    const wallMap = plaster(WIDE);
    live.push(() => {
      const el = wallMap.image, c = el.getContext('2d'), h = el.height, S = h / 3.7, X = x => (x - EDGE) * S, Y = y => h - y * S;
      notice(c, X(3.16), Y(2.2), 84, 112, 'CẦN TÌM', '#cfcbaa', -.05);
      notice(c, X(3.2), Y(1.64), 92, 116, 'TUYỂN GẤP', '#d8c183', .05);
      notice(c, X(2.0), Y(1.4), 92, 66, 'THÔNG BÁO', '#c3c8b0', -.03);
      c.save(); c.translate(X(4.35), Y(1.7)); c.rotate(-.04); c.globalAlpha = .55; say(c, 'KHOAN CẮT BÊ TÔNG', 0, 0, 44, '#54211b', 330); say(c, 'GỌI LÀ CÓ', 0, 42, 34, '#54211b', 260); c.restore(); wallMap.needsUpdate = true;
    });
    const wallMat = new T.MeshLambertMaterial({ map: wallMap });
    const wall = card(wallMat, EDGE + WIDE / 2, 1.85, WALL, WIDE, 3.7); wall.receiveShadow = true; wall.name = 'shadowWall';
    const sideMap = plaster(2.4), sideMat = new T.MeshLambertMaterial({ map: sideMap });
    card(sideMat, JAMB - .8, 1.85, WALL, 1.6, 3.7); card(sideMat, JAMB - 1.35, 1.85, -1.5, 4.2, 3.7, group, PI / 2);
    const hall = pen();
    hall.box(0x5b655c, EDGE - .012, 1.85, WALL - .15, .024, 3.7, .30);          // cạnh tường cắt
    hall.box(0x3a4b44, (JAMB + EDGE) / 2, 3.2, WALL - .12, EDGE - JAMB, 1.08, .25); // đà cửa
    hall.box(0x16211e, (JAMB + EDGE) / 2, 2.645, WALL - .1, EDGE - JAMB, .05, .34);
    hall.box(0x24403a, EDGE - .05, 1.33, WALL + .02, .1, 2.66, .1); hall.box(0x24403a, JAMB + .05, 1.33, WALL + .02, .1, 2.66, .1);
    // Cửa xếp sắt kéo dở bên trái
    for (let i = 0; i < 9; i++) {
      const x = JAMB + .13 + i * .062; hall.box(0x121b19, x, 1.31, WALL + .01, .016, 2.6, .03);
      for (let j = 0; j < 6; j++) for (const s of [-1, 1]) hall.box(0x1d2a26, x + .031, .4 + j * .41, WALL + .03, .01, .2, .006, 0, 0, s * .3);
    }
    hall.box(0x101816, (JAMB + EDGE) / 2, .012, WALL + .01, EDGE - JAMB, .024, .06);
    // Ống điện, hộp cầu chì, bình cứu hoả
    hall.tube(0x3a4843, 2.6, 3.42, WALL + .03, .014, .014, 5.8, 0, 0, PI / 2, 8); hall.tube(0x3a4843, 1.61, 2.44, WALL + .02, .011, .011, 1.96, 0, 0, 0, 8);
    hall.box(0x4c5a53, 1.61, 1.36, WALL + .05, .16, .23, .1); hall.box(0x9d2a1d, 1.61, 1.39, WALL + .103, .045, .045, .01); hall.tube(0x3a4843, 1.61, .75, WALL + .02, .008, .008, 1.0, 0, 0, 0, 6);
    hall.tube(0x8e2118, 3.55, 1.05, WALL + .12, .075, .075, .42); hall.tube(0x1c1a18, 3.55, 1.31, WALL + .12, .022, .05, .09); hall.line(0x141414, .01, [[3.55, 1.33, WALL + .12], [3.68, 1.3, WALL + .14], [3.67, 1.0, WALL + .15]]);
    // Hàng ghế nhựa
    for (let i = 0; i < 4; i++) {
      const x = 1.95 + i * .56, c = i === 1 ? 0x8f2f22 : 0x2b5b70;
      hall.box(c, x, .47, WALL + .42, .48, .035, .44, .05); hall.box(c, x, .80, WALL + .19, .48, .46, .03, -.14); hall.box(0x10201e, x, .77, WALL + .212, .3, .05, .006, -.14);
      for (const s of [-1, 1]) hall.box(0x202c29, x + s * .2, .23, WALL + .4, .028, .46, .028);
    }
    hall.box(0x202c29, 2.79, .43, WALL + .4, 2.2, .04, .05);
    // Máng đèn tuýp treo lệch
    hall.box(0x2b3834, 2.42, 3.05, -1.02, 1.3, .06, .12, 0, 0, .045); hall.box(0x111a18, 1.9, 3.36, -1.02, .01, .66, .01); hall.box(0x111a18, 2.95, 3.38, -1.02, .01, .6, .01);
    hall.mesh(paint, group);
    const tube = card(basic({ color: 0xc9f5e6, side: T.DoubleSide }), 2.42, 3.005, -1.02, 1.2, .034); tube.rotation.z = .045;
    const tubeHalo = card(add(0x7fd6c6, .5), 2.42, 2.98, -.98, 2.5, .62); tubeHalo.rotation.z = .045;

    // Đồng hồ
    const clockAt = [1.61, 1.96], dial = sheet(256, 256, c => {
      const g = c.createRadialGradient(110, 100, 10, 128, 128, 128); g.addColorStop(0, '#e9e2c8'); g.addColorStop(.86, '#c6bd9c'); g.addColorStop(1, '#7d7458');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.translate(128, 128);
      for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * PI / 30); c.fillStyle = '#231d18'; c.fillRect(-(i % 5 ? 1 : 3.5), -116, i % 5 ? 2 : 7, i % 5 ? 7 : 17); c.restore(); }
      for (let i = 1; i <= 12; i++) say(c, i, sin(i * PI / 6) * 82, 12 - cos(i * PI / 6) * 82, 34, '#231d18', 60);
      say(c, 'BẾN XE', 0, 42, 13, '#8c261d'); c.setTransform(1, 0, 0, 1, 0, 0); mold(c, 180, 190, 90, '92,70,30', .4);
    }).map;
    const face = new T.Mesh(new T.CircleGeometry(.15, 36), new T.MeshLambertMaterial({ map: dial, emissive: 0x2c2a20, emissiveMap: dial })); face.position.set(...clockAt, WALL + .062); group.add(face);
    const clockBody = pen(); clockBody.tube(0x6d241a, ...clockAt, WALL + .03, .176, .176, .06, PI / 2, 0, 0, 36); clockBody.put(new T.TorusGeometry(.161, .014, 8, 36), 0x7d2c20, ...clockAt, WALL + .062); clockBody.mesh(paint, group);
    const pin = (w, h, color, z) => { const g = new T.Group(); g.position.set(...clockAt, WALL + z); const m = new T.Mesh(cube, basic({ color })); m.scale.set(w, h, .004); m.position.y = h / 2 - .02; g.add(m); group.add(g); return g; };
    const hourPin = pin(.014, .095, 0x14100d, .068), minutePin = pin(.009, .138, 0x14100d, .073);
    function clock(h, m) { minutePin.rotation.z = -m * PI / 30; hourPin.rotation.z = -(h % 12 + m / 60) * PI / 6; }
    clock(22, 0);

    // Bảng giờ xe, dòng cuối là chuyến cuối
    const LETTERS = 'AĂÂBCDĐEÊGHIKLMNOÔƠPQRSTUƯVXY0123456789';
    let lastBus = '', shown = '', flip = 1, flipStep = 0;
    const times = sheet(640, 440, (c, w, h) => {
      c.fillStyle = '#0d1f1d'; c.fillRect(0, 0, w, h); c.fillStyle = '#a92a1e'; c.fillRect(0, 0, w, 86); say(c, 'GIỜ XE CHẠY', w / 2, 64, 56, '#f6e7c6');
      [['HÀ NỘI', '22:15'], ['VINH', '23:40'], ['ĐÀ LẠT', '01:05'], [shown, '02:17']].forEach(([a, b], i) => {
        const y = 104 + i * 83, red = i === 3; c.fillStyle = '#142e2a'; c.fillRect(20, y, 420, 70); c.fillRect(452, y, 168, 70);
        say(c, a, 36, y + 53, 47, red ? '#ff5d3f' : '#cda963', 392, TITLE, 'left'); say(c, b, 536, y + 53, 47, red ? '#ff5d3f' : '#cda963', 156);
        c.fillStyle = '#050f0ea0'; c.fillRect(20, y + 34, 600, 3);
      });
      speck(c, w, h, 900, ['#00000030', '#ffffff10'], 5);
    });
    card(basic({ map: times.map, color: 0xb9b9b9 }), 2.44, 1.86, WALL + .075, 1.14, .784);
    const frame = pen(); frame.box(0x1c2926, 2.44, 1.86, WALL + .035, 1.21, .855, .07); frame.mesh(paint, group);
    function board(text) { text = String(text || '').toUpperCase(); if (text === lastBus) return; lastBus = text; flip = 0; flipStep = 0; if (!group.visible) { shown = text; flip = 1; times.redraw(); } }

    // Biển lối ra bến
    const exit = sheet(384, 96, (c, w, h) => { c.fillStyle = '#0e4a37'; c.fillRect(0, 0, w, h); c.strokeStyle = '#cfe9cf'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16); say(c, 'LỐI RA XE', w / 2, 70, 58, '#dcf3da', 340); });
    card(basic({ map: exit.map, color: 0x9fb8a8 }), -1.62, 2.84, WALL + .06, .92, .23); card(add(0x2fae7c, .2), -1.62, 2.82, WALL + .07, 1.9, .8);

    /* Sân bến */
    const yard = new T.Group(); group.add(yard);
    const asphalt = canvas(1024, 512, (c, w, h) => {
      c.fillStyle = '#2f3a3a'; c.fillRect(0, 0, w, h); speck(c, w, h, 15000, ['#0000002c', '#aebdb518', '#0a121230', '#ffffff10']);
      c.strokeStyle = '#a08a4666'; c.lineWidth = 7; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(80 + i * 180, 90); c.lineTo(10 + i * 180, 430); c.stroke(); }
      for (let i = 0; i < 15; i++) crack(c, random() * w, random() * h, 26, '#050b0cb0');
      for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? '#0c1b20c0' : '#16282dc0'; c.beginPath(); c.ellipse(random() * w, random() * h, 30 + random() * 90, 7 + random() * 20, 0, 0, 7); c.fill(); }
    });
    const ripple = canvas(256, 256, (c, w, h) => { c.fillStyle = '#808080'; c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? '#ffffff30' : '#00000030'; c.beginPath(); c.ellipse(random() * w, random() * h, 3 + random() * 22, 1 + random() * 4, 0, 0, 7); c.fill(); } });
    ripple.colorSpace = T.NoColorSpace; ripple.wrapS = ripple.wrapT = T.RepeatWrapping;
    const wetRoad = new T.MeshPhongMaterial({ map: asphalt, bumpMap: ripple, bumpScale: 2.2, specular: 0xb7a58c, shininess: 34 });
    const road = card(wetRoad, -5, .012, -7.75, 20, 8.5, yard); road.rotation.set(-PI / 2, 0, 0);
    const sky = basic({ fog: false, map: canvas(1024, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a171d'); g.addColorStop(.62, '#1c3339'); g.addColorStop(.84, '#3a4038'); g.addColorStop(1, '#141d1d'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) mold(c, random() * w, random() * h * .7, 50 + random() * 130, i % 2 ? '6,14,18' : '84,104,104', .16);
      for (let layer = 0; layer < 2; layer++) for (let x = -20; x < w;) {
        const b = 34 + random() * 74, t = h * (.62 + layer * .1) - random() * 86; c.fillStyle = layer ? '#070f12' : '#0f1d21'; c.fillRect(x, t, b, h - t); if (random() < .5) c.fillRect(x + b * .3, t - 18, 3, 18);
        if (!layer) for (let i = 0; i < 5; i++) { c.fillStyle = random() < .3 ? '#d9a55270' : '#0a1518'; c.fillRect(x + 6 + random() * (b - 14), t + 8 + random() * 70, 5, 7); } x += b + random() * 16;
      }
      c.strokeStyle = '#04090bdd'; c.lineWidth = 1.6; for (const y of [120, 136, 158]) { c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(w / 2, y + 62, w, y - 20); c.stroke(); }
      c.fillStyle = '#04090b'; for (const x of [190, 640]) { c.fillRect(x, 96, 8, h); c.fillRect(x - 32, 118, 72, 5); }
    }) });
    card(sky, -5, 3.4, -11.9, 24, 8, yard);
    card(add(0x3c5a5c, .5), -4.6, .9, -9.6, 17, 3.4, yard);  // hơi nước là là mặt sân
    // Xe buýt chết máy. Đầu xe nhìn về +Z rồi xoay cả cụm.
    const bus = new T.Group(); bus.position.set(-4.95, 0, -6.7); bus.rotation.y = .62; yard.add(bus);
    const b = pen(), L = 7.6, teal = 0x2f7468, cream = 0xb9b59a;
    b.box(teal, 0, .86, -L / 2, 2.4, .92, L); b.box(cream, 0, 1.36, -L / 2, 2.42, .12, L + .01); b.box(0x7b2a20, 0, 1.0, -L / 2, 2.415, .1, L + .008);
    b.box(teal, 0, 2.74, -L / 2, 2.4, .42, L); b.box(cream, 0, 2.99, -L / 2, 2.2, .1, L - .3);
    b.box(0x080f11, 0, 1.98, -L / 2, 2.3, 1.12, L - .12);
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.box(i ? teal : 0x24594f, s * 1.17, 1.98, -.06 - i * 1.24, .07, 1.14, .1);
    b.box(0x11191a, 0, .38, .02, 2.42, .2, .16); b.box(0x202c2c, 0, .62, .012, 1.0, .2, .04); b.box(teal, 0, 1.98, .0, .05, 1.1, .05);
    for (const s of [-1, 1]) {
      b.tube(0x0a0d0e, s * 1.02, .46, -1.5, .46, .46, .34, 0, 0, PI / 2, 18); b.tube(0x0a0d0e, s * 1.02, .46, -L + 1.7, .46, .46, .34, 0, 0, PI / 2, 18);
      b.tube(0x5e6b69, s * 1.2, .46, -1.5, .17, .17, .02, 0, 0, PI / 2, 10); b.tube(0x9fb0a8, s * .86, .74, .02, .15, .15, .05, PI / 2, 0, 0, 16);
      b.box(0x101617, s * 1.36, 2.2, .1, .14, .34, .08); b.box(0x101617, s * 1.27, 2.42, .06, .2, .03, .03); b.box(0x0b1012, s * .45, 1.62, .02, .5, .02, .02, 0, 0, s * .5);
    }
    b.mesh(new T.MeshPhongMaterial({ vertexColors: true, specular: 0x5d6a66, shininess: 40 }), bus);
    const plate = sheet(512, 96, (c, w, h) => { c.fillStyle = '#0a0d0c'; c.fillRect(0, 0, w, h); say(c, 'CHUYẾN CUỐI   02:17', w / 2, 68, 52, '#d88a2c', 480); for (let x = 0; x < w; x += 5) { c.fillStyle = '#00000070'; c.fillRect(x, 0, 1.6, h); } });
    card(basic({ map: plate.map, color: 0x9a9a9a }), 0, 2.75, .012, 1.7, .3, bus);
    const blink = [-1, 1].map(s => card(add(0xff8a1f, 0), s * 1.08, .95, .06, .8, .8, bus));
    // Cột đèn cao áp
    const lampX = -1.95, lampZ = -7.6, post = pen();
    post.tube(0x141c1c, lampX + .7, 2.1, lampZ, .045, .08, 4.2, 0, 0, 0, 10); post.tube(0x141c1c, lampX + .36, 4.16, lampZ, .03, .03, .74, 0, 0, 1.42, 8); post.box(0x232d2c, lampX, 4.08, lampZ, .42, .09, .18, 0, 0, -.1);
    post.box(0x39423c, -9, .55, -11.3, 16, 1.1, .16); for (let i = 0; i < 26; i++) post.box(0x101817, -13 + i * .6, 1.4, -11.3, .03, .7, .03);  // tường rào
    post.box(0x101817, -5, 1.72, -11.3, 16, .03, .03);
    for (let i = 0; i < 3; i++) post.tube(0x7a3a1d, -.55 - i * .1, .26, -4.6 - i * .75, .02, .13, .52, 0, 0, 0, 10);
    post.mesh(paint, yard);
    card(basic({ color: 0xffd9a0, fog: false }), lampX, 4.03, lampZ + .1, .34, .07, yard);
    const lampHalo = card(add(0xff9d3d, .85), lampX, 4.0, lampZ + .14, 3.4, 2.6, yard);
    const beam = canvas(128, 256, (c, w, h) => { const d = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const half = 8 + y / h * 54, k = max(0, 1 - Math.abs(x - 64) / half); d.data.set([255, 255, 255, 255 * k * (1 - y / h * .82) * .5], (y * w + x) * 4); } c.putImageData(d, 0, 0); });
    card(basic({ map: beam, color: 0xe08a3a, transparent: true, opacity: .34, blending: T.AdditiveBlending, depthWrite: false, fog: false }), lampX, 2.05, lampZ + .05, 4.4, 4.1, yard);
    const streak = card(add(0xff9a45, .42), lampX, .03, -5.9, 1.5, 4.6, yard); streak.rotation.set(-PI / 2, 0, 0);

    /* Kẻ đứng ngoài mưa */
    const figure = window.People3D?.create({ hair: 'long', hairc: '#0b0b0d', cloth: 'aodai', color: 'ink', skin: 'z', face: 'drown', age: 30 }, { relaxed: true });
    const near = [[-2.55, -8.6], [-2.35, -7.1], [-2.0, -5.7], [-1.72, -4.5]];
    const mood = { walk: 0, talking: false, demon: .25, lit: false, lookX: 0, lookY: 0 };
    if (figure) { figure.group.scale.set(.92, 1.16, .92); figure.group.visible = false; yard.add(figure.group); }

    /* Đèn thêm: số lượng cố định */
    const sodium = new T.PointLight(0xff9437, 26, 12, 1.5); sodium.position.set(lampX, 3.75, lampZ + .3); group.add(sodium);
    const bolt = new T.DirectionalLight(0xbfdcff, 0); bolt.position.set(-5, 7, -9); group.add(bolt, bolt.target);

    /* Cửa cuốn che ô quầy */
    let lineA = 'ĐÊM 1', lineB = '';
    function wrap(c, text, width) { const rows = []; let row = ''; for (const w of text.split(' ')) { if (row && c.measureText(row + ' ' + w).width > width) { rows.push(row); row = w; } else row = row ? row + ' ' + w : w; } if (row) rows.push(row); return rows; }
    const rustBase = canvas(1536, 680, (c, w, h) => {
      c.drawImage(maps.rust.image, 0, 0, w, h); c.fillStyle = '#2a100ccc'; c.fillRect(0, 0, w, h); c.globalAlpha = .55; c.drawImage(maps.rust.image, 0, 0, w, h); c.globalAlpha = 1;
      for (let i = 0; i < 60; i++) { drip(c, random() * w, random() * h * .8, 40 + random() * 180, 4 + random() * 22, i % 3 ? '20,8,6' : '150,82,38'); if (i % 2) flake(c, random() * w, random() * h, 3 + Math.pow(random(), 3) * 22, i % 4 ? '#4b2a20' : '#6f6a5c'); }
      for (let y = 0; y < h; y += h / 27) { c.fillStyle = '#00000050'; c.fillRect(0, y, w, 3); }
    });
    // Chữ gói trong 0,8 m để màn hình dọc vẫn đọc đủ.
    const banner$ = sheet(1536, 680, (c, w, h) => {
      c.drawImage(rustBase.image, 0, 0); c.save(); c.globalAlpha = .9;
      say(c, lineA, w / 2, 318, 170, '#e7d9b8', 372); c.font = `700 46px ${TITLE}`;
      wrap(c, lineB, 372).slice(0, 4).forEach((t, i) => say(c, t, w / 2, 392 + i * 58, 46, '#e7d9b8', 380)); c.restore();
      c.globalAlpha = .5; for (let i = 0; i < 34; i++) { c.fillStyle = '#4f1c15'; c.fillRect(530 + random() * 470, 150 + random() * 400, 2 + random() * 30, 1 + random() * 4); } c.globalAlpha = 1;
    });
    function banner(a = '', b2 = '') { a = String(a); b2 = String(b2); if (a === lineA && b2 === lineB) return; lineA = a; lineB = b2; banner$.redraw(); }
    const SHUT_H = 1.46, slats = new T.PlaneGeometry(3.3, SHUT_H, 1, 27 * 6), at = slats.attributes.position;
    for (let i = 0; i < at.count; i++) { const k = ((at.getY(i) + SHUT_H / 2) / SHUT_H * 27) % 1; at.setZ(i, Math.pow(Math.abs(sin(k * PI)), .55) * .013); }
    slats.computeVertexNormals();
    const shutter = new T.Group(); group.add(shutter);
    const curtain = new T.Mesh(slats, new T.MeshPhongMaterial({ map: banner$.map, specular: 0x33241c, shininess: 22, side: T.DoubleSide })); curtain.position.set(0, .962 + SHUT_H / 2, .47); curtain.receiveShadow = true; shutter.add(curtain);
    const rail = pen(); rail.box(0x1a1f1d, 0, .978, .475, 3.3, .034, .034); for (const s of [-1, 1]) rail.line(0x2a2422, .008, [[s * .46 - .06, 1.0, .485], [s * .46 - .05, 1.03, .505], [s * .46 + .05, 1.03, .505], [s * .46 + .06, 1.0, .485]]); rail.mesh(paint, shutter);
    let shutK = 0; shutter.position.y = SHUT_H; shutter.visible = false;

    /* Kệ đồ: ba khoang giữa, hai ván, ba cột */
    const slots = [];  // turn: góc xoay để món đồ và thẻ nhìn về người trực
    for (let bay = 0; bay < 3; bay++) for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      const top = .17 + .48 * (3 - row) + .026, x = (1 - bay) * 1.12 + (1 - col) * .344;
      slots.push({ bay, row, col, turn: PI, pos: new T.Vector3(x, top, 4.27), tag: new T.Vector3(x, top - .052, 4.078) });
    }
    RANGES.forEach((r, bay) => {
      const s = sheet(512, 84, (c, w, h) => { c.fillStyle = '#d9d2b0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1e5146'; c.lineWidth = 7; c.strokeRect(5, 5, w - 10, h - 10); say(c, r.map(n => String(n).padStart(4, '0')).join(' - '), w / 2, 64, 62, '#17352e', 480); speck(c, w, h, 260, ['#5a432a50', '#5a432a22'], 4); });
      const m = new T.MeshLambertMaterial({ map: s.map, emissive: 0x4a4a40, emissiveMap: s.map }), x = (1 - bay) * 1.12;
      card(m, x, 2.03, 4.07, .8, .131, group, PI); card(m, x, .985, 4.06, .58, .095, group, PI); // biển trên cao và biển nhắc ngay dưới hàng thẻ
    });

    /* Vách ngăn ca đôi */
    const split$ = new T.Group(); group.add(split$); split$.visible = false;
    const sheetMetal = new T.Shape(); sheetMetal.moveTo(-2.9, 0); sheetMetal.lineTo(2.9, 0); sheetMetal.lineTo(2.9, 3.68); sheetMetal.lineTo(-2.9, 3.68); sheetMetal.closePath();
    const hole = new T.Path(); hole.moveTo(.35, 1.12); hole.lineTo(.35, 1.62); hole.lineTo(.95, 1.62); hole.lineTo(.95, 1.12); hole.closePath(); sheetMetal.holes.push(hole);
    const panel = new T.ExtrudeGeometry(sheetMetal, { depth: .05, bevelEnabled: false }), uv = panel.attributes.uv, pp = panel.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 2.9, pp.getY(i) / 3.7);
    // Vách ghép tôn sơn xanh, đinh tán, nẹp dọc mỗi 0,72 m. Lặp hai lần theo bề ngang.
    const tin = canvas(1024, 1280, (c, w, h) => {
      const S = w / 2.9, dado = h - 1.0 * S; c.fillStyle = '#8d9b8b'; c.fillRect(0, 0, w, h); c.fillStyle = '#2b5a50'; c.fillRect(0, dado, w, h);
      for (let i = 0; i < 30; i++) mold(c, random() * w, random() * h, 60 + random() * 200, i % 3 ? '30,46,38' : '208,212,180', .2); speck(c, w, h, 9000, ['#0a161218', '#fffbe010', '#24382f1c'], 9);
      c.fillStyle = '#123a33'; c.fillRect(0, dado - 4, w, 8);
      for (let i = 0; i < 260; i++) flake(c, random() * w, i % 3 ? dado + (random() - .5) * 260 : random() * h, 2 + Math.pow(random(), 4) * 26, ['#5a3a26', '#6d5a45', '#4a4f49'][i % 3]);
      for (let i = 0; i < 34; i++) drip(c, random() * w, random() * h * .8, 80 + random() * 260, 4 + random() * 20, i % 2 ? '92,48,20' : '20,32,26');
      for (let k = 0; k < 5; k++) { const x = (k * .72 + .01) * S; c.fillStyle = '#0a1412b0'; c.fillRect(x - 2, 0, 5, h); c.fillStyle = '#e8ecd236'; c.fillRect(x + 3, 0, 2, h); for (let y = 14; y < h; y += 54) for (const d of [-13, 16]) { c.fillStyle = '#0a141290'; c.beginPath(); c.arc(x + d, y + 1.5, 4.4, 0, 7); c.fill(); c.fillStyle = '#93a394'; c.beginPath(); c.arc(x + d, y, 3.2, 0, 7); c.fill(); } }
      const low = c.createLinearGradient(0, h - 170, 0, h); low.addColorStop(0, '#07110f00'); low.addColorStop(1, '#07110fd0'); c.fillStyle = low; c.fillRect(0, h - 170, w, 170);
    });
    tin.wrapS = T.RepeatWrapping;
    const SZ = 2.41, slab = new T.Mesh(panel, new T.MeshPhongMaterial({ map: tin, specular: 0x1c2420, shininess: 20 })); slab.position.z = SZ; slab.receiveShadow = true; split$.add(slab);
    const rig = pen(), steel = 0x3a4a45, dark = 0x161e1c, wood = 0x5a3a26, MID = SZ + .025;
    for (const y of [1.1, 1.64]) rig.box(steel, .65, y, MID, .7, .04, .1); for (const x of [.33, .97]) rig.box(steel, x, 1.37, MID, .04, .58, .1);
    rig.box(0x46534c, .65, 1.108, MID, .62, .025, .32);                              // bệ chuyền đồ hai phía
    for (const x of [.37, .93]) rig.box(dark, x, 1.03, MID, .02, .13, .26);
    rig.box(0x54625b, .65, 1.83, MID + .055, .6, .3, .012); rig.box(dark, .65, 1.71, MID + .068, .2, .03, .02); for (const x of [.345, .955]) rig.box(dark, x, 1.72, MID + .055, .02, .7, .03);
    for (const x of [-2.2, -1.32, 1.32, 2.2]) for (const s of [-1, 1]) rig.box(0x24332f, x, 1.85, MID + s * .032, .07, 3.68, .02);
    for (const s of [-1, 1]) rig.box(0x24332f, 0, 2.42, MID + s * .032, 5.8, .07, .02);
    // Bàn hẹp phía kho
    rig.box(wood, -.02, .938, 2.68, 2.6, .044, .36); rig.box(0x7a5a38, -.02, .938, 2.863, 2.6, .036, .008); const top = card(new T.MeshLambertMaterial({ map: maps.wood }), -.02, .9606, 2.68, 2.6, .36, split$); top.rotation.set(-PI / 2, 0, 0); for (const x of [-1.27, 1.23]) rig.box(dark, x, .46, 2.68, .05, .92, .3); rig.box(dark, -.02, .3, 2.52, 2.5, .05, .04);
    // Màn hình CRT
    const CX = -.42, CY = 1.235;
    rig.box(0x8c8a78, CX, CY - .012, 2.745, .44, .36, .07); rig.box(0x716f60, CX, CY, 2.60, .37, .31, .24); rig.box(0x716f60, CX, .985, 2.66, .3, .06, .2);
    rig.box(0x1b1f1c, CX, CY + .012, 2.779, .366, .284, .008); for (let i = 0; i < 3; i++) rig.tube(0x2a2c27, CX + .1 + i * .035, CY - .163, 2.785, .01, .01, .016, PI / 2, 0, 0, 8); rig.box(0xb83424, CX - .17, CY - .163, 2.782, .014, .014, .012);
    rig.line(0x101211, .007, [[CX, 1.3, 2.5], [CX - .1, 1.7, 2.475], [CX - .06, 2.4, 2.475], [CX - .12, 3.6, 2.475]]);
    // Bộ đàm
    rig.box(0x20261f, 1.1, 1.05, 2.62, .062, .15, .036, -.12); rig.tube(0x111411, 1.082, 1.17, 2.605, .006, .008, .13, -.12, 0, 0, 8); rig.box(0x4d5a49, 1.1, 1.085, 2.64, .04, .03, .004, -.12); for (let i = 0; i < 4; i++) rig.box(0x0c0f0c, 1.1, 1.02 + i * .011, 2.645 - i * .0013, .04, .004, .003, -.12);
    rig.mesh(paint, split$).receiveShadow = true;
    const noise = sheet(320, 240, (c, w, h) => { c.fillStyle = '#0b1f1b'; c.fillRect(0, 0, w, h); speck(c, w, h, 2600, ['#7fd8b426', '#00000050', '#d8fff01c']); say(c, 'KHÔNG CÓ TÍN HIỆU', w / 2, 128, 25, '#a5f0cf', 300); for (let y = 0; y < h; y += 4) { c.fillStyle = '#00000040'; c.fillRect(0, y, w, 1.5); } }).map;
    const glass = new T.PlaneGeometry(.33, .25, 14, 10), gp = glass.attributes.position; for (let i = 0; i < gp.count; i++) gp.setZ(i, .014 * (1 - (gp.getX(i) / .165) ** 2 * .5 - (gp.getY(i) / .125) ** 2 * .5));
    const screen = new T.Mesh(glass, basic({ map: noise, fog: false })); screen.name = 'crt'; screen.position.set(CX, CY + .012, 2.785); split$.add(screen);
    card(add(0x5fd0a8, .22), CX, CY, 2.82, .95, .75, split$);
    const label = (text, x, y, z, ry) => { const s = sheet(320, 104, (c, w, h) => { c.fillStyle = '#143f37'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d9d2b0'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16); say(c, text, w / 2, 78, 68, '#e9e0bd', 280); }); card(new T.MeshLambertMaterial({ map: s.map, emissive: 0x2c2c24, emissiveMap: s.map }), x, y, z, .44, .143, split$, ry); };
    label('KHO', .65, 2.12, SZ - .012, PI); label('QUẦY', .65, 2.12, SZ + .066, 0);
    let splitGoal = 0, splitK = 0; split$.position.y = 3.72;

    /* Con dấu, xấp tiền, vũng nước */
    const stamp = new T.Group(); stamp.name = 'stamp'; stamp.position.set(.37, .961, .87); stamp.rotation.y = -.22; group.add(stamp);
    const st = pen();
    st.box(0x7e1b14, 0, .004, 0, .086, .008, .036); st.box(0x3d2415, 0, .019, 0, .092, .022, .042);
    st.put(new T.LatheGeometry([[.012, 0], [.0125, .006], [.008, .013], [.0085, .028], [.0155, .042], [.0185, .053], [.0165, .064], [.008, .071], [0, .073]].map(p => new T.Vector2(...p)), 20), 0x6f3b1c, 0, .03, 0);
    const shine = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x6d5a45, shininess: 38 }); st.mesh(shine, stamp);
    const word = sheet(256, 72, (c, w, h) => { c.fillStyle = '#e8dcbb'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a7231a'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10); say(c, 'TỪ CHỐI', w / 2, 56, 52, '#a7231a', 230); });
    const wordMat = new T.MeshLambertMaterial({ map: word.map }); card(wordMat, 0, .019, .0214, .078, .02, stamp);
    const lid = card(wordMat, 0, .0304, .0145, .086, .0125, stamp); lid.rotation.x = -PI / 2;
    const pad = pen(); pad.box(0x2a2f2d, 0, .006, 0, .115, .012, .078); pad.box(0x6d1510, 0, .0125, 0, .1, .003, .062); const inkpad = pad.mesh(shine, group); inkpad.rotation.y = .2;

    const money = new T.Group(); money.name = 'money'; money.position.set(.1, .961, .56); money.rotation.y = .2; money.visible = false; group.add(money);
    const bill = sheet(256, 128, (c, w, h) => {
      c.fillStyle = '#8fa39a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3f6a63'; c.lineWidth = 1; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(170, 64, 6 + i * 4, 58 - i * 2, i * .12, 0, 7); c.stroke(); }
      c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14); c.fillStyle = '#2d5550'; c.beginPath(); c.arc(176, 64, 34, 0, 7); c.fill(); c.fillStyle = '#c5cfb8'; c.beginPath(); c.arc(176, 64, 27, 0, 7); c.fill(); say(c, 'TIỀN CỌC', 78, 58, 26, '#23443f', 110); say(c, '500', 78, 96, 36, '#7c2a20'); mold(c, 60, 30, 90, '70,48,20', .3);
    }).map;
    const notes = pen(); for (let i = 0; i < 15; i++) notes.box(i % 3 ? 0xa8b3a2 : 0x7f9188, sin(i * 5) * .003, .001 + i * .0018, cos(i * 7) * .002, .152, .0014, .068, 0, sin(i * 9) * .045);
    notes.box(0xa7432c, -.03, .0145, 0, .012, .0305, .0735); notes.mesh(paint, money);
    const topBill = card(new T.MeshLambertMaterial({ map: bill }), 0, .0285, 0, .152, .068, money); topBill.rotation.set(-PI / 2, 0, 0);

    // Vũng nước: dưới chân khách, vệt kéo ra cửa, và một ít trên mép quầy để ngồi trong vẫn thấy.
    const water = canvas(512, 512, (c, w, h) => {
      const blot = (x, y, r, sx, sy) => { c.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * PI, k = r * (1 + .13 * sin(a * 3 + x) + .08 * sin(a * 7 + y)); c.lineTo(x + cos(a) * k * sx, y + sin(a) * k * sy); } c.fill(); };
      c.shadowBlur = 5; c.shadowColor = '#cfe6df80'; c.fillStyle = '#0d1d1fd8'; blot(300, 390, 92, 1.35, .82); blot(206, 440, 26, 1.5, .8); blot(420, 330, 20, 1.3, .9);
      for (let i = 0; i < 9; i++) blot(262 - i * 20 + (i % 2 ? 26 : -8), 290 - i * 32, 13 + (i % 3) * 5, 1, 1.6);
      c.shadowBlur = 0; c.fillStyle = '#d7f2ea40'; c.beginPath(); c.ellipse(278, 362, 62, 11, -.2, 0, 7); c.fill(); c.fillStyle = '#d7f2ea26'; c.beginPath(); c.ellipse(330, 420, 48, 8, .1, 0, 7); c.fill();
    });
    const wetMat = new T.MeshPhongMaterial({ map: water, transparent: true, depthWrite: false, specular: 0x5c6a66, shininess: 60, polygonOffset: true, polygonOffsetFactor: -2 });
    const lake = new T.PlaneGeometry(2.6, 2.9).rotateX(-PI / 2).translate(-.22, 0, -.77), blob = new T.PlaneGeometry(.5, .26).rotateX(-PI / 2), du = blob.attributes.uv;
    for (let i = 0; i < 4; i++) du.setXY(i, .3 + du.getX(i) * .6, .04 + du.getY(i) * .37);
    const puddle = new T.Mesh(lake, wetMat), spill = new T.Mesh(blob, wetMat); puddle.name = 'puddle'; puddle.visible = spill.visible = false; group.add(puddle, spill);
    puddle.position.set(0, .014, .05); spill.position.set(-.02, .9625, .5); // spill đi theo puddle trong update

    const write = () => live.forEach(f => f());
    if (document.fonts) document.fonts.load('700 40px Oswald', 'ĐÊM Thất lạc 0123').then(write, write); else write();

    /* ---------- Mỗi khung hình ---------- */
    let nextBolt = 9, boltAt = -9, boltPower = 0, step = 0, wasHaunted = false;
    const room = {
      group, slots, screen, stamp, money, puddle, clock, board, banner, flash: 0,
      at: { hatch: new T.Vector3(.65, 1.122, MID), monitor: new T.Vector3(CX, CY + .012, 2.8), backBook: new T.Vector3(.09, .961, 2.69), backRules: new T.Vector3(-.82, .961, 2.69), backLamp: new T.Vector3(-1.12, .961, 2.64), backBell: new T.Vector3(.62, .961, 2.72), backStamp: new T.Vector3(.4, .961, 2.74) },
      show(on) { group.visible = !!on; },
      split(k) { splitGoal = clamp(+k || 0); },
      update(t, dt, state = {}) {
        const { calm, haunted, shut } = state;
        // Cửa cuốn: rơi nhanh dần rồi nảy nhẹ.
        shutK = clamp(shutK + (shut ? dt / 1.15 : -dt / 1.5)); shutter.visible = shutK > 0;
        shutter.position.y = SHUT_H * (1 - (shut ? shutK * shutK : ease(shutK))) + (shut && shutK > .9 && shutK < 1 ? sin((shutK - .9) * 31) * .02 : 0);
        if (splitK !== splitGoal) splitK = splitK < splitGoal ? min(splitGoal, splitK + dt / 1.6) : max(splitGoal, splitK - dt / 1.6);
        split$.visible = splitK > 0; split$.position.y = 3.72 * (1 - ease(splitK));
        // Khay mực nằm cạnh chỗ con dấu nghỉ.
        inkpad.visible = stamp.visible; if (stamp.position.y < .966) inkpad.position.set(stamp.position.x + .1, .961, stamp.position.z - .075);
        spill.visible = puddle.visible; spill.scale.copy(puddle.scale);
        // Bảng lật chữ
        if (flip < 1) {
          flip = min(1, flip + dt / .9); const n = Math.floor(flip * 11);
          if (n !== flipStep) { flipStep = n; shown = flip === 1 ? lastBus : [...lastBus].map((ch, i) => ch === ' ' || i < flip * lastBus.length ? ch : LETTERS[(i * 7 + n * 11) % LETTERS.length]).join(''); times.redraw(); }
        }
        // Chớp. Có kẻ đứng ngoài sân thì chớp dày hơn, mỗi lần nó gần thêm.
        if (haunted && !wasHaunted) { step = 0; nextBolt = t + .5; }
        wasHaunted = !!haunted;
        if (t > nextBolt) {
          boltAt = t; boltPower = haunted ? 1 : .3; nextBolt = t + (haunted ? 3.4 + random() * 4.2 : 16 + random() * 14);
          if (haunted && figure) { const [x, z] = near[min(step++, near.length - 1)]; figure.group.position.set(x, 0, z); figure.group.rotation.y = Math.atan2(-x, 1.8 - z); }
        }
        const age = t - boltAt; let e = 0;
        if (calm) e = haunted ? .16 : 0;
        else if (age < 1.4) e = boltPower * (age < .07 ? 1 : age < .13 ? .15 : age < .24 ? .85 : .7 * Math.exp(-(age - .24) * 4.5));
        room.flash = e; bolt.intensity = 3.6 * e; sky.color.setScalar(1 + 6 * e); lights.hemi.intensity += .16 * e;
        if (figure) { figure.group.visible = !!haunted && step > 0; if (figure.group.visible) figure.update(t, dt, mood); }
        // Đèn
        const sick = calm ? 1 : (t % 7.3 < .5 && sin(t * 61) > -.2) || (haunted && sin(t * 23) + sin(t * 37) > 1.1) ? .35 : 1;
        tube.material.color.setRGB(.79 * sick, .96 * sick, .9 * sick); tubeHalo.material.opacity = .5 * sick; lights.rim.intensity *= .35 + .65 * sick;
        if (haunted && !calm) lights.tube.intensity *= .72 + .28 * sick;
        const hazard = t % 2.6 < .5 ? .7 : 0; blink[0].material.opacity = blink[1].material.opacity = hazard;
        lampHalo.material.opacity = .8 + sin(t * 13) * .03;
      }
    };
    return room;
  }

  /* ---------- Hai tay góc nhìn thứ nhất ---------- */
  const CLOTH = { navy: 0x34596b, red: 0xb43b32, cream: 0xe2d8ba, olive: 0x74805a, plum: 0x854b63, sky: 0x91b6bc, brown: 0x84533b, ink: 0x30333c, mint: 0x75ad96, mustard: 0xd8a441, pink: 0xdb8f88 };
  const SKIN = { a: 0xe6ad86, b: 0xd49870, c: 0xf2c6a2, d: 0xc58863, z: 0x9ea693 };
  // Tay phải: lòng bàn tay nhìn vào trong (-X), các ngón vòng dưới trục Z nên vừa ôm hộp vừa nắm được đèn.
  function hands(look = {}) {
    const skin = new T.Color(SKIN[look.skin] || SKIN.a).lerp(new T.Color(0xc4693c), .42), cloth = new T.Color(CLOTH[look.color] || CLOTH.navy);
    const tone = (c, k) => c.clone().multiplyScalar(k), k = pen(), V = (x, y, z) => new T.Vector3(x, y, z);
    const nail = skin.clone().lerp(new T.Color(0xfff0dd), .45), joint = tone(skin, .86);
    // Ống thuôn: pts [[x,y,z,r]...]
    function limb(color, pts, n = 10, flatten = 1) {
      const path = new T.CatmullRomCurve3(pts.map(p => V(p[0], p[1], p[2]))), seg = pts.length * 3, g = new T.TubeGeometry(path, seg, 1, n), p = g.attributes.position, mid = V(), q = V();
      for (let i = 0; i <= seg; i++) {
        const u = i / seg * (pts.length - 1), a = min(pts.length - 2, Math.floor(u)), r = pts[a][3] + (pts[a + 1][3] - pts[a][3]) * (u - a);
        path.getPoint(i / seg, mid);
        for (let j = 0; j <= n; j++) { const at = i * (n + 1) + j; q.fromBufferAttribute(p, at).sub(mid).multiplyScalar(r); q.x *= flatten; p.setXYZ(at, mid.x + q.x, mid.y + q.y, mid.z + q.z); }
      }
      g.computeVertexNormals(); k.put(g, color);
    }
    const ball = (color, x, y, z, sx, sy, sz) => k.put(new T.SphereGeometry(1, sx > .015 ? 14 : 8, sx > .015 ? 10 : 6), color, x, y, z, 0, 0, 0, sx, sy, sz);
    // Bàn tay
    ball(skin, .036, .004, .012, .017, .043, .05); ball(skin, .034, -.012, .03, .019, .034, .038); ball(joint, .03, .026, .024, .016, .02, .032);
    limb(skin, [[.036, .002, .03, .029], [.04, -.002, .06, .025], [.044, -.008, .1, .027]], 14, .82);
    for (let i = 0; i < 4; i++) {
      const z = -.034 + i * .0205, s = [.96, 1.04, 1, .84][i], r = .0098 * (i === 3 ? .88 : 1);
      ball(joint, .037, -.027, z, .0125, .0125, .0115);
      limb(skin, [[.037, -.024, z, r * 1.08], [.027, -.043 * s, z - .001, r * 1.04], [.004, -.05 * s, z - .002, r], [-.02 * s, -.04 * s, z - .002, r * .95], [-.03 * s, -.018 * s, z - .001, r * .86], [-.027 * s, -.004 * s, z, r * .62]], 9);
      ball(joint, .024, -.0465 * s, z - .001, .0104, .0104, .0102);
      ball(nail, -.0345 * s, -.012 * s, z, .0032, .0075, .0062);
    }
    limb(skin, [[.034, .022, .036, .0155], [.03, .042, .014, .0135], [.014, .047, -.008, .0115], [-.004, .043, -.026, .0102], [-.012, .039, -.036, .0068]], 10);
    ball(joint, .02, .049, -.002, .0118, .0112, .0118); ball(nail, -.009, .049, -.031, .0062, .0028, .0078);
    // Cổ tay áo và ống tay
    limb(tone(cloth, .5), [[.0435, -.007, .092, .034], [.0445, -.008, .099, .0385], [.0465, -.0105, .128, .0415], [.047, -.0115, .137, .038]], 18, .94);
    limb(cloth, [[.0465, -.011, .13, .037], [.05, -.016, .16, .0455], [.056, -.026, .22, .0485], [.063, -.038, .3, .054], [.072, -.054, .4, .06], [.083, -.074, .52, .064]], 18, .96);
    for (const [z, y, r] of [[.142, -.0125, .0425], [.187, -.0205, .0478], [.26, -.032, .0522]]) k.put(new T.TorusGeometry(r, .0032, 5, 18, 4.2), tone(cloth, .72), .046 + (z - .116) * .09, y, z, .16, .06, 2.2, .97, 1, 1);
    const material = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x1c1512, shininess: 10, emissive: 0x120804 }), geo = k.mesh(material).geometry;
    const make = side => { const g = new T.Group(), m = new T.Mesh(geo, material); m.scale.x = side; g.add(m); g.name = side > 0 ? 'handRight' : 'handLeft'; return g; };
    return { right: make(1), left: make(-1) };
  }

  return { build, hands, RANGES };
})();
