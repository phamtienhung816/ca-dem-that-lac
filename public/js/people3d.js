/* Khách qua quầy. +Z hướng về người trực, hình khối dựng theo mm.
   Mỗi khớp dùng chung một lưới cho cả da, vải, nếp gấp và phụ kiện cố định.
   Dạng quỷ: mặt thật được thay bằng một lưới da mịn dựng trên cùng hộp sọ, biến dạng dần theo demon. */
window.People3D = (() => {
  const { PI, cos, sin, abs, pow, max, min } = Math;
  const around = (n, f) => Array.from({ length: n }, (_, i) => f(i * 2 * PI / n, i));
  const sides = [-1, 1];
  const clamp = n => max(0, min(1, n));
  const round = (n, power) => Math.sign(n) * pow(abs(n), power);
  const fabrics = {
    navy: 0x34596b, red: 0xb43b32, cream: 0xe2d8ba, olive: 0x74805a, plum: 0x854b63,
    sky: 0x91b6bc, brown: 0x84533b, ink: 0x30333c, mint: 0x75ad96, mustard: 0xd8a441, pink: 0xdb8f88
  };
  // mức quỷ sẵn có của ba khuôn mặt không còn là người: [cười rách, há miệng, há quá cỡ, cổ dài]
  const FIENDS = { grin: [1, .22, 0, .5], drown: [1, .8, 0, .35], claw: [1, 1, .12, .75] };
  const smooth = n => { n = clamp(n); return n * n * (3 - 2 * n); };
  const mixn = (a, b, k) => a + (b - a) * k;
  const rnd = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
  // khớp gãy: đứng yên rồi giật mạnh sang tư thế khác
  const jerk = (t, seed, rate) => { const u = t * rate + seed * 7.31, i = Math.floor(u); return mixn(rnd(i + seed * 53), rnd(i + 1 + seed * 53), smooth((u - i) * 6)); };

  /* Da quỷ: loang lổ, gân máu, lỗ chân lông. Một cặp ảnh dùng chung cho mọi khách, vẽ khi cần. */
  let hide = null, morphDepth = null;
  function hideMaps() {
    if (hide) return hide;
    const T = window.THREE, W = 1024, H = 512, rand = (a, b) => a + Math.random() * (b - a);
    const [tone, bump] = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); });
    tone.fillStyle = '#fff'; tone.fillRect(0, 0, W, H); bump.fillStyle = '#808080'; bump.fillRect(0, 0, W, H);
    for (let i = 0; i < 420; i++) {
      const x = rand(0, W), y = rand(0, H), r = rand(6, 58), g = tone.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, ['#2e3b3e30', '#5a30402c', '#48512a26', '#1c181c34'][i % 4]); g.addColorStop(1, '#0000'); tone.fillStyle = g; tone.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 9000; i++) { const x = rand(0, W), y = rand(0, H), r = rand(.4, 1.7); bump.fillStyle = i % 3 ? '#0004' : '#fff3'; bump.fillRect(x, y, r, r); if (i % 4 === 0) { tone.fillStyle = '#1a10142e'; tone.fillRect(x, y, r, r); } }
    // nếp da: ngang trán, dọc quanh miệng
    for (let i = 0; i < 150; i++) {
      const top = i < 60, x = rand(W * .2, W * .8), y = top ? rand(20, 190) : rand(300, H), L = top ? rand(50, 170) : rand(26, 90);
      for (const c of [bump, tone]) { c.strokeStyle = c === bump ? '#0009' : '#160c1040'; c.lineWidth = rand(.8, 2.6); c.beginPath(); c.moveTo(x, y); if (top) c.quadraticCurveTo(x + L / 2, y + rand(-12, 12), x + L, y); else c.quadraticCurveTo(x + rand(-12, 12), y + L / 2, x + rand(-6, 6), y + L); c.stroke(); }
    }
    const vein = (x, y, a, w, n) => {
      for (let i = 0; i < n && w > .35; i++) {
        const nx = x + cos(a) * 9, ny = y + sin(a) * 9;
        for (const c of [tone, bump]) { c.lineCap = 'round'; c.strokeStyle = c === tone ? '#2a1838b0' : '#fffb'; c.lineWidth = c === tone ? w : w * 1.5; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); }
        x = nx; y = ny; a += rand(-.55, .55); w *= .955; if (Math.random() < .16) vein(x, y, a + rand(.5, 1) * (Math.random() < .5 ? -1 : 1), w * .7, n - i);
      }
    };
    for (let i = 0; i < 32; i++) vein(rand(0, W), i % 2 ? rand(0, 130) : rand(200, H), rand(0, 2 * PI), rand(2, 3.8), 26);
    tone.fillStyle = '#fff'; tone.fillRect(0, H - 12, 12, 12); bump.fillStyle = '#808080'; bump.fillRect(0, H - 12, 12, 12); // góc trống cho răng và móng
    return hide = [tone, bump].map((c, i) => { const m = new T.CanvasTexture(c.canvas); if (!i) m.colorSpace = T.SRGBColorSpace; m.anisotropy = 4; m.wrapS = T.RepeatWrapping; return m; });
  }

  const skins = { a: 0xe6ad86, b: 0xd49870, c: 0xf2c6a2, d: 0xc58863, z: 0x9ea693 };

  function create(look = {}, opts = {}) {
    const T = window.THREE, V = T.Vector3, p = { ...look, ...opts };
    const group = new T.Group();
    const cloth = p.cloth || 'shirt', hair = p.hair || 'short', age = p.age || 28, acc = [].concat(p.acc || []);
    const kid = !!p.kid, relaxed = kid || p.relaxed || p.prop === 'lunch';
    const slim = ['long','bun','fringe','bob'].includes(hair) && p.face !== 'grin';
    const suit = cloth === 'jacket' && p.color === 'ink';
    const phase = ((age * 7 + hair.length * 11 + cloth.length * 3) % 19) * .32;
    const build = (slim ? .91 : 1) + (p.jaw || 0)*.009;
    const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
    const tint = (a, k) => new T.Color(a).multiplyScalar(k);
    const skin = skins[p.skin] || skins.a, shadow = mix(skin, 0x422227, .58), crease = mix(skin, 0x240f16, .84);
    const fabric = fabrics[p.color] || fabrics.navy, seam = tint(fabric, .47), fold = tint(fabric, .74);
    const piping = mix(fabric, 0xfff0cd, .27), hairBase = p.hairc || 0x211c1f;
    const strand = p.hairl || mix(hairBase, 0xeddbc2, .039);
    const dark = 0x1b151b, brass = 0xc9a269, ivory = 0xe7dfc6, red = 0xb83129;
    const paint = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    const bright = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false });
    // da ướt của dạng quỷ; rot 0 thì sáng tối y như paint
    const rot = { value: 0 };
    let flesh = null, throat = null, ghoul = null, solid = 1;
    function rouse() {
      if (ghoul) return;
      limber();
      const [map, bumpMap] = hideMaps();
      [flesh, throat] = [0, 1].map(() => {
        const m = new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, map, bumpMap, bumpScale: 0, specular: 0x4c5a5e, shininess: 34 });
        m.onBeforeCompile = sh => {
          sh.uniforms.rot = rot;
          sh.fragmentShader = 'uniform float rot;\n' + sh.fragmentShader
            .replace('#include <map_fragment>', 'diffuseColor.rgb *= mix(vec3(1.), texture2D(map, vMapUv).rgb, rot);')
            .replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\n specularStrength *= rot * smoothstep(.01, .12, dot(vColor, vec3(.33)));');
        };
        return m;
      });
      ghoul = raise(); if (solid < 1) fade(solid);
    }
    const colorCache = new Map();
    function joint(parent, x = 0, y = 0, z = 0) {
      const g = new T.Group();
      parent.add(g); g.position.set(x, y, z);
      return g;
    }
    // forms: các dáng khác của cùng lưới (vẽ lại với cùng số điểm), chỉ dựng khi limber() được gọi
    const latent = [];
    function part(parent, draw, material = paint, forms) {
      const { positions, colors } = trace(draw);
      if (!positions.length) return;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, material);
      mesh.castShadow = !p.noShadow && material === paint;
      parent.add(mesh);
      if (forms) latent.push([mesh, forms]);
      return mesh;
    }
    // Lưới có morph dùng vật liệu riêng và luôn đủ ba dáng, để renderer khỏi đổi chương trình qua lại giữa các lưới.
    let supple = null;
    function limber() {
      if (supple) return;
      supple = paint.clone(); morphDepth ||= new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
      for (const [mesh, forms] of latent) {
        const geo = mesh.geometry, P = geo.attributes.position.array, N = geo.attributes.normal.array, C = geo.attributes.color.array, M = { position: [], normal: [], color: [] };
        const less = (a, b) => { const d = new Float32Array(b.length); if (a) for (let i = 0; i < d.length; i++) d[i] = a[i] - b[i]; return new T.BufferAttribute(d, 3); };
        for (let i = 0; i < 3; i++) {
          const f = forms[i] && trace(forms[i]);
          M.position.push(less(f?.positions, P)); M.normal.push(less(f && normals(f.positions, forms[i].soft), N)); M.color.push(less(f?.colors, C));
        }
        geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(P.length / 3 * 2).fill(.004), 2));
        geo.morphAttributes = M; geo.morphTargetsRelative = true; geo.boundingSphere = null;
        mesh.updateMorphTargets(); mesh.material = supple; mesh.customDepthMaterial = morphDepth;
      }
    }
    // soft: gộp pháp tuyến ở các điểm trùng nhau cho da mịn, thay vì từng mặt phẳng
    function normals(P, soft) {
      const n = P.length, out = new Float32Array(n), sum = new Map(), at = new Array(n / 3);
      for (let i = 0; i < n; i += 9) {
        const ax = P[i+3]-P[i], ay = P[i+4]-P[i+1], az = P[i+5]-P[i+2], bx = P[i+6]-P[i], by = P[i+7]-P[i+1], bz = P[i+8]-P[i+2];
        const x = ay*bz - az*by, y = az*bx - ax*bz, z = ax*by - ay*bx;
        for (let j = 0; j < 9; j += 3) {
          let v; if (soft) { const k = (Math.round(P[i+j]*4) + 8192) * 268435456 + (Math.round(P[i+j+1]*4) + 8192) * 16384 + Math.round(P[i+j+2]*4) + 8192; v = sum.get(k); if (!v) sum.set(k, v = [0, 0, 0]); } else v = j ? at[i/3] : [0, 0, 0];
          at[(i+j)/3] = v; if (soft || !j) { v[0] += x; v[1] += y; v[2] += z; }
        }
      }
      for (let i = 0; i < at.length; i++) { const [x, y, z] = at[i], l = Math.hypot(x, y, z) || 1; out[i*3] = x/l; out[i*3+1] = y/l; out[i*3+2] = z/l; }
      return out;
    }
    function trace(draw) {
      const positions = [], colors = [];
      function tri(c, a, b, d) {
        let rgb = c;
        if (!c.isColor) {
          if (!colorCache.has(c)) colorCache.set(c, new T.Color(c));
          rgb = colorCache.get(c);
        }
        positions.push(...a, ...b, ...d);
        for (let i = 0; i < 3; i++) colors.push(rgb.r, rgb.g, rgb.b);
      }
      function patch(c, ...pts) {
        for (let i = 2; i < pts.length; i++) tri(c, pts[0], pts[i - 1], pts[i]);
      }
      function connect(c, lower, upper, loop = true) {
        const n = lower.length;
        for (let i = 0; i < (loop ? n : n - 1); i++) {
          const j = (i + 1) % n;
          patch(c, lower[i], lower[j], upper[j], upper[i]);
        }
      }
      // Từng vòng từ dưới lên, cấu trúc [y, bán kính ngang, bán kính sâu, z, x, màu].
      function rings(c, rows, n = 12, power = 1) {
        let last;
        for (const [y, w, d, z = 0, x = 0, color = c] of rows) {
          const row = around(n, a => [x + w * round(sin(a), power), y, z + d * round(cos(a), power)]);
          if (!last) patch(color, ...row.slice().reverse());
          else connect(color, last, row);
          last = row;
        }
        patch(c, ...last);
      }
      function oval(c, x, y, z, w, h, d, n = 8, steps = 5) {
        const rows = [];
        for (let i = 0; i <= steps; i++) {
          const a = PI * (i / steps - .5) * .98;
          rows.push([y + h * sin(a), w * cos(a), d * cos(a), z, x]);
        }
        rings(c, rows, n);
      }
      function box(c, x, y, z, w, h, d) {
        const row = H => [[x-w/2,H,z+d/2],[x+w/2,H,z+d/2],[x+w/2,H,z-d/2],[x-w/2,H,z-d/2]];
        const lo = row(y-h/2), hi = row(y+h/2);
        connect(c, lo, hi); patch(c, ...lo.reverse()); patch(c, ...hi);
      }
      // Dải nối theo đường gấp, bán kính có thể đổi tại mỗi khớp.
      function line(c, pts, r, n = 6) {
        let last, axis;
        for (let i = 0; i < pts.length; i++) {
          const origin = new V(...pts[i]);
          const dir = new V(...pts[min(i + 1, pts.length - 1)]).sub(new V(...pts[max(0, i - 1)])).normalize();
          if (!axis) axis = abs(dir.z) < .85 ? new V(0, 0, 1) : new V(0, 1, 0);
          const side = new V().crossVectors(dir, axis).normalize();
          axis = new V().crossVectors(side, dir).normalize();
          const size = Array.isArray(r) ? r[i] : r;
          const row = around(n, a => origin.clone().addScaledVector(axis, size * cos(a)).addScaledVector(side, size * sin(a)).toArray());
          const hue = Array.isArray(c) ? c[i] : c;
          if (last) connect(hue, last, row);
          else patch(hue, ...row.slice().reverse());
          last = row;
        }
        patch(Array.isArray(c) ? c.at(-1) : c, ...last);
      }
      draw({ tri, patch, connect, rings, oval, line, box });
      return { positions, colors };
    }

    const rig = joint(group);
    rig.scale.setScalar(kid ? .000823 : .001);
    const upper = joint(rig), body = joint(upper), head = joint(upper, 0, 1540, 12);
    body.scale.x = build;
    head.scale.set(kid ? 1.1 : 1 + (p.jaw || 0) * .009, kid ? 1.015 : 1 + .038*cos(phase), 1);
    const human = joint(head), plain = joint(human), mouth = joint(plain, 0, -79, 0);
    const eyes = [], arms = [], legs = [];

    // Mặt cắt hộp sọ theo xương hàm, gò má, hốc mắt, trán. Trục y=0 ngang mắt.
    const jaw = (p.jaw || 0) - (slim ? 5 : 0);
    const skull = [
      [-133, 26, 84, 21], [-123, 43 + jaw, 99, -14], [-103, 68 + jaw, 102, -33],
      [-79, 78 + jaw, 105, -64], [-52, 83, 102, -82], [-28, 91, 99, -92],
      [-12, 94, 96, -98], [2, 94, 91, -103], [21, 95, 104, -107],
      [50, 96, 104, -106], [82, 88, 97, -98], [111, 69, 78, -85], [131, 36, 41, -58], [136, 9, 9, -29]
    ];
    function faceDepth(x, y) {
      const i = max(1, skull.findIndex(row => row[0] >= y));
      const [y0, w0, f0] = skull[i - 1], [y1, w1, f1] = skull[i], a = clamp((y - y0) / (y1 - y0));
      const w = w0 + a * (w1 - w0);
      return (f0 + a * (f1 - f0)) * max(0, 1 - pow(abs(x / w), 2.5)) ** .5;
    }
    const at = (x, y, d = 2) => [x, y, faceDepth(x, y) + d];
    const face = part(head, ({ patch, connect }) => {
      let lower;
      for (const [y, w, front, back] of skull) {
        const ring = around(24, a => {
          const x = w * sin(a);
          return [x, y, cos(a) > 0 ? faceDepth(x, y) : back * -cos(a)];
        });
        if (!lower) patch(shadow, ...ring.slice().reverse());
        else connect(y < -110 ? tint(skin, .84) : skin, lower, ring);
        lower = ring;
      }
      patch(skin, ...lower);
    });
    const dead = mix(mix(skin, 0xffffff, .12), p.face === 'drown' ? 0x64979d : 0x96a5a6, .88), bruise = 0x3c2a33;
    const ear = (c, d, h) => ({ oval }) => { for (const s of sides) {
      oval(c, s * 96, -17 + h * .3, -3, 14, 29 + h, 18);
      oval(d, s * 100, -17 + h * .3, 11, 6, 16 + h * .6, 5);
    } };
    const ears = part(head, ear(skin, shadow, 0), paint, [ear(dead, bruise, 13)]);
    const brow = (lift, dz, thin) => ({ line }) => { for (const s of sides) {
      const from = (p.brow === 'sad' ? 31 : p.brow === 'mad' ? 14 : p.brow === 'up' ? 30 : 22) - lift * .3;
      const to = (p.brow === 'sad' ? 22 : p.brow === 'mad' ? 37 : p.brow === 'up' ? 39 : 29) + lift;
      const c = age > 60 ? 0x79655a : hairBase, w = (slim ? [2,3.2,2.8,1.8,.2] : [3,5,4,3,.5]).map(v => v * thin);
      line(c, [at(s*14,from,dz),at(s*27,from+1,dz),at(s*52,to,dz),at(s*65,to-3,dz*.7+.6),at(s*76,to-12,dz*.2+1.6)], w);
    } };
    const brows = part(human, brow(0, 2, 1), paint, [brow(4, 5, .95), brow(9, 10, .8)]);

    part(plain, ({ rings, oval, line, patch }) => {
      rings(skin, [[-56,6,3,108],[-50,17,13,112,0,shadow],[-42,15,17,116],[-29,12,18,107],[-6,10,16,100],[18,12,10,95]], 8);
      for (const s of sides) {
        oval(skin, s * 14, -46, 109, 10, 8, 12);
        oval(crease, s * 13, -51, 118, 5, 2.4, 3);
        const bag = age > 45 ? shadow : tint(skin, .81);
        patch(bag, at(s*18, -7), at(s*39, -21), at(s*62, -15), at(s*69, 1), at(s*42, -7));
        if (age > 30) line(bag, [at(s*21,-13), at(s*36,-21),at(s*54,-22),at(s*69,-14)],[.4,1.4,1.5,.25]);
        if (age>=50 && !slim) for (let j=0;j<5;j++) {
          oval(crease, ...at(s*(46+4*j),-27-(j*13+s*3)%11), 1+(j%2)*.7,1.3,1);
        }
        if (age > 45) {
          line(shadow, [at(s*20,-47),at(s*34,-62),at(s*43,-81),at(s*42,-96)],[.4,1.4,1.7,.35]);
          for (const y of [-3,-9]) line(crease,[at(s*58,-6),at(s*72,y),at(s*82, y*1.5)],[.2,1,.15]);
        }
        if (p.tears || p.face === 'drown') {
          const c = p.tears ? 0xcbe9ed : 0x181826;
          line(c, [at(s*44,-8,6),at(s*46,-25,4),at(s*48,-45,3),at(s*45,-62),at(s*47,-79)], [3,2,2.5,1.7,2.1]);
          oval(c, ...at(s*47,-79), 3, 5.2, 3);
        }
      }
      if (age >= 50) for (const y of [45, 54]) {
        line(shadow,[at(-49,y),at(-20,y+3),at(0,y+1),at(23,y+3),at(49,y)], [.1,1,1,1,.1]);
      }
    });
    for (const s of sides) {
      const root = joint(human, s * (39 + 2.6*sin(phase)), 0, 94);
      root.rotation.y = s * .2;
      const normal = joint(root), iris = joint(normal), shine = joint(root);
      const droop = age > 58 ? 2.5 : 0;
      const eyeball = (white, wide, rim) => ({ patch, line, oval }) => {
        oval(rim, 0, 3, -3, 28, 15 + wide * 1.6, 5);
        const edge = [[-22*s,-2,4],[-12*s,6+wide,9],[2*s,9-droop+wide,10],[14*s,8-droop+wide,8],[23*s,2,2],[12*s,-5-wide*.8,7],[-5*s,-7-wide*.8,8]];
        for (let i = 0; i < edge.length; i++) patch(white, [0,0,11], edge[i], edge[(i+1)%edge.length]);
        line(dark, edge.slice(0,5), [1,2,2.2,2,1.1]);
        line(crease,[edge[4],edge[5],edge[6],edge[0]],[1,1,.6,.3]);
      };
      const ball = part(normal, eyeball(0xe8d9be, 0, crease), paint, [eyeball(0xb9ab97, 4, 0x2a1015), eyeball(0x120b0e, 5, 0x0c0508)]);
      part(iris, ({ oval }) => {
        oval(p.iris || 0x493127, -s * 2, 1, 10, 8, 8, 3, 12);
        oval(0x08090b, -s * 2, 1, 12, 5.6, 6, 2, 10);
      });
      part(iris, ({ oval }) => oval(0xffedd1, -s*2-2.8, 4, 14, 1.7, 1.8, 1), bright);
      eyes.push({ s, root, normal, iris, shine, ball });
      if (p.glow) {
        part(shine, ({ oval }) => {
          oval(0xeb3f24, 0, 1, 11, 25, 14, 5, 12);
          oval(0xffefa2, 0, 1, 14, 22, 11, 6, 12);
          oval(0xffffff, 0, 1, 17, 17, 9, 6, 12);
          oval(0x510a08, -s * 2, 1, 23, 2, 6, 1);
        }, bright);
      }
    }

    const lip = mix(0x821e26, skin, slim ? .22 : .42);
    const wide = p.mouth === 'wide', open = p.mouth === 'open', smile = p.mouth === 'smile';
    const stitched = joint(plain);
    part(mouth, ({ connect, line, box }) => {
      const w = wide ? 46 : open ? 23 : 34;
      const lift = wide ? 14 : smile ? 8 : p.mouth === 'sad' ? -8 : 0;
      const h = wide ? 6 : open ? 9 : 1.3;
      const edge = (a, d) => Array.from({length: 13}, (_, i) => {
        const x = (i - 6) / 6;
        return [x*w, lift*x*x + a*(1-x*x) + (a>0 && abs(x)<.12 ? -1 : 0), 110 - x*x*w*.21 + d];
      });
      connect(0x35111a, edge(-h,0), edge(h,0), false);
      connect(lip, edge(h,0), edge(h+5,-3), false);
      connect(mix(lip,skin,.17), edge(-h-6,-3), edge(-h,0), false);
      line(0x451620, edge(h,1), 1.25, 4);
      if (wide || open) for (let i=-3;i<=3;i++) {
        const x = i / 5;
        box(ivory,x*w, lift*x*x + 2.3,111-x*x*w*.21,w*.17,4.8,2);
      }
    });
    if (p.face === 'husk') part(stitched, ({ line, oval }) => {
      line(crease, [at(-38,-79,5),at(0,-81,4),at(38,-79,5)], 4);
      for (let i=-3;i<=3;i++) {
        const x = i*10;
        const a = at(x-2,-68), b = at(x+3,-92);
        line(0x171417,[a,at(x,-80,8),b],1.8);
        for (const point of [a,b]) oval(0x5e161c,...point,3,2.5,2);
      }
    });
    /* Đầu quỷ: lưới cột × hàng bọc quanh hộp sọ, giữa hai môi có năm hàng gấp vào trong làm khoang miệng.
       Bốn dáng nối tiếp nhau: mặt thường, cười rách, há miệng, há quá cỡ. */
    const STAGES = [
      { pit: 0, gaunt: 0, nose: 1, smile: 0, lift: 0, turn: 0, drop: 0, torn: 0, rot: 0 },
      { pit: .5, gaunt: .4, nose: .92, smile: 1, lift: 3, turn: .03, drop: 12, torn: .22, rot: .45 },
      { pit: 1, gaunt: 1, nose: .34, smile: .5, lift: 13, turn: .3, drop: 42, torn: 1, rot: 1 },
      { pit: 1, gaunt: 1.2, nose: .3, smile: .2, lift: 15, turn: .5, drop: 96, torn: 1.2, rot: 1 }
    ];
    const LIP = -79, WIDE = 66, bump = v => Math.exp(-v * v);
    // hộp sọ nội suy mịn, trùng các mặt cắt ở trên
    function bone(y) {
      const i = max(1, min(skull.length - 1, skull.findIndex(r => r[0] >= y))), a = skull[i-1], b = skull[i], o = skull[i-2] || a, c = skull[i+1] || b, h = b[0] - a[0], t = clamp((y - a[0]) / h);
      const f = j => { const m = (b[j]-o[j]) / (b[0]-o[0]) * h, n = (c[j]-a[j]) / (c[0]-a[0]) * h, u = 1 - t; return a[j]*u*u*(1+2*t) + m*t*u*u + b[j]*t*t*(3-2*t) - n*t*t*u; };
      return [f(1), f(2), f(3)];
    }
    const tones = { skin: new T.Color(skin), dead, pit: new T.Color(0x0d0609), lip: new T.Color(lip), raw: new T.Color(0x4a0d12), black: new T.Color(0x0f090d), gum: new T.Color(0x57191e), throat: new T.Color(0x050203), maw: new T.Color(0x260a0e) };
    function skinAt(o, y0, th, low, ragged) {
      const [w, f, b] = bone(y0), sn = sin(th), cs = cos(th), X = w * abs(sn), fr = smooth(cs * 4), c = new T.Color();
      let x = w * sn, y = y0, z = cs > 0 ? f * pow(max(0, 1 - pow(abs(sn), 2.5)), .5) : b * -cs;
      const cheek = bump((X-64)/20) * bump((y0+61)/17), temple = bump((X-84)/15) * bump((y0-36)/22);
      let out = o.gaunt * (10*bump((y0-28)/9)*bump((X-40)/32) + 12*bump((X-63)/17)*bump((y0+25)/10) - 21*cheek - 11*temple);
      const tip = smooth((22-y0)/66), ridge = y0 > -44 ? pow(clamp((24-y0)/68), 1.3) : clamp((y0+60)/16);
      out += o.nose * (25*ridge*bump(X/(6+6*tip)) + 7*bump((X-13)/6)*bump((y0+46)/7));
      const nostril = bump((X-7)/(4.5-.8*o.gaunt)) * bump((y0+51-8*o.gaunt-X*.5*o.gaunt)/(4+7*o.gaunt)), hole = pow((X-39)/26, 2) + pow((y0-1+(X-39)*.22)/(19+5*o.pit), 2);
      const deep = nostril*(5+9*o.gaunt) + (5+38*o.pit)*Math.exp(-pow(hole, 2.2));
      x += sn * out * fr; z += (cs * out - deep) * fr;
      const t = cs > 0 ? X / WIDE : 2, inside = t < 1, d = abs(y0 - LIP), curl = o.smile * 36 * pow(min(t, 1.15), 2) * fr;
      if (inside) { z += 4*fr*bump(d/6); y += ragged * o.torn * 5 * Math.exp(-d/5); }
      if (!low) y += smooth(1 - d/72) * (curl + o.lift*max(0, 1-t*t));
      else {
        y += smooth(1 - d/54) * curl;
        const J = mixn(pow(1 - pow(min(t, 1), 2.4), .8), 1, smooth(d/46)) * smooth(cs*2 + .4), a = o.turn * J, yy = y + 25, zz = z + 5;
        y = yy*cos(a) - zz*sin(a) - 25 - o.drop*J; z += (zz*cos(a) + yy*sin(a) - zz) * .5; x *= 1 - .1*J*o.gaunt;
      }
      c.copy(tones.skin).lerp(tones.dead, o.rot).multiplyScalar(1 - .5*min(1, o.gaunt)*(cheek + temple)*fr);
      c.lerp(tones.pit, clamp(min(1, .12 + o.pit*1.2) * Math.exp(-pow(hole/2.3, 1.4)) * fr));
      c.lerp(tones.black, clamp(nostril*fr*1.2));
      // vệt đen chảy từ hốc mắt
      const run = max(bump((X-33-3*sin(y0*.16))/3.5), .8*bump((X-49-2*sin(y0*.21))/3)) * smooth((-8-y0)/12) * smooth((y0+118)/50);
      c.lerp(tones.black, clamp(run * o.rot * (p.face === 'drown' ? 1 : .8) * fr));
      if (inside || t < 1.2) {
        const edge = Math.exp(-pow(d/(5+3*o.torn), 2)) * fr;
        c.lerp(tones.lip, clamp(edge * (X < 34 ? 1 : o.smile)));
        c.lerp(tones.raw, clamp(o.torn * (edge*.95 + .9*bump((X-WIDE)/10)*bump(d/13) + .55*(low ? smooth(1-d/46) : 0)*bump((x-9)/6))));
      }
      return { p: [x, y, z], c };
    }
    function raise() {
      const COL = 28, N = COL*2 + 1, spin = Array.from({ length: N }, (_, i) => { const t = i/COL - 1; return PI * Math.sign(t) * (.42*abs(t) + .58*pow(abs(t), 2.3)); });
      const above = [136,131,122,112,101,90,80,71,63,55,48,42,36,31,26,21,16,11,6,1,-4,-9,-14,-19,-24,-29,-34,-39,-44,-49,-54,-59,-64,-69,-73,-76,LIP], below = [LIP,-82,-86,-91,-97,-104,-111,-118,-124,-129,-133], index = [], uv = [];
      const flat = (n) => { while (n--) uv.push(.004, .004); };
      const looks = STAGES.map((o, stage) => {
        const pos = [], col = [], first = !stage, put = ({ p, c }) => { pos.push(...p); col.push(c.r, c.g, c.b); };
        const strip = (rows, cols, base, loop) => { if (first) for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - (loop ? 0 : 1); i++) { const a = base + j*cols + i, b = base + j*cols + (i+1)%cols; index.push(a, a+cols, b, b, a+cols, b+cols); } };
        const gash = (i, low) => .55*rnd(i*2.7 + (low ? 31 : 0)) + .3*(rnd(i*2.7 - 2.7 + (low ? 31 : 0)) + rnd(i*2.7 + 2.7 + (low ? 31 : 0)));
        const skinRow = (y, low) => spin.forEach((th, i) => { put(skinAt(o, y, th, low, gash(i, low))); if (first) uv.push(i/(N-1), (y+140)/280); });
        above.forEach(y => skinRow(y));
        const lips = spin.map((th, i) => [skinAt(o, LIP, th, 0, gash(i, 0)).p, skinAt(o, LIP, th, 1, gash(i, 1)).p, cos(th) > 0 ? smooth((1 - abs(bone(LIP)[0]*sin(th))/WIDE)/.09) : 0]);
        const fold = (c, f) => lips.forEach(([u, l, q]) => { const g = f(u, l); put({ p: u.map((v, j) => mixn(v, g[j], q)), c }); });
        fold(tones.gum, u => [u[0], u[1]+7, u[2]-10]); fold(tones.maw, u => [u[0]*.82, u[1]+6, u[2]-46]); fold(tones.throat, (u, l) => [u[0]*.4, (u[1]+l[1])/2+6, 30]);
        fold(tones.maw, (u, l) => [l[0]*.82, l[1]-3, l[2]-46]); fold(tones.gum, (u, l) => [l[0], l[1]-6, l[2]-10]); if (first) flat(5*N);
        below.forEach(y => skinRow(y, 1));
        for (const k of [.6, .05]) { const at = pos.length - N*3*(k === .6 ? 1 : 2); for (let i = 0; i < N; i++) put({ p: [pos[at+i*3]*k, pos[at+i*3+1] - (k === .6 ? 5 : 7), pos[at+i*3+2]*k - 16], c: tones.maw }); if (first) flat(N); }
        strip(above.length + 5 + below.length + 2, N, 0);
        // răng: hàng ngoài người nhưng quá nhiều và so le, hàng trong nhỏ và nhọn
        const bite = stage ? 1 : 0, fang = max(0, min(1, stage - 1));
        const tooth = (x, low, size, wide, back, seed) => { const len = max(.5, size);
          const th = Math.asin(max(-1, min(1, x / bone(LIP)[0]))), [X, Y, Z] = skinAt(o, LIP, th, low, 0).p, up = low ? 1 : -1, base = pos.length / 3, lean = rnd(seed)*4.5*fang; wide *= 1 + .28*rnd(seed*1.7)*fang;
          [[-6, 1, 0], [len*.45, mixn(1.02, .84, fang), 1], [len*mixn(.93, .8, fang), mixn(.94, .42, fang), 2], [len, mixn(.7, .05 + (seed%5 === 2 ? .3 : 0), fang), 2]].forEach(([h, k, c]) => {
            for (const [a, b] of [[-1, 1], [0, 1.45], [1, 1], [1, -1], [-1, -1]]) { const dx = a*wide*k + lean*max(0, h)/len, dz = b*2.4*k - (h < 0 ? 10 : 6) - back; put({ p: [X + cos(th)*dx + sin(th)*dz, Y + up*h, Z - sin(th)*dx + cos(th)*dz], c: enamel[back ? 1 : 0][c] }); }
          }); if (first) flat(20); strip(4, 5, base, 1);
        };
        for (let i = 0; i < 17; i++) { const s = (i-8)/8, x = 61*s*(1.12 - .12*s*s), r = abs(rnd(i*3.3)); tooth(x, 0, bite*mixn(9.5 - 3*abs(s), i === 6 ? 4 : 10 + 14*r + (abs(i-8) === 3 ? 10 : 0) - 5*abs(s), fang), 3.5, 0, i); }
        for (let i = 0; i < 15; i++) { const s = (i-7)/7, x = 58*s*(1.12 - .12*s*s), r = abs(rnd(i*5.1+2)); tooth(x, 1, bite*mixn(8.5 - 3*abs(s), i === 9 ? 3 : 8 + 15*r + (abs(i-7) === 3 ? 8 : 0) - 4*abs(s), fang), 3.6, 0, i+40); }
        for (let i = 0; i < 9; i++) for (const low of [0, 1]) tooth((i-4)*10.5 + rnd(i+low*9)*2, low, 2 + fang*(9 + 6*abs(rnd(i*7+low))), 2.8, 17, i+80+low*20);
        // sợi thịt còn dính ở khoé miệng và dãi
        for (const [x, r, back, sag] of [[-61,2.6,2,0],[-55,1.7,4,0],[-47,1.1,6,0],[60,2.4,2,0],[52,1.6,4,0],[-17,.7,9,3],[8,.9,8,5],[29,.6,10,2]]) {
          const th = Math.asin(x / bone(LIP)[0]), a = skinAt(o, LIP, th, 0, 0).p, b = skinAt(o, LIP, th, 1, 0).p, base = pos.length / 3;
          for (let j = 0; j <= 4; j++) { const t = j/4, k = r*(1 - .75*sin(PI*t)) * bite; for (const e of [-1, 1]) put({ p: [mixn(a[0], b[0], t) + e*k + sag*sin(PI*t)*.4, mixn(a[1], b[1], t), mixn(a[2], b[2], t) - back + e*k*.4], c: sag ? tones.maw : tones.raw }); }
          if (first) flat(10); strip(5, 2, base);
        }
        const g = new T.BufferGeometry(); g.setIndex(index); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
        return { position: g.attributes.position, normal: g.attributes.normal, color: new T.Float32BufferAttribute(col, 3) };
      });
      const geo = new T.BufferGeometry(); geo.setIndex(index); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      for (const k of ['position', 'normal', 'color']) {
        geo.setAttribute(k, looks[0][k]);
        geo.morphAttributes[k] = [1, 2, 3].map(j => new T.Float32BufferAttribute(looks[j][k].array.map((v, i) => v - looks[j-1][k].array[i]), 3));
      }
      geo.morphTargetsRelative = true;
      const mesh = (g, m, home) => { const o = new T.Mesh(g, m); o.castShadow = !p.noShadow; o.frustumCulled = false; home.add(o); return o; };
      const mask = mesh(geo, flesh, head); mask.customDepthMaterial = morphDepth;
      // nhãn cầu đen ướt nằm sâu trong hốc, đồng tử là một chấm sáng
      const pits = sides.map(s => { const g = joint(head, s*39, 0, 45); const o = mesh(new T.SphereGeometry(15, 14, 10), gloss ||= new T.MeshPhongMaterial({ color: 0x060407, specular: 0x222a2c, shininess: 60 }), g); o.castShadow = false; part(g, ({ oval }) => oval(p.face === 'drown' ? 0xcdeee6 : 0xfbf6dd, 0, 0, 15, 2.4, 2.4, 1.4, 8), bright); return g; });
      // tóc bết rũ trước mặt
      const locks = acc.includes('helmet') ? null : part(head, wisps);
      // cổ dài gân guốc, uốn lại mỗi khung hình
      const R = 11, S = 20, n = R*S, neck = new T.BufferGeometry(), idx = [], nuv = [];
      for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { nuv.push(i/S*.8 + .1, .1 + j/R*.8); if (j < R-1) { const a = j*S+i, b = j*S+(i+1)%S; idx.push(a, b, a+S, b, b+S, a+S); } }
      neck.setIndex(idx); neck.setAttribute('uv', new T.Float32BufferAttribute(nuv, 2)); for (const k of ['position', 'normal', 'color']) neck.setAttribute(k, new T.BufferAttribute(new Float32Array(n*3), 3).setUsage(T.DynamicDrawUsage));
      const cord = (u, a) => 13*bump((abs(a) - .5 - .5*u)/.2) + 8*bump(a/.24)*(.6 + .9*bump((u-.62)/.12)) - 9*bump((abs(a) - .3 - .12*u)/.16) + 7*bump((PI-abs(a))/.3)*(.4 + .6*abs(sin(u*21)));
      const table = [0, 1].map(m => Array.from({ length: R*S }, (_, q) => { const u = Math.floor(q/S)/(R-1), a = ((q%S)/S*2 - 1)*PI; return m ? 31 + 30*pow(1-u, 2.2) + 6*u*u + cord(u, a)*(1 - .5*u*u) : 58 + 4*u; }));
      return { mask, pits, locks, neck: mesh(neck, throat, upper), R, S, table };
    }
    let gloss = null;
    const enamel = [[0x4a2a1e, 0xa5946a, 0xd6caa2], [0x2c1712, 0x6b5a3e, 0x9a8a62]].map(a => a.map(c => new T.Color(c)));
    const wisps = ({ line }) => { for (let i = 0; i < 8; i++) {
      const s = i % 2 ? 1 : -1, x = s*[14,30,24,52,44,58,8,37][i], r = abs(rnd(i*4.7)), len = (thin ? 40 : 60) + 130*r*r, z = 111 - x*x*.0062, w = 13*rnd(i+3), e = -s*9*r;
      const hang = [[x*.8,106,z-28],[x+w*.3,74,z+1],[x+e+w,30,z+7],[x+e*2-w*.7,72-len*.75,z+8],[x+e*1.5+w*.8,44-len,z+2]];
      const curve = new T.CatmullRomCurve3(hang.map(a => new V(...a))).getPoints(9);
      line(i % 3 ? hairBase : strand, curve.map(a => a.toArray()), curve.map((_, j) => 4.2*pow(1 - j/9.2, 1.1)), 5);
    } };


    const thin = hair === 'thin', bob = hair === 'bob', long = hair === 'long';
    part(head, ({ rings, oval, line, patch }) => {
      if (acc.includes('helmet')) {
        rings(red, [[31,110,122],[45,116,127],[93,108,115],[137,81,86],[155,35,40]], 16);
        rings(dark, [[24,111,124],[32,112,124]], 16);
        oval(0x83231d,0,37,86,110,8,89,12);
        for (const s of sides) line(dark, [[s*102,36,15],[s*94,-58,15],[s*39,-128,56],[0,-137,63]], 6);
        return;
      }
      if (!thin) {
        const fringe = hair === 'fringe' || bob;
        rings(hairBase, [[-85,66,54,-39],[-44,95,68,-40],[3,102,80,-33],
          [fringe?43:68,106,117,-3],[105,91,110,-4],[133,64,79,-9,-5],[151,21,32,-11,-9]],16);
        if (hair === 'bun' && !acc.includes('nonla')) {
          oval(hairBase,0,125,-74,66,75,71,12,8);
          for (let i=0;i<3;i++) line(strand,[[-58+i*10,151,-56],[-25,177,-28],[12,189-i*8,-32],[55,163,-60]],3);
        }
        if (fringe || hair === 'messy') for (let i=-4;i<=4;i++) {
          const x = 17*i, y = hair === 'messy' ? 36 + (i*31)%23 : 36 + abs(i*3)%7;
          const z = 117-abs(x*x*.005);
          line(hairBase, [[x*.5,135,39],[x*.83,102,z-20],[x,59,z-7],[x+(hair==='messy'?11:4),y,z]], [12,23,15,hair==='messy'?1:7]);
          line(strand, [[x*.7,122,z-20],[x,79,z+6],[x+4,y+3,z+4]],[1,2,.25]);
        }
        if (!fringe && hair !== 'messy') {
          const partX = hair === 'part' ? -47 : hair === 'short' ? 26 : 0;
          for (const s of sides) for (let i=0;i<4;i++) {
            const tuck = (hair === 'part' && s>0) ? 26 : 0;
            const path = [[partX,112+i*5,73-i*7], [partX*.6+33*s,83+i*10-tuck,99-i*8],
              [s*70,62+i*12-tuck*.4,77-i*4], [s*92,24+i*17,29-i*9]];
            line(hairBase,path,[15,24,22,15]);
            line(strand,path.map(([x,y,z],j)=>[x+s*j*2,y+4,z+([13,21,18,10][j])]), [1,2,1,.1]);
          }
        }
      }
      for (const s of sides) {
        if (long || bob || hair === 'fringe') {
          const l = long ? -345 : bob ? -142 : -115;
          for (let i=0; i<4; i++) {
            const x = 97-i*3, z = 39-i*37;
            const f = [[s*x*.68,85,z],[s*x,23,z],[s*(102-i),-71,z],[s*(99-i*7),l,z+16]];
            if (long) {
              f[3] = [s*(124-i*11),-219,i===0?117:z-12];
              f.push([s*(128-i*13),l+i*14+28*s,i===0?129:z-7]);
            }
            line(hairBase, f, long?[26,26,28,21,5]:[26,26,28,15]);
            line(strand, f.map(([x,y,z])=>[x+s*19,y,z+14]), long?[1,2.4,1.6,1,.2]:[1,2.4,1.6,.2]);
          }
          if (s<0) rings(hairBase,[[l,93,45,-56],[-48,107,71,-49],[74,90,68,-41]]);
          if (p.face === 'drown') {
            for (let j=1;j<=3;j++) line(hairBase, [[s*19*j,83,109],[s*j*23,7,117],[s*(j*18+17),-89,105],[s*(j*31+20),-209,132]],[10,5,4,1]);
          }
        } else {
          line(hairBase,[[s*71,thin?75:91,-29],[s*91,49,-3],[s*97,22,23],[s*87,-18,41]], [thin?14:26,19,15,6]);
          for (let i=0;i<3;i++) line(strand, [[s*85,76,-24+i*16],[s*106,29,-3+i*18],[s*98,-4,9+i*15]], [1,2.4,.2]);
        }
      }
      if (acc.includes('nonla')) {
        rings(0xd0ae70, [[59,244,244],[63,244,244],[224,11,11],[226,3,3]],24);
        for (let i=0;i<5;i++) {
          const y=62+30*i,w=247-i*43;
          rings(0x8d6037, [[y,w,w],[y+4,w-6,w-6]],24);
        }
        for (const s of sides) line(0x8c2f45, [[s*150,63,26],[s*83,-58,33],[0,-139,69]], 4);
      }
      if (acc.includes('glasses')) {
        line(dark,[[-91,3,48],[-76,11,98],[0,6,126],[76,11,98],[91,3,48]],4);
        for (const s of sides) {
          oval(0x091014, s*44,-1,111,37,23,12,12);
          patch(0x799399,[s*22,5,124],[s*53,15,124],[s*34,-7,124]);
        }
      }
    });

    const nape = part(body, ({ rings }) => {
      rings(shadow, [[1328,65,55],[1400,59,57],[1455,62,58]],12);
      rings(skin, [[1359,58,58],[1391,61,58],[1425,59,52,0,0,shadow]],12);
    });
    const dress = cloth === 'aodai', wool = cloth === 'wool', rain = cloth === 'rain', coat = cloth === 'jacket';
    const collared = ['shirt','uniform','jacket'].includes(cloth);
    part(body, ({ line, patch, rings, oval, box }) => {
      // Thân áo, đường dập vai, bâu và khuy theo từng nghề.
      rings(fabric, [[dress?468:792,dress?225:197,136], [814,196,136],[904,188,134],[1024,164,119,5],
        [1140,182,119,8],[1254,199,117,5],[1317,193,100],[1355,146,79],[1385,72,57]],16,.8);
      if (coat) {
        patch(ivory,[-61,1360,84],[61,1360,84],[67,1260,129],[-67,1260,129]);
        patch(ivory,[-67,1260,129],[67,1260,129],[0,1075,142]);
        if (suit) {
          patch(0x8c1b22,[-21,1330,114],[21,1330,114],[11,1301,123],[-11,1301,123]);
          patch(0x83121b,[-11,1301,123],[11,1301,123],[17,1251,136],[-17,1251,136]);
          patch(0x83121b,[-17,1251,136],[17,1251,136],[23,1126,143],[0,1078,145],[-23,1126,143]);
        }
        for (const s of sides) {
          patch(fold,[s*64,1384,67],[s*128,1332,90],[s*93,1305,116],[s*63,1288,124]);
          patch(fold,[s*93,1305,116],[s*135,1282,119],[s*118,1248,131],[s*55,1248,140],[s*63,1288,124]);
          patch(fold,[s*55,1248,140],[s*118,1248,131],[0,1075,147]);
          line(seam, [[s*128,1332,90],[s*93,1305,117],[s*135,1282,121],[s*118,1248,132],[0,1075,148]], 2);
        }
        patch(piping,[76,1220,130],[148,1225,104],[149,1214,105],[76,1209,132]);
      }
      if (collared && !acc.includes('scarf')) for (const s of sides) {
        patch(coat?0xb9ad90:fold, [s*56,1398,49],[0,1364,85],[0,1324,110],[s*68,1360,90]);
        patch(coat?ivory:piping, [s*56,1398,49],[s*(coat?68:92),1358,96],[0,1324,113]);
        patch(coat?ivory:piping, [s*(coat?68:92),1358,96],[s*58,1279,134],[0,1324,113]);
      }
      if (cloth === 'shirt' || cloth === 'uniform') {
        line(fold, [[64,1244,124],[64,1157,128],[107,1147,118],[150,1159,97],[150,1244,94],[64,1244,124]], 2);
        oval(ivory,107,1222,119,5,5,4);
      }
      if (cloth === 'uniform') {
        for (const s of sides) {
          patch(red,[s*92,1367,52],[s*183,1336,58],[s*190,1312,79],[s*91,1343,89]);
          oval(brass,s*115,1345,86,7,7,5);
        }
        box(0x513c24, -103,1226,116,85,41,3);
        box(ivory,-103,1226,119,79,34,4);
        for (let i=0;i<2;i++) box(0x4a3735, -110-i*6,1232-i*12,123,53-i*14,4,2);
      }
      if (dress || wool || rain) {
        rings(wool ? piping : fabric, [[1354,96,86],[1370,84,81],[1412,74,71]],16);
        rings(seam, [[1406,76,74],[1412,75,72]],16);
      }
      if (dress) {
        const f = [[19,1382,83],[40,1340,108],[110,1274,115],[150,1187,103]];
        line(piping,f,2);
        for (const a of f) oval(brass,...a,5,6,4);
        for (let i=0;i<5;i++) {
          const a=i*PI*.4;
          oval(piping,-108+sin(a)*16,1270+cos(a)*16,116,8,8,4);
        }
        oval(brass,-108,1270,117,6,6,5);
      } else if (cloth === 'hoodie' || rain) {
        line(fold, [[-95,1370,-41],[-112,1368,48],[-63,1337,92],[0,1314,126],[63,1337,92],[112,1368,48],[95,1370,-41]], [63,42,38,30,38,42,63]);
        for (const s of sides) {
          line(piping, [[s*37,1331,145],[s*46,1269,151],[s*49,1186+s*22,143]], 4);
          oval(brass,s*49,1186+s*22,143,5,11,5);
        }
      } else {
        line(seam, coat ? [[0,798,139],[0,1074,132]] : [[0,798,139],[0,1120,132],[0,1250,128],[0,1321,111]], wool ? 9 : 3);
        for (let i=0;i<(coat?3:7);i++) oval(coat ? brass : piping,5,869+i*69,i<2?139:i<6?134:121,7,7,5);
        if (wool) for (let x=-140;x<=140;x+=28) {
          if (!x) continue;
          const z = 131 - .00125*x*x;
          line(fold, [[x,848,z-7],[x*.91,1034,z-5],[x,1196,z],[x,1271,z-3],[x*.79,1340,z-26]], 2.5,4);
          line(fold, [[x,829,-z-4],[x*.91,1034,9-z],[x,1196,16-z],[x,1271,19-z],[x*.79,1340,43-z]], 2.5,4);
        }
        if (wool) {
          rings(fold,[[796,199,139],[812,200,139],[826,198,138]],16,.8);
          line(piping,[[-168,1322,-45],[-84,1330,-82],[0,1313,-108],[84,1330,-82],[168,1322,-45]],4);
        }
      }
      if (acc.includes('scarf')) {
        rings(red,[[1296,108,103,26],[1349,131,125,13],[1399,98,99],[1412,79,84]],14);
        line(0xd34b37,[[91,1334,82],[112,1242,123],[137,1087,132]], [38,33,37]);
      }
      if (acc.includes('flower')) {
        around(11,a=>oval(0xfffaed,-103+cos(a)*21,1281+sin(a)*21,146,9,9,5));
        oval(0xd5aa38,-103,1281,146,15,15,9);
      }
      if (acc.includes('tag9')) {
        line(brass,[[-51,1377,73],[-36,1292,132],[0,1242,142],[36,1292,132],[51,1377,73]], 3);
        box(ivory,0,1214,147,95,75,7);
        line(red,[[12,1214,153],[0,1210,153],[-13,1216,153],[-11,1232,153],[0,1238,153],[13,1231,153],[11,1202,153],[1,1192,153],[-11,1195,153]],5);
      }
    });

    for (const s of sides) {
      const hip = joint(rig,s*85*build,843,0), knee = joint(hip,0,-402,0);
      hip.scale.x = build*.959;
      legs.push({s,hip,knee});
      part(hip,({rings})=>rings(0x272936,[[-425,70,77],[-383,80,86],[-107,88,113],[0,89,114]],10));
      part(knee,({rings,oval})=>{
        rings(0x242632,[[-387,69,64],[-353,76,78],[-141,72,78],[-35,77,85],[15,73,75]],10);
        oval(0x231c1a,0,-397,53,72,45,128,12);
        rings(0x10151a,[[-441,73,129,53],[-424,74,129,53]],12,.72);
      });
      const shoulder = joint(upper, s*186*build,1307,0), elbow = joint(shoulder,0,-250,0), hand = joint(elbow,0,-266,0);
      const holding = p.prop === 'lunch' && s < 0;
      const arm = {s,shoulder,elbow,hand,holding,facing:new T.Quaternion()};
      arms.push(arm);
      arm.sleeve = part(shoulder, ({rings})=>{
        rings(fabric,[[-289,35,35],[-249,58,58],[-224,67,67],[-211,60,59,0,0,fold],[-111,71,76],[-27,76,86],[15,62,71],[37,38,42],[43,10,13,0,-s*22]],10);
      });
      const cuff = wrist => ({rings})=>{
        rings(fabric,[[-241,42,41],[-194,52,54],[-182,47,50,0,0,fold],[-133,59,60],[-61,61,66],[-19,65,59],[22,53,53]],10);
        rings(fold,[[-251,46,45],[-243,48,47,0,0,piping],[-206,50,51]],10);
        rings(wrist,[[-276,30,20],[-241,38,33]],10);
      };
      arm.cuff = part(elbow, cuff(shadow), paint, [cuff(mix(dead,bruise,.35))]);
      const n = s < 0 && p.fingers > 5 ? 5 : 4;
      // claw: ngón dài lòi khớp, móng nhọn; grip: khum quanh món đồ; point: chỉ ngón trỏ
      const paw = mode => ({rings,line,oval})=>{
        const claw = mode === 'claw', grip = mode === 'grip', aim = mode === 'point', tone = claw ? dead : skin, tipc = [mix(dead,bruise,.12),mix(dead,bruise,.12),mix(dead,bruise,.3),mix(dead,bruise,.5),mix(dead,bruise,.72),mix(dead,0x120c10,.85)], dim = claw ? bruise : shadow;
        const w = (n === 5 ? 57 : 47) - (claw ? 6 : 0);
        rings(tone,[[-6,claw?23:29,claw?15:19],[10,claw?28:36,claw?19:23],[47,w,claw?20:25],[79,w,claw?17:20],[91,w-6,15]],10,.8);
        oval(tone,-s*22,35,claw?12:16,20,33,11);
        line(dim,[[s*w*.76,70,claw?17:19],[s*7,62,claw?21:25],[-s*27,64,claw?20:24]],[.6,1.5,.5]);
        line(dim,[[s*w*.76,43,claw?17:21],[s*19,47,claw?21:25],[-s*7,53,claw?22:26]],[.4,1.25,.6]);
        // gân nổi trên mu và lòng bàn tay, lúc thường chìm bên trong
        for (let i=0;i<3;i++) for (const f of [-1,1]) { const x = (i-1)*w*.55; line(claw?0x2c1a30:skin,[[x*.4,2,claw?f*15:0],[x*.75+3,38,claw?f*21.5:0],[x*1.05,82,claw?f*17.5:0]],[1.2,2,.8],4); }
        if (holding) line(tone,[[w-19,30,5],[w+6,48,24],[w-4,69,45],[w-11,81,52]],[19,16,13,9]);
        else line(tone,claw ? [[-s*(w-15),28,2],[-s*(w+20),58,4],[-s*(w+46),92,16],[-s*(w+58),126,36],[-s*(w+56),150,58]]
          : grip || aim ? [[-s*(w-19),30,5],[-s*(w+4),48,18],[-s*(w+6),70,36],[-s*(w-6),88,48],[-s*(w-10),93,51]]
          : [[-s*(w-19),30,5],[-s*(w+8),53,9],[-s*(w+27),78,15],[-s*(w+35),96,21],[-s*(w+34),103,23]],claw?[17,11,11,6,.5]:[20,16,13,11,6],8);
        for (let i=0;i<n;i++) {
          const f=i/(n-1), x=s*(2*f-1);
          const len=(f===1?70:87+10*sin(f*PI)) * (claw ? 1.75 + .12*rnd(i+s) : 1);
          const ox=x*(w-10), spread=x*(claw ? 46 : grip ? 8 : aim ? 2 : relaxed ? 6 : 28+4*(n-4));
          if (holding) {
            line(tone, [[ox,75,0],[ox,106,6],[ox,111,38],[ox,85,48],[ox,77,46]],[13,12.5,11,9,7]);
            continue;
          }
          const bend = grip ? 1.15 : aim && i ? 3 : 0;
          const pt = (t,z) => {
            if (bend) { const a = bend*max(0,t); return [ox+spread*t, 83+len*(t<0?t:sin(a)/bend)-abs(x)*3-z*sin(a), len*(1-cos(a))/bend+z*cos(a)]; }
            const hook = claw ? -20*sin(PI*min(1,max(0,t)/.7)) + 62*pow(max(0,t-.42)/.58,1.5) : relaxed && !aim ? t*t*36 : 0;
            return [ox+spread*t+(claw?rnd(i*3+s)*13*sin(PI*clamp(t)):0), 83+len*t-abs(x)*3-(claw?26*pow(max(0,t-.5)/.5,2):0), z + hook];
          };
          line(claw?tipc:tone,[pt(-.1,0),pt(.12,2),pt(.5,4),pt(.74,8),pt(.95,claw?9:13),pt(1,claw?9:13)],claw?[11,7.4,9.6,5.8,6.6,3]:[12,10,9.8,9,8,5],8);
          line(claw?0x17100f:tone,[pt(.8,8),pt(claw?1:.9,8),pt(claw?1.13:.92,claw?8:9),pt(claw?1.24:.94,claw?8:9)],claw?[4.4,5,3.2,.25]:[2,2,2,.3],6);
          for (const [t,z] of [[.48,13.5],[.73,16.8]]) {
            const [x,y,h]=pt(t,claw?z-3:z);
            line(dim,[[x-6,y,h-1],[x,y,h],[x+6,y,h-1]],.8,4);
          }
          oval(claw?0x17100f:mix(skin,ivory,.29),...pt(.88,claw?6:3),claw?4:6,8,2);
        }
      };
      arm.palm = part(hand, paw(''), paint, ['claw','grip','point'].map(m => Object.assign(paw(m), { soft: m === 'claw' })));
      // Lồng cơm men ngà của mẹ.
      if (holding) part(hand, ({line,rings,box,oval})=>{
        const metal = 0x758482;
        line(metal, [[-95,185,22],[-95,111,22],[-77,86,22],[77,86,22],[95,111,22],[95,185,22]],7);
        line(0x502b1c,[[-58,86,22],[58,86,22]],11);
        rings(metal, [[136,53,53,22],[148,91,91,22],[159,95,95,22],[373,88,88,22]],16);
        for (let i=0;i<3;i++) {
          const h=163+68*i;
          rings(i===0?0x8cc6b4:ivory, [[h,94,94,22],[h+56,92,92,22],[h+61,85,85,22]],16);
          rings(i===0?0x326558:red,[[h+1,95,95,22],[h+6,95,95,22]],16);
        }
        for (const a of sides) {
          box(metal,a*95,258,22,8,208,16);
          box(ivory,a*100,179,22,3,21,28);
          oval(brass,a*104,178,22,5,7,7);
          around(5,t=>oval(red,13*cos(t),258+13*sin(t),22+a*92,8,8,3));
          oval(brass,0,258,22+a*93,6,6,3);
        }
      });
    }
    const tray = joint(upper), cradle = new T.Group(); let load = null, girth = 110;
    const kin = 1 / rig.scale.x; // một mét tính bằng đơn vị của khung xương
    // gắn món đồ vào tay; gốc của món là đáy, mặt trước quay về phía người đối diện
    function hold(o, scale = 1) {
      if (load && load.parent === cradle) cradle.remove(load);
      load = o || null; if (!load) return;
      limber(); load.removeFromParent();
      const b = new T.Box3().setFromObject(load); girth = max(60, min(230, (b.max.x - b.min.x) * scale * kin)) || 110;
      cradle.scale.setScalar(scale * kin); cradle.add(load);
    }
    const inks = () => [paint, supple, bright, flesh, throat, gloss].filter(Boolean);
    // tan dần thành hạt, không lộ phần bên trong như làm mờ thường
    function fade(k) {
      solid = clamp(k); const dust = solid < .995;
      for (const m of inks()) { if (m.alphaHash !== dust) { m.alphaHash = dust; m.needsUpdate = true; } m.opacity = solid; }
      group.visible = solid > .01; if (load) load.visible = solid > .5;
      group.traverse(m => { if (m.isMesh) { m.userData.cast ??= m.castShadow; m.castShadow = m.userData.cast && solid > .6; } });
    }

    const baseColor = new T.Color(0xffffff), sick = new T.Color(0x98a49c), tint2 = new T.Color();
    const q = new T.Quaternion(), unlean = new T.Quaternion(), xAxis = new V(1,0,0);
    const v = new V(), va = new V(), vb = new V(), vc = new V(), ma = new T.Matrix4(), mb = new T.Matrix4();
    const pose = sin(phase*5), posture = .85 + .15*sin(phase*3), fiend = FIENDS[p.face];
    let gazeX = 0, gazeY = 0, span = 1;

    // đưa cổ tay tới một điểm (hệ thân trên): khuỷu ngả về phía ex,ey,ez; ngón hướng f, lòng bàn tay hướng n
    function aim(arm, w, x, y, z, ex, ey, ez, fx, fy, fz, nx, ny, nz, planted) {
      if (w <= .001) return;
      v.set(x, y, z); if (planted) v.sub(upper.position).applyQuaternion(unlean);
      const { shoulder, facing } = arm, L1 = 250*span, L2 = 266*span;
      v.sub(shoulder.position); const d = max(abs(L1-L2) + 5, min(L1 + L2 - 2, v.length())), fold = PI - Math.acos(max(-1, min(1, (L1*L1 + L2*L2 - d*d) / (2*L1*L2))));
      v.normalize(); va.set(ex, ey, ez); va.addScaledVector(v, -va.dot(v)).normalize(); vb.crossVectors(v, va); ma.makeBasis(v, va, vb);
      va.set(0, -L1 - L2*cos(fold), L2*sin(fold)).normalize(); vb.set(0, -1, 0); vb.addScaledVector(va, -vb.dot(va)).normalize(); if (fold < .01) vb.set(0, 0, -1);
      vc.crossVectors(va, vb); mb.makeBasis(va, vb, vc).transpose();
      q.setFromRotationMatrix(ma.multiply(mb)); shoulder.quaternion.slerp(q, w); arm.bend = mixn(arm.bend, -fold, w);
      va.set(fx, fy, fz).normalize(); vb.set(nx, ny, nz); vb.addScaledVector(va, -vb.dot(va)).normalize(); vc.crossVectors(va, vb); ma.makeBasis(vc, va, vb);
      q.setFromRotationMatrix(ma); if (planted) q.premultiply(unlean); facing.slerp(q, w);
    }
    // cong cổ từ cổ áo lên gáy
    let necked = -1;
    function crane(k, gape) {
      const { neck, R, S, table } = ghoul, P = neck.geometry.attributes.position, N = neck.geometry.attributes.normal, C = neck.geometry.attributes.color;
      va.set(0, 1330, -10); vb.set(0, -72 + 8*k, -30 - 14*k - 32*gape).multiply(head.scale).applyQuaternion(head.quaternion).add(head.position); vc.set(0, 1, -.25*k).applyQuaternion(head.quaternion);
      const L = va.distanceTo(vb), y1 = va.y + L*.42, z1 = va.z - 24*k, x2 = vb.x - vc.x*L*.42, y2 = vb.y - vc.y*L*.42, z2 = vb.z - vc.z*L*.42, a = table[0], b = table[1];
      for (let j = 0, i = 0; j < R; j++) {
        const u = j/(R-1), m = 1-u, c0 = m*m*m, c1 = 3*m*m*u, c2 = 3*m*u*u, c3 = u*u*u;
        const x = c1*va.x + c0*va.x + c2*x2 + c3*vb.x, y = c0*va.y + c1*y1 + c2*y2 + c3*vb.y, z = c0*va.z + c1*z1 + c2*z2 + c3*vb.z;
        const dx = 3*m*m*(0) + 6*m*u*(x2-va.x) + 3*u*u*(vb.x-x2), dy = 3*m*m*(y1-va.y) + 6*m*u*(y2-y1) + 3*u*u*(vb.y-y2), dz = 3*m*m*(z1-va.z) + 6*m*u*(z2-z1) + 3*u*u*(vb.z-z2);
        v.set(dx, dy, dz).normalize(); const sx = v.y, sy = -v.x, sl = Math.hypot(sx, sy) || 1, X = sx/sl, Y = sy/sl; // trục ngang; trục trước = ngang × tiếp tuyến
        const fx = Y*v.z, fy = -X*v.z, fz = X*v.y - Y*v.x;
        for (let s = 0; s < S; s++, i++) {
          const g = (s/S*2 - 1)*PI, r = mixn(a[i], b[i], k)*(1 - .32*gape*u*u), n0 = j*S + (s+S-1)%S, n1 = j*S + (s+1)%S, slope = (mixn(a[n1], b[n1], k) - mixn(a[n0], b[n0], k)) / (4*PI/S) / r, sn = sin(g), cs = cos(g);
          P.setXYZ(i, x + r*(X*sn + fx*cs), y + r*(Y*sn + fy*cs), z + r*fz*cs);
          const na = sn - slope*cs, nb = cs + slope*sn, nl = Math.hypot(na, nb); N.setXYZ(i, (X*na + fx*nb)/nl, (Y*na + fy*nb)/nl, fz*nb/nl);
          if (necked !== k) { const dent = .4 + .6*clamp((r - 24)/19); tint2.set(shadow).lerp(baseColor.set(skin), .25 + .4*u).lerp(dead, rot.value).multiplyScalar(mixn(1, dent, rot.value)); C.setXYZ(i, tint2.r, tint2.g, tint2.b); }
        }
      }
      P.needsUpdate = N.needsUpdate = true; if (necked !== k) { C.needsUpdate = true; necked = k; } baseColor.set(0xffffff);
    }

    function update(time, dt, state = {}) {
      const t = time + phase, walk = clamp(state.walk || 0), healed = !!state.healed, still = state.calm ? .15 : 1;
      const haunted = !healed && !!fiend, demon = clamp(state.demon || 0);
      const rip = max(smooth(demon*2), haunted ? fiend[0] : 0), gape = max(smooth(demon*2 - 1), haunted ? fiend[1] : 0), wail = max(gape > .9 ? .1 : 0, haunted ? fiend[2] : 0), reared = max(smooth(demon*1.5 - .5), haunted ? fiend[3] : 0);
      const wrong = rip > .004, stride = sin(t*9) * walk, breathing = sin(t*2.2), talk = state.talking ? .5+.5*sin(t*25) : 0;
      if (wrong) rouse(); else if (!supple && (state.gesture || state.carry || state.reach > 0)) limber();
      const response = 1-Math.exp(-max(0,dt)*6);
      gazeX += (max(-.63,min(.63,state.lookX||0)) - gazeX) * response;
      gazeY += (max(-.32,min(.29,state.lookY||0)) - gazeY) * response;
      const blink = max(.035,clamp((1-cos(t*1.72))*99));

      // cử chỉ tự về chỗ cũ, riêng co rúm thì giữ
      const act = state.gesture, g = state.gestureT ?? .6, hump = d => smooth(g/.28) * smooth((d - g)/.36);
      const nod = act === 'nod' ? hump(1.3) * sin(g*9.5) : 0, shake = act === 'shake' ? hump(1.5) * sin(g*11) : 0;
      const wave = act === 'wave' ? hump(1.8) : 0, point = act === 'point' ? hump(1.8) : 0, cower = act === 'cower' ? smooth(g/.4) : 0;
      const reach = max(clamp(state.reach || 0), act === 'reach' ? hump(1.8) : 0), carry = state.carry ? 1 : 0;

      // co giật: từng khớp đứng yên rồi bật sang tư thế khác, thỉnh thoảng run bần bật
      const fit = still * smooth(sin(t*1.9) + sin(t*3.1)*.6 - .55) * gape, shiver = fit * sin(t*67);
      const snap = (seed, rate) => still * jerk(t, seed, rate);
      const lean = .16*reach*(1-.4*gape) + .12*demon*(1-walk) + .24*cower, crouch = 150*cower;
      upper.rotation.set(lean, stride*.077 + .034*pose + .1*gape*snap(3,.9), .007*sin(t*1.68) + stride*.026 + .014*pose + .06*gape*snap(4,1.1) + .012*shiver);
      upper.position.set(0, breathing*3 + abs(stride)*11 - crouch + 850*(1-cos(lean)), -850*sin(lean));
      unlean.copy(upper.quaternion).invert();
      head.position.set(reared*still*14*jerk(t,1,1.7), 1540 + reared*(148 + 14*snap(2,1.3)) - 40*cower, 12 + 6*breathing + reared*70 + 40*cower);
      head.rotation.set((kid ? -.11 : .02) + .024*breathing + .034*talk - gazeY + reared*(.09 - lean*.8) + .1*gape*snap(5,1.6) + .17*nod + .5*cower,
        .061*sin(.86*t) + .019*sin(2.6*t) + gazeX*.78 + .32*shake + .14*gape*snap(6,1.2) + .03*shiver,
        .026*sin(t*1.12) + .039*pose - .1*rip - reared*(.2 + .24*snap(1,1.45)) + .035*shiver);
      if (cower) head.rotation.z += .02*cower*sin(t*41);

      // mặt
      const glare = !!p.glow && !!state.lit;
      face.visible = plain.visible = !wrong; human.visible = p.face !== 'blank' || healed || rip > .5;
      rot.value = max(rip*.4, gape);
      if (supple) { brows.morphTargetInfluences[0] = rip*(1-gape); brows.morphTargetInfluences[1] = gape; ears.morphTargetInfluences[0] = rot.value; }
      if (ghoul) {
        ghoul.mask.visible = ghoul.neck.visible = wrong; for (const x of ghoul.pits) x.visible = wrong && gape > .02 && !glare;
        if (ghoul.locks) ghoul.locks.visible = gape > .06;
        flesh.bumpScale = throat.bumpScale = 1.1*rot.value;
      }
      nape.visible = !wrong;
      if (wrong) {
        const m = ghoul.mask.morphTargetInfluences; m[0] = rip; m[1] = clamp(gape + (haunted && demon < .5 ? .1*talk + .05*snap(7,2.1)*gape : 0)); m[2] = clamp(wail + gape*(.45*max(0, snap(8,1.15)) + .3*talk + .5*reach*demon + .05*abs(shiver)));
        for (const x of ghoul.pits) x.rotation.set(-gazeY - head.rotation.x*.5, gazeX*.25 + .1*snap(9,2.3), 0);
      }
      for (const eye of eyes) {
        eye.root.scale.y = glare ? 1 : mixn(blink*(kid ? 1.21 : posture), 1, rip);
        eye.root.position.z = 94 - 13*rip - 30*gape;
        eye.iris.position.x = clamp(4*sin(t*1.93))*1.7-1 + 5*gazeX; eye.iris.position.y = 3*gazeY;
        eye.iris.scale.set(1 - .62*rip, 1 - .62*rip, 1); eye.iris.visible = gape < .5;
        if (supple) { eye.ball.morphTargetInfluences[0] = rip*(1-gape); eye.ball.morphTargetInfluences[1] = gape; }
        eye.shine.visible = glare; eye.normal.visible = !glare && gape < .75;
      }
      stitched.visible = p.face === 'husk' && !healed;
      mouth.visible = !stitched.visible;
      mouth.scale.y = 1 + talk*(open||wide ? .6 : 1.34);
      paint.color.copy(baseColor).lerp(sick, max(demon, haunted ? .25 : 0)); supple?.color.copy(paint.color);

      // chân
      for (const {s,hip,knee} of legs) {
        hip.position.y = 843 - crouch;
        hip.rotation.x = -.04 + s * stride * .44 - .8*cower;
        knee.rotation.x = .07 + max(0,cos(t*9)*s)*walk*.61 + 1.3*cower;
      }

      // tay
      span = 1 + .3*smooth(demon*2 - 1); const top = .961*kin, wild = smooth(demon*2 - 1), rest = 1 - walk;
      const single = load && !carry ? 1 : 0, half = girth/2;
      for (const arm of arms) {
        const {s,shoulder,elbow,hand,holding,facing,palm} = arm, free = holding ? 0 : 1;
        const show = relaxed ? 0 : rest;
        const raised = s<0;
        shoulder.position.y = 1307 + 26*wild + 34*cower;
        arm.sleeve.scale.y = arm.cuff.scale.y = span; elbow.position.y = -250*span; hand.position.y = -266*span;
        shoulder.rotation.set(-.09 - show*(.43 + .027*pose) - s*stride*.45, 0, s * (holding ? .237 : .119 + show*(.085 + .067*pose)));
        arm.bend = -.09 - show*(raised?1.72 + .13*pose + .041*breathing + talk*.032 : .6 - pose*.049);
        const angle = PI + show*(raised ? -PI-.14 : -1.58);
        // hướng tuyệt đối của bàn tay trong thân trên
        facing.setFromAxisAngle(xAxis,angle); ma.makeRotationY((1-show)*-s*1.44 + show*pose*.15); facing.multiply(q.setFromRotationMatrix(ma));
        ma.makeRotationZ(s*(.065 + .026*breathing + talk*.021 + show*.09*pose)); facing.multiply(q.setFromRotationMatrix(ma));

        let claw = haunted ? max(.22, wild) : wild, grip = 0, aimed = 0;
        if (wild) { // chống hai tay lên quầy như nhện, các đầu móng bấu xuống mặt gỗ; đang đi thì tay lòng thòng
          const w = relaxed ? 0 : wild*rest, j = snap(10+s, 1.35), h = snap(20+s, 2.2);
          aim(arm, w, s*(255 + 24*j), top + 118 + 16*max(0,h), 410 + 26*h + 300*reach, s*1, .45 + .3*j, -.35, s*(.22 + .2*j), -.42, 1, -s*.12, -1, -.42, 1);
        }
        if (carry && free) { grip = 1; aim(arm, 1, s*(half + 24), 1092 + breathing*2, 226 + 190*reach, s*.8, -.8, -.4, -s*.22, .08, 1, -s, .34, 0); }
        if (single && s > 0) { grip = .22; aim(arm, 1, 150, 1085 + 40*reach, 250 + 170*reach, .5, -.8, -.5, -.18, .04, 1, 0, 1, 0); }
        else if (reach && !carry && free) {
          // người chìa tay phải; quỷ quờ tay kia về phía mặt người trực, tay phải bò tới trên quầy
          const w = smooth(reach*1.6);
          if (s > 0) { aim(arm, w*(1-wild), 96, 1155, 270 + 180*reach, .35, -1, -.3, -.05, .02, 1, -.15, 1, 0); grip = max(grip, .12*w*(1-wild)); }
          else aim(arm, w*wild, -185 + 34*snap(12,1.8), 1535 + 45*snap(14,1.5), 600, -1, -.2, -.3, .1, .3 + .2*snap(16,1.7), 1, .1, -.8, .75);
        }
        if (wave && raised && free) aim(arm, wave, -285 + 40*sin(g*11), 1420, 190, -1, -.6, 0, .32*sin(g*11), 1, .04, 0, 0, 1);
        if (point && s > 0) { aimed = point; aim(arm, point, 118, 1262, 455, .7, -.6, -.2, -.06, .02, 1, -.35, -1, 0); }
        if (cower && free) { grip = max(grip, .3*cower); aim(arm, cower, s*(112 + 3*sin(t*37)), 1604 + 4*sin(t*43+s), 150, s*1, -.1, .5, -s*.42, .75, -.5, -s*.3, -.5, -.8); }

        elbow.rotation.x = arm.bend;
        if (supple) {
          palm.material = claw ? flesh : supple; arm.cuff.morphTargetInfluences[0] = claw;
          const m = palm.morphTargetInfluences; m[0] = claw; m[1] = grip*(1-claw); m[2] = aimed*(1-claw);
        }
        hand.quaternion.copy(shoulder.quaternion).multiply(elbow.quaternion).invert().multiply(facing);
        if (claw > .5) hand.rotateZ(s*.12*snap(30+s, 2.6)*claw);
      }
      if (load) {
        const home = carry ? tray : arms[1].hand; if (cradle.parent !== home) home.add(cradle);
        if (carry) { cradle.position.set(0, 1068 + breathing*2, 314 + 190*reach); cradle.quaternion.identity(); }
        else { cradle.position.set(0, 72, 27); ma.makeBasis(va.set(-1,0,0), vb.set(0,0,1), vc.set(0,1,0)); cradle.quaternion.setFromRotationMatrix(ma); }
      } else if (cradle.parent) cradle.removeFromParent();
      if (wrong) crane(reared, gape);
    }
    function dispose() {
      group.removeFromParent();
      group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      for (const m of inks()) m.dispose();
    }
    if (fiend || p.fingers > 5 || p.glow || p.noShadow) rouse(); // dựng sẵn cho kẻ sắp hoá quỷ, khỏi khựng hình
    update(0,0);
    return {group, head, update, dispose, hold, fade};
  }
  return { create };
})();
