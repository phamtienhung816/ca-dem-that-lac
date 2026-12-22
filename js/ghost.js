/* Nguyên hình của những thứ không phải người.
   Vẽ bằng SVG có bộ lọc nặng (da sần, ánh sáng nổi, méo viền), rồi chụp thành ảnh một lần để chạy mượt.
   drown: chết đuối | claw: nhiều ngón | grin: mắt sáng | lord: quản lý Lộc | hood: áo mưa rỗng
   blank, husk: trông ghê nhưng là người thật */
const Ghost = (() => {
  const W = 800, H = 1000;
  function rng(seed) { let s = seed; return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const f = n => Math.round(n * 10) / 10;

  const filters = seed => `<defs>
    <filter id="skin" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".011 .017" numOctaves="3" seed="${seed}" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".085 .05" numOctaves="3" seed="${seed + 3}" result="n2"/>
      <feDiffuseLighting in="n2" surfaceScale="1.25" diffuseConstant="1.16" lighting-color="#f4f6e6" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
      <feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="da"/><feGaussianBlur in="da" stdDeviation="26" result="g"/>
      <feDiffuseLighting in="g" surfaceScale="46" diffuseConstant="1.3" lighting-color="#fbfff0" result="v"><feDistantLight azimuth="235" elevation="54"/></feDiffuseLighting>
      <feTurbulence type="fractalNoise" baseFrequency=".009 .013" numOctaves="4" seed="${seed + 6}" result="n3"/><feColorMatrix in="n3" type="matrix" values="0 0 0 0 .29  0 0 0 0 .13  0 0 0 0 .22  0 0 4.200 0 -1.9" result="m"/><feComposite in="m" in2="d" operator="in" result="m2"/><feComponentTransfer in="m2" result="m3"><feFuncA type="linear" slope=".5"/></feComponentTransfer>
      <feMerge result="c"><feMergeNode in="d"/><feMergeNode in="m3"/></feMerge>
      <feBlend in="c" in2="l" mode="multiply" result="b"/><feBlend in="b" in2="v" mode="multiply" result="b2"/><feComposite in="b2" in2="d" operator="in"/></filter>
    <filter id="rough" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="4" seed="${seed + 9}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="20" xChannelSelector="R" yChannelSelector="B"/></filter>
    <filter id="bone" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="5" result="a"/><feDiffuseLighting in="a" surfaceScale="9" diffuseConstant="1.15" lighting-color="#fbffee" result="l"><feDistantLight azimuth="235" elevation="50"/></feDiffuseLighting><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7" result="d"/><feBlend in="d" in2="l" mode="multiply" result="b"/><feComposite in="b" in2="d" operator="in"/></filter>
    <filter id="hair" x="-10%" y="-5%" width="120%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".008" numOctaves="2" seed="2" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="B"/></filter>
    <filter id="wet" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="a"/><feSpecularLighting in="a" surfaceScale="6" specularConstant="1.1" specularExponent="26" lighting-color="#dff5ea" result="s"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s2"/></feMerge></filter>
    <filter id="b4"><feGaussianBlur stdDeviation="4"/></filter><filter id="b10" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="11"/></filter><filter id="b24" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="24"/></filter>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#030606" stop-opacity="0"/><stop offset="1" stop-color="#030606" stop-opacity=".92"/></linearGradient><linearGradient id="flesh" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#e3e6d2"/><stop offset=".45" stop-color="#a9b3a0"/><stop offset="1" stop-color="#49564f"/></linearGradient>
    <linearGradient id="tooth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d5232"/><stop offset=".4" stop-color="#cdbd92"/><stop offset="1" stop-color="#efe6c6"/></linearGradient>
    <radialGradient id="pit"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#060304"/><stop offset="1" stop-color="#2a0c0d"/></radialGradient>
    <radialGradient id="ball" cx=".4" cy=".35"><stop offset="0" stop-color="#fbfbea"/><stop offset=".55" stop-color="#c3c2a2"/><stop offset="1" stop-color="#4b2a24"/></radialGradient>
    <radialGradient id="throat"><stop offset="0" stop-color="#000"/><stop offset=".62" stop-color="#0a0203"/><stop offset="1" stop-color="#4d0f10"/></radialGradient></defs>`;

  // hàm răng mọc lởm chởm dọc theo một cung
  function teeth(R, cx, cy, rx, ry, up, n, len, sharp) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, a = Math.PI * (up ? 1.08 + t * .84 : .92 - t * .84), x = cx + Math.cos(a) * rx * .93, y = cy + Math.sin(a) * ry * .93;
      const mid = 1 - Math.abs(t - .5) * 1.1, h = len * mid * (.65 + R() * .8), w = rx * 1.7 / n * (.42 + R() * .22), tilt = (R() - .5) * 26 + (t - .5) * (up ? -34 : 34); if (R() < .09) continue;
      const tip = sharp ? `L${f((R() - .5) * 5)},${f(h)} L${f(w)},0` : `L${f(-w * .72)},${f(h * .85)} Q0,${f(h * 1.12)} ${f(w * .72)},${f(h * .85)} L${f(w)},0`;
      s += `<g transform="translate(${f(x)},${f(y)}) rotate(${f(up ? tilt : 180 + tilt)})"><path d="M${f(-w)},-10 ${sharp ? '' : ''}L${f(-w)},0 ${tip} L${f(w)},-10Z" fill="url(#tooth)" stroke="#2a1710" stroke-width="2.5"/><path d="M${f(-w * .2)},${f(h * .1)} L${f((R() - .5) * 6)},${f(h * .6)}" stroke="#5a4020" stroke-width="1.6" opacity=".7"/></g>`;
    }
    return s;
  }
  function veins(R, x, y, a, len, w, depth) {
    if (depth < 0 || len < 7) return ''; let s = '', px = x, py = y, d = `M${f(x)},${f(y)}`;
    for (let i = 0; i < 5; i++) { a += (R() - .5) * .95; px += Math.cos(a) * len / 5; py += Math.sin(a) * len / 5; d += ` L${f(px)},${f(py)}`; if (R() < .42) s += veins(R, px, py, a + (R() < .5 ? .8 : -.8), len * .55, w * .6, depth - 1); }
    return `<path d="${d}" stroke-width="${f(w)}"/>` + s;
  }
  function strands(R, n, o) { // tóc ướt bết thành từng lọn
    let s = '';
    for (let i = 0; i < n; i++) {
      const t = i / n, x0 = o.x0 + (o.x1 - o.x0) * t + (R() - .5) * 20, side = t < .5 ? -1 : 1, spread = o.spread * (Math.abs(t - .5) * 2), x1 = x0 + side * spread * (.5 + R() * .7) + (R() - .5) * 40, y1 = o.y1 - R() * o.vary, y0 = o.y0 + Math.pow(Math.abs(t - .5) * 2, 2) * 70;
      s += `<path d="M${f(x0)},${f(y0)} C${f(x0 + side * spread * .9)},${f(y0 + 130)} ${f(x1 + (R() - .5) * 90)},${f(y1 - 260)} ${f(x1)},${f(y1)}" stroke="${['#050606', '#0b0f0f', '#141b1a', '#1f2a28'][Math.floor(R() * 4)]}" stroke-width="${f(3 + R() * 11)}" stroke-linecap="round" fill="none" opacity="${f(.82 + R() * .18)}"/>`;
    }
    return s;
  }
  function drips(R, list) { // chất đen chảy
    return list.map(([x, y, len, w]) => { const k = (R() - .5) * 34; return `<path d="M${f(x - w)},${y} C${f(x - w * .5)},${f(y + len * .4)} ${f(x + k - w * .3)},${f(y + len * .7)} ${f(x + k)},${f(y + len)} C${f(x + k + w * .7)},${f(y + len * .7)} ${f(x + w * .5)},${f(y + len * .4)} ${f(x + w)},${y}Z"/><ellipse cx="${f(x + k)}" cy="${f(y + len)}" rx="${f(w * .5)}" ry="${f(w * .9)}"/>`; }).join('');
  }
  function eye(cx, cy, rx, ry, o = {}) {
    const r = o.r || 24;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.5}" ry="${ry * 1.55}" fill="#1a0b0c" opacity=".85" filter="url(#b10)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx * 1.1}" ry="${ry * 1.12}" fill="#4a1213" filter="url(#b4)"/>
      <g filter="url(#rough)"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#pit)"/></g>
      ${o.none ? '' : o.glow ? `<circle cx="${cx + (o.dx || 0)}" cy="${cy + (o.dy || 0)}" r="${r * 2.6}" fill="#f3ffd9" opacity=".34" filter="url(#b10)"/><circle cx="${cx + (o.dx || 0)}" cy="${cy + (o.dy || 0)}" r="${r}" fill="#fbffe9" filter="url(#b4)"/><circle cx="${cx + (o.dx || 0)}" cy="${cy + (o.dy || 0)}" r="${r * .62}" fill="#fff"/><circle cx="${cx + (o.dx || 0)}" cy="${cy + (o.dy || 0)}" r="3.6" fill="#200"/>`
        : `<circle cx="${cx + (o.dx || 0)}" cy="${cy + (o.dy || 0)}" r="${r}" fill="url(#ball)"/><g stroke="#8d1d18" stroke-width="1.5" fill="none" opacity=".8">${[0, 50, 120, 170, 220, 290].map(a => `<path d="M${r - 1},0 q-6,4 -9,-1 t-7,2" transform="translate(${cx + (o.dx || 0)},${cy + (o.dy || 0)}) rotate(${a})"/>`).join('')}</g><circle cx="${cx + (o.dx || 0)}" cy="${cy + (o.dy || 0)}" r="${f(r * .3)}" fill="#050202"/><circle cx="${cx + (o.dx || 0) - r * .35}" cy="${cy + (o.dy || 0) - r * .4}" r="3.6" fill="#fff"/>`}`;
  }
  // một ngón tay xương xẩu: gốc, các đốt, móng đen
  function finger(R, x, y, a, len, w) {
    let d = '', px = x, py = y, s = '', ang = a; const seg = [.36, .34, .3];
    seg.forEach((k, i) => { const nx = px + Math.cos(ang) * len * k, ny = py + Math.sin(ang) * len * k, ww = w * (1 - i * .17); s += `<path d="M${f(px)},${f(py)} L${f(nx)},${f(ny)}" stroke="#87917f" stroke-width="${f(ww)}" stroke-linecap="round"/><path d="M${f(px - ww * .2)},${f(py - ww * .15)} L${f(nx - ww * .2)},${f(ny - ww * .15)}" stroke="#ccd2ba" stroke-width="${f(ww * .3)}" stroke-linecap="round" opacity=".75"/><circle cx="${f(nx)}" cy="${f(ny)}" r="${f(ww * .62)}" fill="#78826f"/>`; px = nx; py = ny; if (i < 2) ang += (R() - .3) * .42 * (Math.cos(a) > 0 ? 1 : -1); });
    const nx = px + Math.cos(ang) * w * 1.7, ny = py + Math.sin(ang) * w * 1.7, qx = Math.cos(ang + 1.57) * w * .36, qy = Math.sin(ang + 1.57) * w * .36;
    return s + `<path d="M${f(px + qx)},${f(py + qy)} L${f(nx)},${f(ny)} L${f(px - qx)},${f(py - qy)}Z" fill="#0c0808" stroke="#2e1a15" stroke-width="2"/>`;
  }
  const neck = `<path d="M318,640 C326,760 280,850 90,930 L60,1010 H740 L712,930 C520,850 474,760 482,640Z" fill="url(#flesh)"/>`;
  const neckShade = `<path d="M300,680 Q400,820 500,680 L520,1010 H280Z" fill="#070b0a" opacity=".72" filter="url(#b24)"/><g stroke="#0c1311" stroke-width="13" opacity=".6" filter="url(#b4)" fill="none"><path d="M352,740 C350,830 380,880 394,940 M448,740 C450,830 420,880 406,940 M330,860 Q230,890 130,950 M470,860 Q570,890 670,950"/></g>`;
  const faceShade = `<g fill="#0b1210" filter="url(#b24)"><path d="M208,380 Q260,560 330,640 L180,660Z M592,380 Q540,560 470,640 L620,660Z" opacity=".85"/><ellipse cx="400" cy="395" rx="180" ry="46" opacity=".55"/><path d="M430,150 C560,190 640,330 600,560 L700,560 L700,120Z" opacity=".6"/></g><g fill="#f4f6e6" filter="url(#b24)" opacity=".5"><ellipse cx="335" cy="240" rx="90" ry="52"/><ellipse cx="272" cy="470" rx="34" ry="24"/></g>`;
  const nose = `<g><path d="M384,430 C372,480 366,506 378,520 Q390,526 396,512 Q404,526 420,520 C434,506 424,470 414,430Z" fill="#141a17" opacity=".55" filter="url(#b4)"/><path d="M378,512 Q385,498 394,514 Z M406,514 Q416,498 424,512Z" fill="#050303"/></g>`;

  const NECK = 'M318,640 C326,760 280,850 90,930 L60,1010 H740 L712,930 C520,850 474,760 482,640Z';
  const HEAD = 'M400,120 C520,116 602,210 598,350 C596,450 560,520 540,620 C526,720 470,800 400,804 C330,800 274,720 260,620 C240,520 204,450 202,350 C198,210 280,116 400,120Z';

  const DRAW = {
    drown(R) {
      return `<g filter="url(#hair)">${strands(R, 150, { x0: 236, x1: 564, y0: 112, y1: 1000, vary: 90, spread: 150 })}</g>
      <g filter="url(#skin)">${neck}<path d="${HEAD}" fill="url(#flesh)"/></g><clipPath id="body"><path d="${NECK}"/><path d="${HEAD}"/></clipPath><g clip-path="url(#body)">${neckShade}${faceShade}<rect width="800" height="1010" fill="url(#fade)"/></g>
      <g stroke="#263f43" fill="none" stroke-linecap="round" opacity=".62">${veins(R, 230, 330, .3, 150, 5, 3)}${veins(R, 570, 350, 2.8, 150, 5, 3)}${veins(R, 380, 150, 1.4, 120, 4, 3)}${veins(R, 350, 900, -1.4, 170, 6, 2)}${veins(R, 470, 900, -1.8, 170, 5, 2)}</g>
      ${eye(306, 372, 58, 66, { r: 21, dx: 6, dy: 9 })}${eye(496, 366, 62, 74, { r: 24, dx: -7, dy: 8 })}${nose}
      <ellipse cx="402" cy="676" rx="112" ry="150" fill="#120506" opacity=".9" filter="url(#b10)"/><g filter="url(#rough)"><ellipse cx="402" cy="676" rx="93" ry="136" fill="url(#throat)"/></g>
      <g filter="url(#wet)">${teeth(R, 402, 676, 90, 132, 1, 13, 46)}${teeth(R, 402, 676, 84, 128, 0, 11, 40)}</g>
      <path d="M342,770 Q402,700 462,770 Q430,800 402,800 Q372,800 342,770Z" fill="#3a1013" filter="url(#wet)"/>
      <g stroke="#97a390" stroke-width="5" opacity=".7" fill="none"><path d="M330,600 Q336,680 326,740 M474,590 Q466,676 480,744"/></g>
      <g fill="#050607" filter="url(#wet)">${drips(R, [[290, 420, 300, 9], [322, 425, 190, 7], [480, 424, 330, 10], [512, 420, 210, 7], [350, 800, 150, 9], [402, 806, 190, 12], [452, 798, 130, 8]])}</g>
      <g filter="url(#hair)">${strands(R, 15, { x0: 330, x1: 520, y0: 116, y1: 940, vary: 420, spread: 150 })}</g>`;
    },
    grin(R, o) {
      let s = '';
      return `<g filter="url(#hair)">${strands(R, 60, { x0: 232, x1: 568, y0: 112, y1: 800, vary: 330, spread: 110 })}</g>
      <g filter="url(#skin)">${neck}<path d="M400,104 C540,100 628,210 616,360 C612,470 572,560 536,668 C508,752 456,792 400,794 C344,792 292,752 264,668 C228,560 188,470 184,360 C172,210 260,100 400,104Z" fill="url(#flesh)"/></g><clipPath id="body"><path d="${NECK}"/><path d="${HEAD}"/></clipPath><g clip-path="url(#body)">${neckShade}${faceShade}<rect width="800" height="1010" fill="url(#fade)"/></g>
      <g stroke="#4a1a1c" fill="none" stroke-linecap="round" opacity=".6">${veins(R, 220, 300, .6, 150, 5, 3)}${veins(R, 590, 300, 2.5, 150, 5, 3)}${veins(R, 400, 130, 1.6, 140, 5, 3)}</g>
      ${eye(300, 356, 66, 58, { glow: 1, r: 15, dx: 4, dy: 2, ...o })}${eye(504, 350, 70, 64, { glow: 1, r: 17, dx: -6, dy: 4 })}${nose}
      <path d="M176,500 C250,640 330,694 400,696 C470,694 552,640 626,492 C600,700 500,776 400,778 C300,776 200,700 176,500Z" fill="#1a0506" filter="url(#b10)"/>
      <g filter="url(#rough)"><path d="M184,512 C256,620 330,652 400,654 C470,652 546,620 618,504 C592,690 500,756 400,758 C300,756 210,690 184,512Z" fill="url(#throat)"/></g>
      <g filter="url(#wet)">${Array.from({ length: 27 }, (_, i) => { const t = (i + .5) / 27, x = 200 + t * 402, c = 1 - Math.pow(Math.abs(t - .5) * 2, 2), y = 520 + c * 128, h = 16 + c * 48 * (.7 + R() * .6), w = 8.6; return `<path d="M${f(x - w)},${f(y - 6)} L${f(x + (R() - .5) * 7)},${f(y + h)} L${f(x + w)},${f(y - 6)}Z" fill="url(#tooth)" stroke="#2a1710" stroke-width="2"/>`; }).join('')}
      ${Array.from({ length: 25 }, (_, i) => { const t = (i + .5) / 25, x = 214 + t * 376, c = 1 - Math.pow(Math.abs(t - .5) * 2, 2), y = 546 + c * 208, h = 12 + c * 46 * (.7 + R() * .6), w = 8; return `<path d="M${f(x - w)},${f(y + 5)} L${f(x + (R() - .5) * 7)},${f(y - h)} L${f(x + w)},${f(y + 5)}Z" fill="url(#tooth)" stroke="#2a1710" stroke-width="2"/>`; }).join('')}</g>
      <g stroke="#5e1113" stroke-width="5" fill="none" filter="url(#wet)"><path d="M184,508 Q168,470 176,430 M620,500 Q636,462 626,420 M196,520 Q176,500 160,492 M608,512 Q628,492 646,486"/></g>
      <g fill="#2a0506" filter="url(#wet)">${drips(R, [[330, 752, 130, 7], [402, 758, 200, 10], [470, 750, 110, 7], [300, 404, 160, 6], [506, 400, 190, 7]])}</g>${s}`;
    },
    claw(R) {
      const wrap = (x, y, a, n, dir, len = 265) => Array.from({ length: n }, (_, i) => finger(R, x, y + i * 44, a + (i - n / 2) * .1, len * (.9 + R() * .3), 40 - i * 1.4)).join('');
      return `<g filter="url(#hair)">${strands(R, 80, { x0: 236, x1: 564, y0: 112, y1: 900, vary: 420, spread: 120 })}</g>
      <g filter="url(#skin)">${neck}<path d="${HEAD}" fill="url(#flesh)"/></g><clipPath id="body"><path d="${NECK}"/><path d="${HEAD}"/></clipPath><g clip-path="url(#body)">${neckShade}${faceShade}<rect width="800" height="1010" fill="url(#fade)"/></g>
      <g stroke="#30363a" fill="none" stroke-linecap="round" opacity=".6">${veins(R, 400, 150, 1.5, 180, 5, 3)}${veins(R, 300, 560, -1, 150, 4, 3)}</g>
      ${eye(308, 372, 50, 40, { none: 1 })}${eye(494, 368, 52, 42, { r: 27, dx: 0, dy: 0 })}${nose}
      <ellipse cx="402" cy="680" rx="122" ry="130" fill="#140506" filter="url(#b10)"/><g filter="url(#rough)"><ellipse cx="402" cy="676" rx="104" ry="118" fill="url(#throat)"/></g><g filter="url(#wet)">${teeth(R, 402, 676, 102, 114, 1, 12, 34)}</g>
      <g filter="url(#bone)">${[-78, -48, -16, 16, 46, 76].map((x, i) => finger(R, 402 + x * .5, 690, 1.57 - x * .011 + (i % 2 ? .1 : -.08), 230 + R() * 90, 38)).join('')}</g>
      <g filter="url(#bone)">${finger(R, 300, 384, -2.0, 165, 27)}${finger(R, 318, 384, -1.45, 150, 26)}</g>
      <g filter="url(#bone)">${wrap(96, 210, .12, 6, 1)}${wrap(706, 190, Math.PI - .12, 6, -1)}</g>
      <g fill="#070304" filter="url(#wet)">${drips(R, [[494, 404, 250, 8], [330, 420, 170, 7], [360, 790, 150, 8], [446, 788, 120, 8]])}</g>`;
    },
    lord(R) {
      return `<path d="M60,1010 C70,880 200,850 320,800 L400,960 L480,800 C600,850 730,880 740,1010Z" fill="#07090a"/><path d="M322,800 L400,960 L300,900Z M478,800 L400,960 L500,900Z" fill="#15191a"/><path d="M378,860 L422,860 L436,1010 H364Z" fill="#5c0f10"/>
      <g filter="url(#skin)"><path d="M330,640 L322,830 L400,940 L478,830 L470,640Z" fill="url(#flesh)"/><path d="M400,96 C516,92 590,196 584,340 C580,470 556,560 530,660 C508,752 456,800 400,802 C344,800 292,752 270,660 C244,560 220,470 216,340 C210,196 284,92 400,96Z" fill="url(#flesh)"/></g>
      <path d="M330,730 Q400,860 470,730 L480,900 H320Z" fill="#070b0a" opacity=".8" filter="url(#b24)"/>
      <clipPath id="lh"><path d="M400,96 C516,92 590,196 584,340 C580,470 556,560 530,660 C508,752 456,800 400,802 C344,800 292,752 270,660 C244,560 220,470 216,340 C210,196 284,92 400,96Z"/></clipPath><g clip-path="url(#lh)"><path d="M430,120 C560,180 620,330 580,600 L700,560 L700,120Z" fill="#0b1210" opacity=".7" filter="url(#b24)"/></g><g fill="#0b1210" filter="url(#b10)" opacity=".6"><ellipse cx="300" cy="370" rx="62" ry="38"/><ellipse cx="500" cy="370" rx="62" ry="38"/></g>
      <g stroke="#2a0b0c" stroke-width="4" fill="none" opacity=".8"><path d="M250,372 q50,26 100,0 M450,372 q50,26 100,0"/>${[258, 276, 294, 312, 330].map(x => `<path d="M${x},368 l5,24"/><path d="M${x + 200},368 l5,24"/>`).join('')}</g>
      <path d="M400,150 C470,260 486,520 400,790 C314,520 330,260 400,150Z" fill="#1c0607" filter="url(#b10)"/><g filter="url(#rough)"><path d="M400,164 C454,270 468,520 400,778 C332,520 346,270 400,164Z" fill="url(#throat)"/></g>
      <g filter="url(#wet)">${Array.from({ length: 24 }, (_, i) => { const t = (i + .5) / 24, y = 190 + t * 560, c = Math.sin(t * Math.PI), x = 58 * c, h = 12 + 34 * c * (.7 + R() * .7); return [-1, 1].map(d => `<path d="M${f(400 + d * (x + 5))},${f(y - 11)} L${f(400 + d * (x - h))},${f(y + (R() - .5) * 10)} L${f(400 + d * (x + 5))},${f(y + 11)}Z" fill="url(#tooth)" stroke="#2a1710" stroke-width="2"/>`).join(''); }).join('')}</g>
      ${[270, 420, 580].map((y, i) => `<circle cx="${402 + (i - 1) * 5}" cy="${y}" r="13" fill="url(#ball)"/><circle cx="${402 + (i - 1) * 5}" cy="${y}" r="4.500" fill="#050202"/>`).join('')}
      <path d="M216,300 C196,110 330,60 420,72 C540,80 610,170 584,310 C560,210 500,150 400,150 C300,150 240,210 216,300Z" fill="#070808" filter="url(#wet)"/>
      <g fill="#2a0506" filter="url(#wet)">${drips(R, [[400, 776, 180, 11], [372, 700, 150, 6], [430, 690, 190, 7]])}</g>`;
    },
    blank(R) { // người đã gửi mất khuôn mặt
      return `<g filter="url(#hair)">${strands(R, 90, { x0: 236, x1: 564, y0: 112, y1: 960, vary: 160, spread: 120 })}</g>
      <g filter="url(#skin)">${neck}<path d="${HEAD}" fill="url(#flesh)"/></g><clipPath id="body"><path d="${NECK}"/><path d="${HEAD}"/></clipPath><g clip-path="url(#body)">${neckShade}${faceShade}
      <g fill="#0b1210" filter="url(#b24)"><ellipse cx="310" cy="374" rx="62" ry="44" opacity=".95"/><ellipse cx="492" cy="370" rx="62" ry="44" opacity=".95"/><ellipse cx="402" cy="640" rx="92" ry="58" opacity=".95"/></g>
      <g fill="#f1f4e2" filter="url(#b10)" opacity=".6"><ellipse cx="392" cy="470" rx="17" ry="66"/><ellipse cx="402" cy="586" rx="70" ry="9"/></g>
      <g fill="none" stroke="#39443c" stroke-width="7" opacity=".75" filter="url(#b4)"><path d="M262,372 Q310,398 358,374 M444,372 Q492,396 544,368 M322,640 Q402,664 484,636"/><path d="M330,618 Q400,600 478,616 M340,668 Q402,692 470,664" opacity=".6"/></g><rect width="800" height="1010" fill="url(#fade)"/></g>
      <g stroke="#3d4a55" fill="none" stroke-linecap="round" opacity=".5">${veins(R, 250, 300, .8, 140, 4, 3)}${veins(R, 560, 300, 2.4, 140, 4, 3)}</g>
      <g filter="url(#hair)">${strands(R, 9, { x0: 300, x1: 540, y0: 116, y1: 760, vary: 300, spread: 150 })}</g>`;
    },
    husk(R) { // người khô héo, quấn băng, miệng bị khâu
      const band = (y, k, h) => `<path d="M170,${y} Q400,${y + k} 640,${y - 26} L640,${y - 26 + h} Q400,${y + k + h} 170,${y + h}Z" fill="#b7ab86" stroke="#4e4530" stroke-width="3"/><path d="M190,${y + h * .4} Q400,${y + k + h * .45} 620,${y - 26 + h * .4}" stroke="#7d7253" stroke-width="2.5" fill="none" stroke-dasharray="3 7"/>`;
      return `<g filter="url(#skin)">${neck}<path d="${HEAD}" fill="url(#flesh)"/></g><clipPath id="body"><path d="${NECK}"/><path d="${HEAD}"/></clipPath><g clip-path="url(#body)">${neckShade}${faceShade}<g fill="#0b1210" filter="url(#b24)" opacity=".9"><path d="M228,440 Q300,500 300,640 L220,640Z M580,440 Q510,500 510,640 L590,640Z"/></g><rect width="800" height="1010" fill="url(#fade)"/></g>
      ${eye(490, 392, 47, 40, { r: 27, dx: -3, dy: 2 })}${nose}
      <g stroke="#1c0f0d" fill="none" stroke-linecap="round"><path d="M304,652 Q402,676 502,646" stroke-width="13" stroke="#3a1112" filter="url(#b4)"/><path d="M304,652 Q402,674 502,646" stroke-width="5"/>${Array.from({ length: 11 }, (_, i) => { const x = 314 + i * 18; return `<path d="M${x},${632 + Math.sin(i / 10 * 3.14) * 12} l${f(6 + R() * 5)},${f(38 + R() * 8)}" stroke-width="4.500"/>`; }).join('')}</g>
      <clipPath id="hh"><path d="${HEAD}"/></clipPath><g filter="url(#bone)"><g clip-path="url(#hh)">${band(120, 40, 58)}${band(176, 26, 54)}${band(226, 44, 60)}<path d="M180,280 L420,300 L300,470 L170,440Z" fill="#b7ab86" stroke="#4e4530" stroke-width="3"/>${band(700, 60, 62)}</g></g>
      <g filter="url(#b10)" opacity=".85"><ellipse cx="300" cy="376" rx="50" ry="42" fill="#5a1110"/></g><g fill="#3c0a0a" opacity=".9" filter="url(#wet)">${drips(R, [[296, 400, 150, 9], [322, 396, 90, 6]])}</g>`;
    },
    hood(R) {
      const eyes = Array.from({ length: 17 }, (_, i) => { const a = i * 2.4, r = 20 + Math.sqrt(i) * 40, x = 400 + Math.cos(a) * r * .85, y = 420 + Math.sin(a) * r * 1.25, k = 9 + R() * 17; return [x, y, k]; });
      return `<g filter="url(#wet)"><path d="M400,60 C590,50 690,220 660,440 C650,560 700,700 790,1010 H10 C100,700 150,560 140,440 C110,220 210,50 400,60Z" fill="#3f6266"/></g>
      <path d="M430,70 C640,120 700,330 640,560 C680,760 740,860 790,1010 H520Z" fill="#0a1b1c" opacity=".62" filter="url(#b24)"/><g stroke="#bfe6e2" stroke-width="7" fill="none" opacity=".6" filter="url(#b4)"><path d="M250,110 C160,220 170,420 200,520 M190,700 C160,800 130,900 110,1000 M300,760 C280,850 290,930 280,1000"/></g>
      <ellipse cx="400" cy="420" rx="205" ry="290" fill="#020404" filter="url(#b10)"/><g filter="url(#rough)"><ellipse cx="400" cy="420" rx="182" ry="262" fill="#000"/></g>
      ${eyes.map(([x, y, k]) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(k * 1.9)}" ry="${f(k * 1.5)}" fill="#3a0d0e" filter="url(#b4)"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(k * 1.35)}" ry="${f(k)}" fill="url(#ball)"/><circle cx="${f(x + (400 - x) * .02)}" cy="${f(y)}" r="${f(k * .4)}" fill="#050202"/><circle cx="${f(x - k * .35)}" cy="${f(y - k * .35)}" r="2.6" fill="#fff"/>`).join('')}
      <g filter="url(#bone)">${finger(R, 250, 640, 1.35, 230, 39)}${finger(R, 300, 668, 1.5, 250, 39)}${finger(R, 350, 684, 1.55, 240, 39)}${finger(R, 456, 684, 1.6, 240, 39)}${finger(R, 508, 668, 1.65, 250, 39)}${finger(R, 556, 640, 1.8, 230, 39)}</g>
      <g fill="#0a1616" filter="url(#wet)" opacity=".9">${drips(R, [[270, 650, 330, 9], [400, 680, 290, 12], [530, 650, 340, 9]])}</g>`;
    }
  };
  // tranh bìa: đầu nằm nghiêng dưới đất, và mười ba ngón tay bám mép cửa cuốn
  DRAW.peek = R => `<g transform="translate(300,506) rotate(-94) scale(1.06)"><g transform="translate(-10,-90)">${DRAW.grin(R, { none: 1 })}</g></g>`; // con ngươi vẽ riêng ở game.js để liếc được
  DRAW.grip = R => `<g filter="url(#bone)">${GRIP.map((g, i) => finger(R, i * 150 + 75, 276, -1.57, g.len, g.w)).join('')}</g>`; // mỗi ngón một ô, để từng ngón gõ riêng
  const GRIP = [[70, 6, 40, .03], [1022, 7, 41, -.03]].flatMap(([x, n, w, tilt], h) => Array.from({ length: n }, (_, i) => { const k = i - (n - 1) / 2; return { h, i, w, x: x + i * w * 1.16, y: Math.abs(k) * 7, a: (tilt + k * .055) * 57.3, len: 172 - Math.abs(i - (n - 1) / 2.3) * 17 }; }));
  const SIZE = { peek: [1400, 520], grip: [1950, 290] }, size = k => SIZE[k] || [W, H];
  const SEED = { peek: 8, grip: 29, drown: 11, claw: 23, grin: 8, lord: 31, hood: 47, blank: 5, husk: 17 };
  function svg(k) { const R = rng(SEED[k]), [w, h] = size(k); return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${filters(SEED[k])}${DRAW[k](R)}</svg>`; }

  const cache = {};
  function load(k) { // SVG -> canvas -> ảnh PNG dạng blob, chỉ làm một lần cho mỗi loại
    return cache[k] ||= new Promise(res => {
      const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(k)), im = new Image();
      im.onload = () => { try { const c = document.createElement('canvas'); [c.width, c.height] = size(k); c.getContext('2d').drawImage(im, 0, 0); c.toBlob(b => res(b ? URL.createObjectURL(b) : src)); } catch { res(src); } };
      im.onerror = () => { delete cache[k]; res(''); }; im.src = src;
    });
  }
  const kind = c => c.face ? c.face : c.name === 'Người mặc vest' ? 'lord' : c.look?.cloth === 'rain' && c.fingers > 5 ? 'hood' : c.fingers > 5 ? 'claw' : c.glow ? 'grin' : 'drown';
  return { GRIP, svg, load, kind, KINDS: Object.keys(SEED).filter(k => !SIZE[k]) };
})();
