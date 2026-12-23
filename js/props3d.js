/* Đồ vật trên quầy, tự dựng từ hình khối và nét vẽ trên canvas.
   Kích thước trong bản vẽ tính bằng mm. Mỗi món sở hữu vật liệu riêng. */
window.Props3D = (() => {
  const mm = .001, PI = Math.PI, tau = 2 * PI;
  function make(id, opts = {}) {
    const T = window.THREE, root = new T.Group();
    root.name = id;
    const mat = (color, shine = 0, more) => new T.MeshPhongMaterial({
      color, specular: shine ? 0x746754 : 0x060604, shininess: shine || 2, ...more
    });
    const brass = mat(0xcca460, 42), dark = mat(0x201e1b, 12), bronze = mat(0x765230, 23);
    function put(parent, obj, x = 0, y = 0, z = 0) {
      obj.position.set(x * mm, y * mm, z * mm);
      parent.add(obj);
      return obj;
    }
    function group(p, x, y, z, name = '') {
      const o = put(p, new T.Group(), x, y, z);
      o.name = name;
      return o;
    }
    function mesh(p, geo, m, ...pos) {
      const obj = put(p, new T.Mesh(geo, m), ...pos);
      obj.receiveShadow = true;
      return obj;
    }
    const box = (p, m, x, y, z, w, h, d) =>
      mesh(p, new T.BoxGeometry(w * mm, h * mm, d * mm), m, x, y, z);
    const wheel = (p, m, x, y, z, r, h, n = 24) =>
      mesh(p, new T.CylinderGeometry(r * mm, r * mm, h * mm, n), m, x, y, z);
    const turned = (p, m, x, y, z, profile, n = 28) =>
      mesh(p, new T.LatheGeometry(profile.map(([r, v]) => new T.Vector2(r * mm, v * mm)), n), m, x, y, z);
    const wire = (p, m, r, points, n = points.length * 2, sides = 5) =>
      mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y, z]) =>
        new T.Vector3(x * mm, y * mm, z * mm))), n, r * mm, sides), m);
    // Bo mép nhựa và gỗ. Hai đường vát tạo vệt sáng khi nhìn nghiêng.
    function slab(p, m, x, y, z, w, h, d, corner, bevel = 1) {
      const a = w / 2 - bevel, b = d / 2 - bevel, c = corner, s = new T.Shape();
      s.moveTo(-a + c, -b);
      s.lineTo(a - c, -b); s.quadraticCurveTo(a, -b, a, -b + c);
      s.lineTo(a, b - c); s.quadraticCurveTo(a, b, a - c, b);
      s.lineTo(-a + c, b); s.quadraticCurveTo(-a, b, -a, b - c);
      s.lineTo(-a, -b + c); s.quadraticCurveTo(-a, -b, -a + c, -b);
      const g = new T.ExtrudeGeometry(s, { depth: h - 2 * bevel, curveSegments: 3,
        bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
      g.rotateX(-PI / 2).translate(0, bevel, 0).scale(mm, mm, mm);
      return mesh(p, g, m, x, y, z);
    }
    function texture(w, h, paint) {
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      paint(canvas.getContext('2d'), w, h);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      return map;
    }
    function surface(p, material, x, y, z, w, h, flat = true) {
      const q = mesh(p, new T.PlaneGeometry(w * mm, h * mm), material, x, y, z);
      if (flat) q.rotation.x = -PI / 2;
      return q;
    }
    function shadow(x, z, w, d) {
      const map = texture(64, 64, c => {
        const shade = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        shade.addColorStop(0, '#140b07ce'); shade.addColorStop(.57, '#11060995'); shade.addColorStop(1, '#0a030500');
        c.fillStyle = shade; c.fillRect(0, 0, 64, 64);
      });
      const q = surface(root, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), x, .55, z, w, d);
      q.name = 'contact';
      q.raycast = () => {};
    }
    function ink(c, t, x, y, size, color = '#352c29', max = 500, font = 'bold @px Arial', align = 'center') {
      c.font = font.replace('@', size); c.fillStyle = color; c.textAlign = align;
      c.fillText(t, x, y, max);
    }
    function ring(c, x, y, r, color, width) {
      c.beginPath(); c.arc(x, y, r, 0, tau); c.strokeStyle = color; c.lineWidth = width; c.stroke();
    }
    function stain(c, w, h, color, seed = 9) {
      const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      c.fillStyle = color; c.fillRect(0, 0, w, h);
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#5d2b1560'); g.addColorStop(.23, '#fff5a011');
      g.addColorStop(.74, '#55391612'); g.addColorStop(1, '#8d3a193a');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#3a1909';
      for (let i = 0; i < w * h / 61; i++) {
        c.globalAlpha = rand() * .19;
        c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1);
      }
      c.globalAlpha = 1;
    }

    function phone() {
      const body = mat(0xad3023, 33), grip = mat(0x862220, 30), red = mat(0x571b16, 16);
      shadow(0, 2, 361, 292);
      slab(root, dark, 0, 0, 0, 213, 11, 202, 24, 3);
      slab(root, red, 0, 8, 0, 219, 10, 205, 24, 2);
      const top = slab(root, body, 0, 16, 0, 219, 43, 205, 24, 7).geometry;
      // Mặt quay số nghiêng về người trực. Sườn máy thu dần về đỉnh.
      const pos = top.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const height = pos.getY(i) / .043, depth = pos.getZ(i);
        pos.setXYZ(i, pos.getX(i) * (1 - .12 * height), pos.getY(i) - depth * height * .316, depth);
      }
      top.computeVertexNormals();
      for (const side of [-1, 1]) {
        const x = side * 72;
        slab(root, grip, x, 60, -53, 36, 37, 67, 10, 4);
        for (const z of [-82, -24]) slab(root, body, x, 89, z, 27, 22, 16, 6, 4);
      }
      const dial = group(root, 0, 51, 26);
      dial.rotation.x = .306;
      wheel(dial, red, 0, 2, 0, 69, 8, 36);
      wheel(dial, bronze, 0, 7, 0, 65, 4, 40);
      const map = texture(512, 512, (c, w, h) => {
        stain(c, w, h, '#d9b97c');
        ring(c, 256, 256, 245, '#774329', 6);
        ring(c, 256, 256, 131, '#572b1b', 97);
        ring(c, 256, 256, 205, '#d8ba73', 4);
        ring(c, 256, 256, 147, '#af6736', 91);
        for (let i = 0; i < 10; i++) {
          const a = .14 - i * .533, x = Math.cos(a), y = Math.sin(a);
          const u = 256 + 154 * x, v = 256 + 154 * y;
          ring(c, u, v, 33, '#e9bb78', 5);
          ring(c, u, v - 1, 17, '#230f0b', 32);
          ring(c, u + 2, v + 4, 12, '#392421', 23);
          ink(c, (i + 1) % 10, 256 + x * 225, 270 + y * 225, 39, '#321611');
        }
        ring(c, 256, 256, 82, '#77321c', 22);
        ring(c, 256, 256, 70, '#1d1612', 4);
        ink(c, 'BẾN XE', 256, 242, 23); ink(c, '02 17', 256, 285, 40, '#7a241a', 120, 'bold @px Courier New');
      });
      mesh(dial, new T.CircleGeometry(.064, 40), mat(0xffffff, 32, { map }), 0, 9.4, 0).rotation.x = -PI / 2;
      box(dial, brass, 47, 13, 29, 39, 5, 10).rotation.y = -.54;
      const receiver = group(root, 0, 124, -53, 'receiver');
      // Tay cầm vòng cung và hai đầu ống nghe.
      const arch = slab(receiver, grip, 0, -8, 0, 224, 27, 40, 14, 8).geometry;
      const v = arch.attributes.position;
      for (let i = 0; i < v.count; i++) v.setY(i, v.getY(i) + .009 - 1.07 * v.getX(i) ** 2);
      arch.computeVertexNormals();
      for (const side of [-1, 1]) {
        const ear = group(receiver, side * 104, -33, 0);
        ear.rotation.z = -side * .19;
        turned(ear, grip, 0, 0, 0, [[0, 0], [32, 0], [35, 3], [35, 12], [31, 16], [28, 37], [24, 45], [15, 49], [0, 50]]);
        wheel(ear, red, 0, 12, 0, 35.4, 3);
      }
      wire(root, dark, 3.6, [[-135, 118, -50], [-163, 108, -55], [-181, 60, -61], [-181, 15, -58], [-177, 11, -39]], 18);
      const coil = [];
      for (let i = 0; i <= 120; i++) {
        const t = i / 120, a = 15 * tau * t;
        coil.push([-177 + 8 * Math.sin(a) + 22 * t * t, 11 + 8 * Math.cos(a), -39 + t * 111]);
      }
      wire(root, dark, 2.4, coil, 120);
      wire(root, dark, 3, [[-155, 19, 72], [-144, 7, 84], [-128, 4, 78], [-106, 20, 42]], 13);
    }

    function bell() {
      shadow(0, 1, 182, 177);
      turned(root, dark, 0, 0, 0, [[0, 0], [58, 0], [61, 4], [61, 9], [56, 13], [53, 18], [0, 18]], 36);
      wheel(root, brass, 0, 8, 0, 61.3, 2, 36);
      wheel(root, bronze, 0, 21, 0, 26, 9);
      const map = texture(256, 128, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, 0);
        ['#ce8840', '#ffed91', '#b47525', '#5a3d28', '#fad88c', '#fffbbd', '#d38d33', '#865223', '#ce8840'].forEach((s, i) => g.addColorStop(i / 8, s));
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        const l = c.createLinearGradient(0, 0, 0, h);
        l.addColorStop(0, '#fff0a574'); l.addColorStop(.47, '#fff3c300'); l.addColorStop(.7, '#331a0d94'); l.addColorStop(1, '#fff6c828');
        c.fillStyle = l; c.fillRect(0, 0, w, h);
      });
      turned(root, mat(0xffffff, 45, { map }), 0, 0, 0, [[0, 24], [54, 24], [57, 27], [57, 31], [53, 33], [51, 44], [46, 55], [39, 65], [30, 72], [19, 76], [9, 78], [0, 78]], 36);
      wheel(root, bronze, 0, 79, 0, 12, 5);
      const plunger = group(root, 0, 78, 0, 'plunger');
      turned(plunger, brass, 0, 0, 0, [[4, 0], [4, 17], [13, 19], [15, 22], [14, 26], [0, 28]]);
    }

    function flashlight() {
      const metal = mat(0x98a09a, 43), enamel = mat(0x25413c, 24);
      shadow(0, -11, 92, 340);
      const handle = group(root, 0, 28.4, 0);
      handle.rotation.x = -PI / 2 + .059;
      turned(handle, enamel, 0, 0, 0, [[18, -113], [19, -110], [19, 43], [21, 51], [31, 76], [33, 104], [0, 104]]);
      turned(handle, metal, 0, 0, 0, [[0, -121], [18, -121], [21, -118], [21, -106], [19, -103]]);
      for (const [y, r] of [[-115, 21.4], [-110, 21.4], [-94, 19.8], [38, 20], [47, 21], [74, 31], [84, 32], [93, 33]])
        wheel(handle, dark, 0, y, 0, r, 4);
      turned(handle, metal, 0, 0, 0, [[32, 100], [34, 101], [34, 117], [31, 121], [28, 121], [8, 104], [0, 110]]);
      wheel(handle, mat(0xd4ece3, 63), 0, 118, 0, 28, 1);
      box(handle, dark, 0, 11, 19, 19, 41, 5);
      box(handle, mat(0xc53f22, 10), 0, 16, 23, 13, 18, 6);
      const map = texture(128, 256, (c, w, h) => {
        stain(c, w, h, '#e2bb7c');
        c.fillStyle = '#a74123'; c.fillRect(0, 4, w, 35);
        for (const [i, t] of ['ĐÈN', 'PIN', '№ 09'].entries()) ink(c, t, 64, 96 + i * 57, i === 2 ? 35 : 51, '#282a24', 109);
      });
      surface(handle, mat(0xffffff, 0, { map }), 0, -52, 19.2, 18, 39, false);
    }

    function banker() {
      shadow(0, -9, 242, 238);
      turned(root, bronze, 0, 0, -8, [[0, 0], [79, 0], [84, 5], [84, 10], [77, 14], [73, 23], [57, 28], [29, 30], [20, 38], [17, 53], [0, 53]], 36);
      wheel(root, brass, 0, 11, -8, 83, 3, 36);
      turned(root, brass, 0, 0, -8, [[16, 46], [21, 53], [21, 58], [12, 62], [10, 88], [10, 234], [15, 239], [16, 253], [0, 261]]);
      for (const y of [83, 91, 224, 231]) wheel(root, bronze, 0, y, -8, 12, 4);
      for (const side of [-1, 1]) {
        const hinge = group(root, 132 * side, 353, 25);
        hinge.rotation.z = PI / 2;
        wheel(hinge, brass, 0, 0, 0, 18, 19);
        wheel(hinge, bronze, 0, -side * 9, 0, 9, 13);
        wire(root, brass, 6, [[0, 246, -8], [91 * side, 246, 0], [125 * side, 261, 7], [132 * side, 292, 16], [132 * side, 353, 25]], 20, 8);
      }
      const shade = group(root, 0, 353, 25);
      shade.rotation.z = PI / 2;
      const glass = mat(0x0b8e63, 48, { emissive: 0x075337, side: T.DoubleSide });
      const profile = [[0, -124], [42, -124], [51, -120], [58, -112], [61, -94], [61, 94], [58, 112], [51, 120], [42, 124], [0, 124]];
      const curve = new T.LatheGeometry(profile.map(([r, v]) => new T.Vector2(r * mm, v * mm)), 18, -.29, PI + .58);
      curve.scale(.88, 1, 1.12);
      mesh(shade, curve, glass);
      const glow = new T.MeshBasicMaterial({ color: 0xffe9ad, side: T.DoubleSide });
      mesh(shade, curve.clone().scale(.966, .985, .975), glow);
      for (const side of [-1, 1]) wheel(shade, brass, -15, 0, side * 65, 2.3, 213, 8);
      wheel(shade, glow, -11, 0, 0, 13, 184, 16);
      wire(root, brass, 1.1, [[102, 360, 48], [104, 264, 47], [103, 206, 49]], 6);
      turned(root, brass, 103, 186, 49, [[0, 0], [5, 3], [6, 12], [3, 18], [0, 20]], 12);
    }

    const redInk = '#9f231b', penInk = '#183f50', code = 'bold @px "Courier New", monospace';
    const script = 'italic bold @px "Patrick Hand", "Times New Roman", serif';
    function stamp(c, x, y, size) {
      c.save(); c.translate(x, y); c.scale(size, size); c.rotate(-.23); c.globalAlpha = .74;
      ring(c, 0, 0, 68, redInk, 6); ring(c, 0, 0, 57, redInk, 2);
      ink(c, 'BẾN XE', 0, -26, 16, redInk); ink(c, '★', 0, 18, 48, redInk);
      ink(c, 'TRỰC ĐÊM', 0, 42, 14, redInk);
      c.restore();
    }
    function rules() {
      shadow(0, 0, 368, 456);
      slab(root, mat(0x643622), 0, .7, 0, 242, 6, 337, 5, 1);
      box(root, mat(0xcdb183), 0, 7, 4, 221, 1, 308).rotation.y = -.035;
      const map = texture(512, 720, (c, w, h) => {
        stain(c, w, h, '#f5e8c2');
        c.strokeStyle = '#977246'; c.lineWidth = 2; c.strokeRect(24, 40, 464, 655);
        c.fillStyle = '#873222'; c.fillRect(55, 179, 402, 6); c.fillRect(55, 190, 402, 2);
        ink(c, 'QUẦY THẤT LẠC', 256, 88, 24, '#503328', 420, code);
        ink(c, 'NỘI QUY', 256, 163, 79, '#801e16', 412);
        for (let i = 0; i < 4; i++) {
          const y = 241 + 87 * i, row = opts.rules?.[i];
          if (Array.isArray(opts.rules) && !row) break;
          ink(c, i + 1 + '.', 64, y, 39, redInk, 45, script);
          c.fillStyle = '#48362833'; c.fillRect(94, y + 5, 365, 2); c.fillRect(94, y + 39, 365, 2);
          if (row) {
            const words = row.split(' '), lines = ['', ''];
            for (const word of words) {
              const line = lines[0].length > 26 ? 1 : 0;
              lines[line] += (lines[line] ? ' ' : '') + word;
            }
            lines.forEach((t, n) => ink(c, t, 94, y + 34 * n, 24, '#442920', 365, script, 'left'));
          } else {
            for (let j = 0; j < 2; j++) {
              c.beginPath(); c.lineWidth = 4; c.strokeStyle = i === 3 ? '#781809c4' : '#2e2a26c4';
              for (let k = 0; k < 36 - j * (6 + 2 * i); k++) {
                const x = 97 + k * 10, b = y + j * 34;
                const height = 13 + Math.sin(k * 14 + i * 3 + j) * 11;
                c.moveTo(x, b); c.bezierCurveTo(x + 13, b - height, x - 4, b - height, x + 10, b - 5);
              }
              c.stroke();
            }
          }
        }
        stamp(c, 366, 606, 1.12);
        c.save(); c.scale(1, .92);
        ring(c, 88, 680, 112, '#72402344', 7); ring(c, 90, 681, 107, '#a1622731', 3);
        ring(c, 90, 677, 105, '#a6511847', 1);
        c.restore();
        ink(c, '02 • 17', 116, 659, 23, '#6e5143', 144, code);
      });
      surface(root, mat(0xffffff, 0, { map }), 0, 8.2, 3, 221, 311);
      slab(root, bronze, 0, 8.3, -148, 90, 4, 30, 4, 1);
      wheel(root, brass, 0, 11, -147, 16, 3);
      for (const s of [-1, 1]) wheel(root, dark, 34 * s, 12.5, -150, 3, 1, 8);
      box(root, brass, 0, 12.3, -134, 85, 1, 4);
    }

    function entryText(c, w, top, gap) {
      const item = typeof Art !== 'undefined' ? Art.ITEMS[opts.item]?.[0] : null;
      const fields = [['HỌ TÊN', opts.name], ['MÓN ĐỒ', item || opts.item], ['NGÀY GỬI', opts.date ? opts.date + ' tháng 11' : '']];
      fields.forEach(([label, v], i) => {
        const y = top + i * gap;
        ink(c, label, 42, y, 18, '#664733', w - 78, code, 'left');
        c.fillStyle = '#60453088'; c.fillRect(40, y + 54, w - 78, 2);
        if (v) ink(c, v, 48, y + 45, 40, penInk, w - 92, script, 'left');
      });
    }
    function ticket() {
      shadow(0, 1, 265, 322);
      box(root, mat(0xb18d67), 0, 1.7, 0, 189, 3.3, 239).rotation.y = -.013;
      const map = texture(512, 640, (c, w, h) => {
        stain(c, w, h, '#f4dfae');
        c.strokeStyle = '#8a3c30'; c.lineWidth = 4; c.strokeRect(19, 18, 474, 605);
        c.fillStyle = '#8a3c30'; c.fillRect(21, 20, 470, 75);
        ink(c, 'PHIẾU NHẬN ĐỒ', 256, 73, 45, '#f9e6bb', 456);
        ink(c, 'QUẦY THẤT LẠC', 146, 154, 22, '#654231', 204, code);
        ink(c, opts.no ? '№ ' + opts.no : '№ ....', 358, 163, 60, redInk, 219, code);
        c.fillStyle = '#654231'; c.fillRect(41, 184, 429, 2);
        entryText(c, 512, 228, 98);
        c.setLineDash([8, 6]); c.strokeStyle = '#80674bbb'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(0, 518); c.lineTo(512, 518); c.stroke(); c.setLineDash([]);
        stamp(c, 406, 529, .91);
        ink(c, 'LIÊN 02   /   GIAO KHÁCH', 183, 580, 21, '#775140', 293, code);
      });
      surface(root, mat(0xffffff, 0, { map, side: T.DoubleSide }), 0, 3.7, 0, 190, 240);
    }

    function book() {
      shadow(0, 1, 543, 402);
      const leather = mat(0x25433b, 11), paper = mat(0xb6996f);
      slab(root, leather, 0, .6, 0, 390, 6, 265, 5, 2);
      box(root, mat(0x601e1a), 4, 7, 88, 13, 2, 111);
      for (const side of [-1, 1]) {
        box(root, paper, side * 95, 12, 0, 188, 14, 253);
        const map = texture(448, 622, (c, w, h) => {
          stain(c, w, h, '#f8e8c1');
          const g = c.createLinearGradient(side < 0 ? w : 0, 0, side < 0 ? w - 86 : 86, 0);
          g.addColorStop(0, '#302019b0'); g.addColorStop(.2, '#462c1640'); g.addColorStop(1, '#39281400');
          c.fillStyle = g; c.fillRect(0, 0, w, h);
          ink(c, side < 0 ? 'SỔ QUẦY' : 'ĐỒ THẤT LẠC', 224, 71, 44, '#343d33', 362, 'bold @px Georgia');
          c.fillStyle = '#364b40'; c.fillRect(35, 91, 376, 4); c.fillRect(35, 99, 376, 2);
          if (side > 0) {
            ink(c, 'SỐ', 84, 166, 29, '#493c34', 75, code);
            ink(c, opts.no || '.........', 260, 172, 58, redInk, 209, code);
            c.save(); c.translate(256, 154); c.rotate(-.05); c.scale(2.42, 1);
            ring(c, 0, 0, 41, '#a12a23c7', 3); c.restore();
            entryText(c, w, 249, 116);
          } else {
            const margin = '#a4322d99'; c.fillStyle = margin; c.fillRect(85, 106, 2, 449);
            for (let j = 0; j < 10; j++) {
              const y = 146 + 45 * j;
              c.fillStyle = '#46544978'; c.fillRect(35, y, 376, 2);
              ink(c, String(j + 1).padStart(2, '0'), 60, y - 8, 23, margin, 44, code);
              if (j > 6) continue;
              c.strokeStyle = '#384945b0'; c.lineWidth = 3; c.beginPath(); c.moveTo(99, y - 7);
              for (let i = 0; i < 16 + j % 3 * 4; i++) {
                const x = 98 + i * 12;
                c.quadraticCurveTo(x + 16, y - 23 - 13 * Math.sin(i + j), x + 12, y - 7);
              }
              c.stroke();
            }
            stamp(c, 290, 463, 1);
          }
          ink(c, side > 0 ? '— 18 —' : '— 17 —', 224, 590, 20, '#6f523b', 120, code);
        });
        const page = new T.PlaneGeometry(.189, .253, 12, 1).rotateX(-PI / 2);
        const v = page.attributes.position;
        for (let j = 0; j < v.count; j++) {
          const x = v.getX(j) * side / .189 + .5;
          v.setY(j, .019 + .007 * Math.sin(PI * Math.sqrt(x)));
        }
        page.computeVertexNormals();
        mesh(root, page, mat(0xffffff, 0, { map }), side * 94.5, 0, 0);
      }
      const pen = group(root, -83, 32, 35);
      pen.rotation.set(-PI / 2, -.035, -.49);
      turned(pen, dark, 0, 0, 0, [[1, -65], [5, -50], [6, 13], [7, 17], [7, 66], [5, 70], [0, 70]], 12);
      wheel(pen, brass, 0, 18, 0, 7.2, 5, 12);
      turned(pen, brass, 0, 0, 0, [[0, -73], [4, -61], [4, -55]], 12);
      box(pen, brass, 0, 47, 7, 3, 38, 2);
    }
    function parcel() {
      const twine = mat(0xeed096), kraft = mat(0xac7647), seam = mat(0x704828);
      shadow(0, 0, 412, 295);
      slab(root, kraft, 0, 1, 0, 286, 159, 196, 4, 3);
      const packing = texture(384, 213, (c, w, h) => {
        stain(c, w, h, '#c0925a', 13);
        c.lineWidth = 3; c.strokeStyle = '#8358359e'; c.beginPath();
        c.moveTo(0, 0); c.lineTo(95, 87); c.lineTo(290, 87); c.lineTo(w, 0);
        c.moveTo(0, h); c.lineTo(95, 91); c.moveTo(w, h); c.lineTo(290, 91); c.stroke();
        c.fillStyle = '#32231024'; c.fillRect(0, 81, 384, 21);
        c.strokeStyle = '#533b2e'; c.strokeRect(28, 116, 82, 62);
        ink(c, '↑ ↑', 68, 162, 44, '#533b2e'); ink(c, 'KHO', 142, 168, 20, '#533b2e', 50, code);
      });
      surface(root, mat(0xffffff, 0, { map: packing }), 0, 80.5, 98.3, 278, 151, false);
      slab(root, seam, 0, 127, 0, 288, 9, 198, 2, 1);
      slab(root, mat(0xbd8c56), 0, 132, 0, 289, 29, 199, 3, 2);
      for (const z of [-101, 101]) box(root, twine, 0, 82, z, 5.2, 161, 3);
      for (const x of [-146, 146]) box(root, twine, x, 82, 0, 3, 161, 5.2);
      box(root, twine, 0, 162.6, 0, 294, 3, 5.2);
      box(root, twine, 0, 163.8, 0, 5.2, 3.2, 202);
      for (const s of [-1, 1]) {
        wire(root, twine, 2.2, [[0, 167, 0], [26 * s, 178, -9 * s], [41 * s, 171, -2 * s],
          [24 * s, 166, 7 * s], [0, 168, 0], [12 * s, 164, 22 * s], [36 * s, 163, 26 * s]], 18);
      }
      // Thẻ giấy đi cùng kiện hàng khi người trực nhấc lên.
      wire(root, twine, 1.4, [[0, 165, 92], [12, 158, 103], [46, 117, 105]], 7);
      const tag = group(root, 63, 83, 104, 'tag');
      tag.rotation.z = .24;
      const tagMap = texture(160, 224, (c, w, h) => {
        const fg = opts.red ? '#fff8e6' : '#342a20';
        c.fillStyle = opts.red ? '#f12218' : '#fffff6'; c.fillRect(0, 0, w, h);
        c.strokeStyle = fg; c.lineWidth = 4; c.strokeRect(9, 9, 142, 206);
        ring(c, 53, 39, 14, '#c99758', 9); ring(c, 53, 39, 6, '#442c18', 12);
        ink(c, 'KHO', 80, 97, 26, fg, 118, code);
        ink(c, opts.no || '—', 80, 157, 55, fg, 123, code);
        c.fillStyle = fg; c.fillRect(30, 179, 100, 5);
      });
      surface(tag, mat(0xffffff, 0, { map: tagMap, emissive: opts.red ? 0x4b0300 : 0x292723, side: T.DoubleSide }), 0, 0, 0, 69, 96, false);
    }

    const builders = { phone, bell, lamp: flashlight, light: banker, rules, stub: ticket, book, parcel };
    builders[id]();
    return root;
  }
  return { make };
})();

