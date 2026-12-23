/* Khách qua quầy. +Z hướng về người trực, hình khối dựng theo mm.
   Mỗi khớp dùng chung một lưới cho cả da, vải, nếp gấp và phụ kiện cố định. */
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
    const colorCache = new Map();
    function joint(parent, x = 0, y = 0, z = 0) {
      const g = new T.Group();
      parent.add(g); g.position.set(x, y, z);
      return g;
    }
    function part(parent, draw, material = paint) {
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
          if (last) connect(c, last, row);
          else patch(c, ...row.slice().reverse());
          last = row;
        }
        patch(c, ...last);
      }
      draw({ tri, patch, connect, rings, oval, line, box });
      if (!positions.length) return;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, material);
      mesh.castShadow = !p.noShadow && material === paint;
      parent.add(mesh);
      return mesh;
    }

    const rig = joint(group);
    rig.scale.setScalar(kid ? .000823 : .001);
    const upper = joint(rig), body = joint(upper), head = joint(upper, 0, 1540, 12);
    body.scale.x = build;
    head.scale.set(kid ? 1.1 : 1 + (p.jaw || 0) * .009, kid ? 1.015 : 1 + .038*cos(phase), 1);
    const human = joint(head), mouth = joint(human, 0, -79, 0), jaws = joint(head, 0, -75, 0);
    const veins = joint(head);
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
    part(head, ({ patch, connect, oval }) => {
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
      for (const s of sides) {
        oval(skin, s * 96, -17, -3, 14, 29, 18);
        oval(shadow, s * 100, -17, 11, 6, 16, 5);
      }
    });

    part(human, ({ rings, oval, line, patch }) => {
      rings(skin, [[-56,6,3,108],[-50,17,13,112,0,shadow],[-42,15,17,116],[-29,12,18,107],[-6,10,16,100],[18,12,10,95]], 8);
      for (const s of sides) {
        oval(skin, s * 14, -46, 109, 10, 8, 12);
        oval(crease, s * 13, -51, 118, 5, 2.4, 3);
        const from = p.brow === 'sad' ? 31 : p.brow === 'mad' ? 14 : p.brow === 'up' ? 30 : 22;
        const to = p.brow === 'sad' ? 22 : p.brow === 'mad' ? 37 : p.brow === 'up' ? 39 : 29;
        line(age > 60 ? 0x79655a : hairBase, [at(s*14,from),at(s*27,from+1),at(s*52,to),at(s*65,to-3),at(s*76,to-12)], slim ? [2,3.2,2.8,1.8,.2] : [3,5,4,3,.5]);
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
      const normal = joint(root), iris = joint(normal), hollow = joint(root), shine = joint(root);
      eyes.push({ root, normal, iris, hollow, shine });
      const droop = age > 58 ? 2.5 : 0;
      part(normal, ({ patch, line, oval }) => {
        oval(crease, 0, 3, -3, 28, 15, 5);
        const edge = [[-22*s,-2,4],[-12*s,6,9],[2*s,9-droop,10],[14*s,8-droop,8],[23*s,2,2],[12*s,-5,7],[-5*s,-7,8]];
        for (let i = 0; i < edge.length; i++) patch(0xe8d9be, [0,0,11], edge[i], edge[(i+1)%edge.length]);
        line(dark, edge.slice(0,5), [1,2,2.2,2,1.1]);
        line(crease,[edge[4],edge[5],edge[6],edge[0]],[1,1,.6,.3]);
      });
      part(iris, ({ oval }) => {
        oval(p.iris || 0x493127, -s * 2, 1, 10, 8, 8, 3, 12);
        oval(0x08090b, -s * 2, 1, 12, 5.6, 6, 2, 10);
      });
      part(iris, ({ oval }) => oval(0xffedd1, -s*2-2.8, 4, 14, 1.7, 1.8, 1), bright);
      part(hollow, ({ oval }) => {
        oval(0x45151b, 0, 1, -2, 32, 24, 10, 12);
        oval(0x080309, 0, 1, 3, 27, 21, 10, 12);
      });
      part(hollow, ({ oval }) => oval(0xfbf6dd, -s * 3, 0, 15, 2.8, 3, 1), bright);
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
    const stitched = joint(human);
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
    part(jaws, ({ connect, line, patch }) => {
      const row = (h, d) => Array.from({length: 19}, (_, i) => {
        const x = (i-9)/9;
        return [x*68, 32*x*x-7+h*(1-x*x), 117-34*x*x+d];
      });
      const top = row(22,0), bottom = row(-35,0);
      connect(0x14070c, bottom, top, false);
      line(0x671319, top, 3); line(0x5b171a, bottom, 4);
      for (let i=1;i<17;i++) {
        for (const [edge,dir] of [[top,-1],[bottom,1]]) {
          const [x,y,z] = edge[i], len = 9 + (i*7%6) + 6*sin(i*.2);
          patch(i%3 === 0 ? 0xcbbca3 : ivory, [x,y,z+2], [x+6,y+(edge[i+1][1]-y),z+2], [x+2,y+len*dir,z+4]);
        }
      }
    });
    if (p.fingers>5 || p.glow || p.noShadow) part(veins, ({line})=>{
      for (const s of sides) {
        for (let i=0;i<3;i++) {
          const x = 28+15*i;
          line(0x291017, [at(s*x,-10,8),at(s*(x+4),-26,5),at(s*x,-35,4),at(s*(x-6),-54,3),at(s*(x-7),-66,3)],[4,3,2,2,.25]);
          line(0x4c2020, [at(s*x,-35,4),at(s*(x+7),-38,3),at(s*(x+9),-49,2)], [1.9,1,.1]);
        }
      }
    });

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

    const dress = cloth === 'aodai', wool = cloth === 'wool', rain = cloth === 'rain', coat = cloth === 'jacket';
    const collared = ['shirt','uniform','jacket'].includes(cloth);
    part(body, ({ line, patch, rings, oval, box }) => {
      // Thân áo, đường dập vai, bâu và khuy theo từng nghề.
      rings(fabric, [[dress?468:792,dress?225:197,136], [814,196,136],[904,188,134],[1024,164,119,5],
        [1140,182,119,8],[1254,199,117,5],[1317,193,100],[1355,146,79],[1385,72,57]],16,.8);
      rings(shadow, [[1328,65,55],[1400,59,57],[1455,62,58]],12);
      rings(skin, [[1359,58,58],[1391,61,58],[1425,59,52,0,0,shadow]],12);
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
      arms.push({s,shoulder,elbow,hand,holding});
      part(shoulder, ({rings})=>{
        rings(fabric,[[-289,35,35],[-249,58,58],[-224,67,67],[-211,60,59,0,0,fold],[-111,71,76],[-27,76,86],[15,62,71],[37,38,42],[43,10,13,0,-s*22]],10);
      });
      part(elbow, ({rings})=>{
        rings(fabric,[[-241,42,41],[-194,52,54],[-182,47,50,0,0,fold],[-133,59,60],[-61,61,66],[-19,65,59],[22,53,53]],10);
        rings(fold,[[-251,46,45],[-243,48,47,0,0,piping],[-206,50,51]],10);
        rings(shadow,[[-276,30,20],[-241,38,33]],10);
      });
      const n = s < 0 && p.fingers > 5 ? 5 : 4;
      part(hand, ({rings,line,oval})=>{
        const w = n === 5 ? 57 : 47;
        rings(skin,[[-6,29,19],[10,36,23],[47,w,25],[79,w,20],[91,w-6,15]],10,.8);
        oval(skin,-s*22,35,16,20,33,11);
        line(shadow,[[s*w*.76,70,19],[s*7,62,25],[-s*27,64,24]],[.6,1.5,.5]);
        line(shadow,[[s*w*.76,43,21],[s*19,47,25],[-s*7,53,26]],[.4,1.25,.6]);
        if (holding) line(skin,[[w-19,30,5],[w+6,48,24],[w-4,69,45],[w-11,81,52]],[19,16,13,9]);
        else line(skin,[[-s*(w-19),30,5],[-s*(w+8),53,9],[-s*(w+27),78,15],[-s*(w+35),96,21],[-s*(w+34),103,23]],[20,16,13,11,6],8);
        for (let i=0;i<n;i++) {
          const f=i/(n-1), x=s*(2*f-1);
          const len=(f===1?70:87+10*sin(f*PI));
          const ox=x*(w-10), spread=x*(relaxed ? 6 : 28+4*(n-4));
          if (holding) {
            line(skin, [[ox,75,0],[ox,106,6],[ox,111,38],[ox,85,48],[ox,77,46]],[13,12.5,11,9,7]);
            continue;
          }
          const pt = (t,z) => [ox+spread*t, 83+len*t-abs(x)*3,z + (relaxed ? t*t*36 : 0)];
          line(skin,[pt(-.1,0),pt(.12,2),pt(.5,4),pt(.74,8),pt(.95,13),pt(1,13)],[12,10,9.8,9,8,5],8);
          for (const [t,z] of [[.48,13.5],[.73,16.8]]) {
            const [x,y,h]=pt(t,z);
            line(shadow,[[x-6,y,h-1],[x,y,h],[x+6,y,h-1]],.8,4);
          }
          oval(mix(skin,ivory,.29),...pt(.88,3),6,8,2);
        }
      });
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
    const baseColor = new T.Color(0xffffff), sick = new T.Color(0x768675);
    const q = new T.Quaternion(), xAxis = new V(1,0,0);
    const pose = sin(phase*5), posture = .85 + .15*sin(phase*3);
    let gazeX = 0, gazeY = 0;
    function update(time, dt, state = {}) {
      const t = time + phase, walk = clamp(state.walk || 0), demon = clamp(state.demon || 0);
      const stride = sin(t*9) * walk, breathing = sin(t*2.2), talk = state.talking ? .5+.5*sin(t*25) : 0;
      const response = 1-Math.exp(-max(0,dt)*6);
      gazeX += (max(-.63,min(.63,state.lookX||0)) - gazeX) * response;
      gazeY += (max(-.32,min(.29,state.lookY||0)) - gazeY) * response;
      const healed = !!state.healed, monster = demon > .42;
      const haunted = !healed && (p.face === 'grin' || p.face === 'drown' || p.face === 'claw');
      const blink = max(.035,clamp((1-cos(t*1.72))*99));
      upper.position.y = breathing*3 + abs(stride)*11;
      upper.rotation.z = .007*sin(t*1.68) + stride*.026 + .014*pose;
      upper.rotation.y = stride*.077 + .034*pose;
      human.visible = p.face !== 'blank' || healed || monster;
      veins.visible = monster;
      head.position.z = 12 + 6*breathing + demon*74;
      head.rotation.set((kid ? -.11 : .02) + .024*breathing + .034*talk - .13*demon - gazeY,
        .061*sin(.86*t) + .019*sin(2.6*t) + .035*demon*sin(47*t) + gazeX*.78,
        .026*sin(t*1.12) - .28*demon + .025*demon*sin(33*t) + .039*pose);
      const glare = !!p.glow && state.lit;
      for (const eye of eyes) {
        eye.root.scale.y = haunted || glare || monster ? 1 : blink*(kid ? 1.21 : posture);
        eye.iris.position.x = clamp(4*sin(t*1.93))*1.7-1 + 5*gazeX;
        eye.iris.position.y = 3*gazeY;
        eye.hollow.visible = (haunted || monster) && !glare;
        eye.shine.visible = !!glare;
        eye.normal.visible = !eye.hollow.visible && !glare;
      }
      stitched.visible = p.face === 'husk' && !healed;
      jaws.visible = monster || haunted;
      jaws.scale.y = (monster ? .69 + .59*demon : .74) + .09*talk;
      mouth.visible = !jaws.visible && !stitched.visible;
      mouth.scale.y = 1 + talk*(open||wide ? .6 : 1.34);
      paint.color.copy(baseColor).lerp(sick,demon);
      for (const {s,hip,knee} of legs) {
        hip.rotation.x = -.04 + s * stride * .44;
        knee.rotation.x = .07 + max(0,cos(t*9)*s)*walk*.61;
      }
      for (const {s,shoulder,elbow,hand,holding} of arms) {
        const show = relaxed ? 0 : 1-walk;
        const raised = s<0;
        shoulder.rotation.z = s * (holding ? .237 : .119 + show*(.085 + .067*pose));
        shoulder.rotation.x = -.09 - show*(.43 + .027*pose) - s*stride*.45;
        elbow.rotation.x = -.09 - show*(raised?1.72 + .13*pose + .041*breathing + talk*.032 : .6 - pose*.049);
        const angle = PI + show*(raised ? -PI-.14 : -1.58);
        hand.quaternion.copy(shoulder.quaternion).multiply(elbow.quaternion).invert().multiply(q.setFromAxisAngle(xAxis,angle));
        hand.rotateY((1-show)*-s*1.44 + show*pose*.15);
        hand.rotateZ(s*(.065 + .026*breathing + talk*.021 + show*.09*pose));
      }
    }
    function dispose() {
      group.removeFromParent();
      group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      paint.dispose(); bright.dispose();
    }
    update(0,0);
    return {group, update, dispose};
  }
  return { create };
})();
