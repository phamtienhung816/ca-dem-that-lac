/* Đồ hoạ của game: mọi thứ vẽ bằng SVG, không dùng ảnh ngoài.
   Art.scene()   phòng bán vé nhìn từ trong quầy
   Art.bust(p)   chân dung khách, Art.hands(p) hai bàn tay đặt trên quầy
   Art.item(k)   món đồ thất lạc
   Art.gap()     khe dưới cửa cuốn ở trang bìa
   Art.title()   bến xe nhìn từ ngoài, nền các cảnh chuyển và kết thúc */
const Art = (() => {
  const SKIN = {
    a: ['#dba985', '#8f5c47', '#f2cda6'],
    b: ['#c08a66', '#74452f', '#dcaa80'],
    c: ['#e6c3a2', '#9c7260', '#fae0c1'],
    d: ['#a97553', '#5f3827', '#c9966c'],
    z: ['#98a38f', '#3f4a42', '#d3d9c4']
  };
  const f = n => Math.round(n * 10) / 10;

  const defs = `
  <defs>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <rect width="2.2" height="7" fill="#1c0f14" opacity=".28"/></pattern>
    <pattern id="hatchG" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <rect width="2" height="9" fill="#06201f" opacity=".3"/></pattern>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ad3bd"/><stop offset="1" stop-color="#4b9486"/></linearGradient>
    <linearGradient id="dado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6d5f"/><stop offset="1" stop-color="#164840"/></linearGradient>
    <linearGradient id="nightsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2a33"/><stop offset="1" stop-color="#2a6a6a"/></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5f3e"/><stop offset="1" stop-color="#5e3322"/></linearGradient>
    <linearGradient id="woodD" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a3122"/><stop offset="1" stop-color="#38191a"/></linearGradient>
    <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe6a4"/><stop offset=".5" stop-color="#c8963e"/><stop offset="1" stop-color="#6d4416"/></linearGradient>
    <linearGradient id="redm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f05a43"/><stop offset=".45" stop-color="#cf3327"/><stop offset="1" stop-color="#7c1518"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8e6df"/><stop offset=".5" stop-color="#9db4ad"/><stop offset="1" stop-color="#56706b"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d7fff1" stop-opacity=".8"/><stop offset="1" stop-color="#6bbdb0" stop-opacity=".45"/></linearGradient>
    <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9fff4" stop-opacity=".55"/><stop offset="1" stop-color="#e9fff4" stop-opacity="0"/></linearGradient>
    <radialGradient id="torch"><stop offset="0" stop-color="#fff6d0" stop-opacity=".34"/><stop offset=".17" stop-color="#fff0c0" stop-opacity=".1"/><stop offset=".27" stop-color="#041414" stop-opacity=".62"/><stop offset="1" stop-color="#021010" stop-opacity=".88"/></radialGradient>
    <radialGradient id="vig" cx=".5" cy=".42" r=".72"><stop offset=".5" stop-color="#041a1a" stop-opacity="0"/><stop offset="1" stop-color="#041a1a" stop-opacity=".78"/></radialGradient>
    <radialGradient id="glowR"><stop offset="0" stop-color="#ff6a4d" stop-opacity=".75"/><stop offset="1" stop-color="#ff6a4d" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowW"><stop offset="0" stop-color="#eafff5" stop-opacity=".8"/><stop offset="1" stop-color="#eafff5" stop-opacity="0"/></radialGradient>
    <linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2b30"/><stop offset=".62" stop-color="#2b7470"/><stop offset="1" stop-color="#4f9c8d"/></linearGradient>
    <linearGradient id="wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b5551"/><stop offset="1" stop-color="#0a2826"/></linearGradient>
    <linearGradient id="refl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9ffe9" stop-opacity=".55"/><stop offset="1" stop-color="#d9ffe9" stop-opacity="0"/></linearGradient>
    <linearGradient id="reflR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a3f" stop-opacity=".5"/><stop offset="1" stop-color="#ff5a3f" stop-opacity="0"/></linearGradient>
  </defs>`;

  /* ---------- chân dung ---------- */
  let uid = 0;
  function headPath(w, chin) {
    return `M${-w},-262 C${-w - 5},-346 ${w + 5},-346 ${w},-262 C${w},-214 ${f(w * .76)},${chin - 30} ${f(w * .3)},${chin - 8} Q0,${chin + 4} ${f(-w * .3)},${chin - 8} C${f(-w * .76)},${chin - 30} ${-w},-214 ${-w},-262Z`;
  }
  const HAIR = {
    short: w => [``, `M${-w - 7},-238 C${-w - 22},-372 ${w + 22},-372 ${w + 7},-238 L${w - 3},-250 C${w - 2},-282 ${w - 22},-300 22,-300 C-10,-300 -30,-316 -44,-298 C-56,-288 ${-w + 6},-272 ${-w + 3},-250Z`],
    part: w => [``, `M${-w - 7},-232 C${-w - 26},-360 ${w + 28},-370 ${w + 8},-232 L${w - 3},-252 C${w - 6},-276 30,-284 -18,-312 C-34,-296 ${-w + 6},-280 ${-w + 3},-248Z`],
    messy: w => [`M${-w - 14},-190 C${-w - 34},-360 ${w + 34},-360 ${w + 14},-190 L${w - 10},-176 L${-w + 10},-176Z`,
      `M${-w - 9},-226 C${-w - 34},-330 -52,-364 -20,-348 C-8,-368 44,-362 56,-338 C${w + 26},-326 ${w + 18},-262 ${w + 7},-222 L${w - 2},-262 L${w - 20},-276 L30,-262 L14,-284 L-6,-258 L-22,-284 L-42,-256 L-52,-276 L${-w + 2},-252Z`],
    bob: w => [`M${-w - 20},-160 C${-w - 42},-372 ${w + 42},-372 ${w + 20},-160 C${w},-148 ${-w},-148 ${-w - 20},-160Z`,
      `M${-w - 14},-178 C${-w - 34},-390 ${w + 34},-390 ${w + 14},-178 L${w - 4},-200 C${w - 2},-262 ${w - 18},-284 ${w - 26},-282 L${-w + 24},-282 C${-w + 12},-276 ${-w + 2},-250 ${-w + 4},-200Z`],
    long: w => [`M${-w - 20},-60 C${-w - 50},-380 ${w + 50},-380 ${w + 22},-54 C${w},-40 ${-w},-44 ${-w - 20},-60Z`,
      `M${-w - 14},-150 C${-w - 36},-402 ${w + 36},-402 ${w + 14},-150 C${w + 4},-190 ${w + 2},-268 4,-318 C${-w - 2},-268 ${-w - 4},-190 ${-w - 14},-150Z`],
    bun: w => [`M-30,-330 C-44,-392 44,-392 30,-330Z M${-w - 8},-220 C${-w - 16},-300 ${w + 16},-300 ${w + 8},-220Z`,
      `M${-w - 6},-226 C${-w - 22},-368 ${w + 22},-368 ${w + 6},-226 C${w - 4},-272 30,-302 0,-304 C-30,-302 ${-w + 4},-272 ${-w - 6},-226Z`],
    thin: w => [``, `M${-w - 6},-216 C${-w - 16},-290 ${-w + 2},-318 ${-w + 22},-322 C${-w + 12},-296 ${-w + 6},-270 ${-w + 3},-234Z M${w + 6},-216 C${w + 16},-290 ${w - 2},-318 ${w - 22},-322 C${w - 12},-296 ${w - 6},-270 ${w - 3},-234Z M-38,-316 C-14,-333 18,-333 40,-314 C18,-321 -16,-322 -38,-316Z`],
    fringe: w => [`M${-w - 16},-186 C${-w - 34},-364 ${w + 34},-364 ${w + 16},-186Z`,
      `M${-w - 10},-206 C${-w - 28},-380 ${w + 28},-380 ${w + 10},-206 L${w - 5},-262 L${-w + 5},-262Z`]
  };
  const BROW = { flat: [0, 0], sad: [6, -7], mad: [-6, 6], up: [-3, -6] };

  function clothes(p, c) {
    const [base, dark, light] = c;
    const T = 'M-158,40 C-160,-66 -118,-94 -46,-110 L-28,-128 L28,-128 L46,-110 C118,-94 160,-66 158,40Z';
    const id = 'cl' + (++uid);
    let s = `<clipPath id="${id}"><path d="${T}"/></clipPath><path d="${T}" fill="${base}"/><g clip-path="url(#${id})">
      <path d="M34,-140 C60,-60 40,0 60,60 L190,60 L190,-120Z" fill="${dark}" opacity=".75"/><path d="M34,-140 C60,-60 40,0 60,60 L190,60 L190,-120Z" fill="url(#hatch)"/>
      <path d="M-156,-10 C-150,-70 -108,-92 -46,-106" fill="none" stroke="${light}" stroke-width="7" opacity=".7"/>
      <path d="M-104,40 C-100,0 -108,-24 -96,-48 M104,40 C102,6 112,-18 98,-46" fill="none" stroke="${dark}" stroke-width="4"/>`;
    const k = p.cloth;
    if (k === 'shirt' || k === 'uniform') s += `<path d="M0,-100 L0,60" stroke="${dark}" stroke-width="3"/>${[-70, -36, -2].map(y => `<circle cx="7" cy="${y}" r="3.4" fill="${light}"/>`).join('')}<path d="M40,-62 h44 v40 q-22,10 -44,0Z" fill="none" stroke="${dark}" stroke-width="3"/>`;
    if (k === 'uniform') s += `<path d="M-128,-84 l44,-16 8,14 -46,18Z M128,-84 l-44,-16 -8,14 46,18Z" fill="#c33a2c"/><rect x="-86" y="-56" width="50" height="22" fill="#f1e8cd"/><path d="M-80,-49 h38 M-80,-42 h24" stroke="#6a5a48" stroke-width="3"/>`;
    if (k === 'baba') s += `<path d="M0,-108 L0,60" stroke="${dark}" stroke-width="3"/>${[-86, -56, -26, 4].map(y => `<circle cx="0" cy="${y}" r="4" fill="${light}"/>`).join('')}`;
    if (k === 'wool') s += `<path d="M0,-90 L0,60" stroke="${dark}" stroke-width="10"/>${[-120, -92, -64, -36, 36, 64, 92, 120].map(x => `<path d="M${x},-100 V60" stroke="${dark}" stroke-width="2.5" opacity=".6"/>`).join('')}`;
    if (k === 'aodai') s += `<path d="M10,-112 C40,-90 70,-80 96,-40" fill="none" stroke="${light}" stroke-width="3"/>`;
    if (k === 'jacket') s += `<path d="M-30,-122 L-22,60 L22,60 L30,-122Z" fill="#e4dcc4"/><path d="M-30,-122 L-22,60 M30,-122 L22,60" stroke="${dark}" stroke-width="7"/>`;
    if (k === 'rain') s += `<path d="M-60,-104 L-88,60 M-20,-110 L-26,60 M58,-104 L86,60" stroke="${light}" stroke-width="4" opacity=".7"/>`;
    s += '</g>';
    if (k === 'shirt' || k === 'uniform') s += `<path d="M-32,-130 L0,-98 L-34,-74 L-54,-108Z" fill="${light}"/><path d="M32,-130 L0,-98 L34,-74 L54,-108Z" fill="${base}" stroke="${dark}" stroke-width="2"/>`;
    if (k === 'hoodie') s += `<path d="M-64,-116 C-50,-150 50,-150 64,-116 C40,-78 -40,-78 -64,-116Z" fill="${dark}"/><path d="M-40,-120 C-24,-96 24,-96 40,-120 L30,-128 L-30,-128Z" fill="#1d1414" opacity=".5"/><path d="M-20,-92 V-44 M20,-92 V-50" stroke="${light}" stroke-width="4" stroke-linecap="round"/>`;
    if (k === 'aodai') s += `<path d="M-30,-140 h60 l6,34 q-36,14 -72,0Z" fill="${base}" stroke="${dark}" stroke-width="2.5"/>`;
    if (k === 'wool') s += `<path d="M-40,-128 C-30,-96 30,-96 40,-128 L52,-112 C36,-76 -36,-76 -52,-112Z" fill="${light}"/>`;
    return s;
  }

  const FABRIC = {
    navy: ['#2f5a70', '#17303f', '#6d9db0'], red: ['#b8392f', '#6b1a1b', '#e4745c'], cream: ['#dccfae', '#9a8765', '#f7eed3'],
    olive: ['#6c7a48', '#3c4527', '#a3b071'], plum: ['#7a4461', '#40203a', '#b17897'], sky: ['#8fb9c4', '#4e7885', '#c8e3e6'],
    brown: ['#7b5138', '#44291c', '#b28560'], ink: ['#33383f', '#171a20', '#6e7680'], mint: ['#77b39c', '#3a6e5f', '#b5dfcc'], mustard: ['#c9993c', '#7d5819', '#ecca7b'], pink: ['#d68a8a', '#8d4a50', '#f3bdb6']
  };

  function bust(p) {
    const [S, D, L] = SKIN[p.skin || 'a'];
    const w = 64 + (p.jaw || 0), chin = p.kid ? -160 : -142;
    const [back, front] = HAIR[p.hair || 'short'](w);
    const hc = p.hairc || '#1f1718', hl = p.hairl || '#4c3a38';
    const id = 'hd' + (++uid), H = headPath(w, chin);
    const br = BROW[p.brow || 'flat'];
    const eye = (x, s) => `<g transform="translate(${x},-242)">
        <path d="M-17,1 Q-2,-13 17,-1 Q3,10 -17,1Z" fill="#f2ead6"/>
        <circle cx="${p.look || 0}" cy="-1.5" r="7" fill="${p.iris || '#2b1a15'}"/><circle cx="${(p.look || 0) + 2.4}" cy="-4" r="2.1" fill="#fff"/>
        ${p.hollow ? `<ellipse cx="0" cy="0" rx="25" ry="${19 + s * 3}" fill="#070304"/><circle cx="${s * 3}" cy="1" r="2.6" fill="#fff"/><path d="M-9,14 q-3,40 2,66 q5,-30 4,-66Z M7,15 q4,30 1,44 q6,-20 5,-46Z" fill="#070304"/>` : ''}${p.glow && !p.hollow ? `<g class="glow"><circle r="26" fill="url(#glowW)"/><path d="M-17,1 Q-2,-13 17,-1 Q3,10 -17,1Z" fill="#fbfff2"/><circle cy="-1.5" r="1.8" fill="#0a2a28"/></g>` : ''}
        ${p.hollow ? '' : `<path class="lid" d="M-19,3 Q-2,-17 19,1 Q3,12 -19,3Z" fill="${S}"/>`}
        <path d="M-19,1 Q-2,-15 19,-1" fill="none" stroke="#23131a" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M-13,11 Q0,16 14,9" fill="none" stroke="${D}" stroke-width="2.6" opacity=".8"/>
        <path d="M${-20 * s},${-22 + br[0]} Q0,${-32 + (br[0] + br[1]) / 2} ${20 * s},${-21 + br[1]}" fill="none" stroke="${p.age > 60 ? '#8d8780' : hc}" stroke-width="${p.age > 60 ? 5 : 7}" stroke-linecap="round"/>
      </g>`;
    const M = {
      flat: `<path d="M-23,-180 Q-8,-187 0,-183 Q8,-187 23,-180 Q0,-170 -23,-180Z" fill="#96493f"/><path d="M-25,-180 Q0,-175 25,-180" fill="none" stroke="#3a1719" stroke-width="3.4" stroke-linecap="round"/>`,
      sad: `<path d="M-22,-175 Q0,-191 22,-175 Q0,-171 -22,-175Z" fill="#96493f"/><path d="M-24,-173 Q0,-187 24,-173" fill="none" stroke="#3a1719" stroke-width="3.6" stroke-linecap="round"/>`,
      smile: `<path d="M-26,-186 Q0,-164 26,-186 Q0,-178 -26,-186Z" fill="#96493f"/><path d="M-29,-188 Q0,-167 29,-188" fill="none" stroke="#3a1719" stroke-width="3.6" stroke-linecap="round"/>`,
      wide: `<path d="M-46,-198 Q0,-146 46,-198 Q0,-176 -46,-198Z" fill="#2b0d12"/><path d="M-38,-189 Q0,-158 38,-189 Q0,-174 -38,-189Z" fill="#f3ead0"/>${[-24, -12, 0, 12, 24].map(x => `<path d="M${x},-184 v14" stroke="#8d7b62" stroke-width="1.8"/>`).join('')}<path d="M-50,-201 Q0,-150 50,-201" fill="none" stroke="#3a1719" stroke-width="3.4" stroke-linecap="round"/>`,
      open: `<ellipse cy="-177" rx="15" ry="11" fill="#2b0d12"/><path d="M-12,-181 Q0,-186 12,-181" stroke="#f3ead0" stroke-width="4" fill="none"/>`
    }[p.mouth || 'flat'];
    const old = p.age > 45 ? `<g fill="none" stroke="${D}" stroke-width="2.8" stroke-linecap="round" opacity=".85"><path d="M-17,-203 Q-32,-190 -31,-172 M17,-203 Q32,-190 31,-172 M-52,-236 l-9,-5 M-52,-230 l-9,3 M52,-236 l9,-5"/>${p.age > 60 ? `<path d="M-34,-292 Q0,-300 34,-292 M-28,-281 Q0,-288 28,-281 M-46,-205 Q-42,-188 -48,-178 M46,-205 Q42,-188 48,-178"/>` : ''}</g>` : '';
    const acc = {
      nonla: `<path d="M-142,-262 Q0,-226 142,-262 L6,-404 Q0,-410 -6,-404Z" fill="#dcc48a"/><path d="M6,-404 L142,-262 Q80,-244 24,-241Z" fill="#8f7440"/><path d="M-142,-262 Q0,-226 142,-262 Q0,-246 -142,-262Z" fill="#6c532a"/><g fill="none" stroke="#a78b52" stroke-width="2.4"><path d="M-112,-284 Q0,-254 112,-284 M-82,-315 Q0,-292 82,-315 M-52,-347 Q0,-331 52,-347 M-24,-376 Q0,-368 24,-376"/></g>`,
      scarf: `<path d="M-62,-146 C-40,-110 40,-110 62,-146 L70,-116 C40,-72 -40,-72 -70,-116Z" fill="#d63a2b"/><path d="M12,-96 L58,-104 L66,10 L22,16Z" fill="#a82420"/><path d="M-62,-134 C-34,-96 34,-96 62,-134" fill="none" stroke="#f0745c" stroke-width="5"/>`,
      glasses: `<g><path d="M-58,-256 h46 q2,30 -23,30 q-23,0 -23,-30Z M12,-256 h46 q0,30 -23,30 q-25,0 -23,-30Z" fill="#0d1517"/><path d="M-12,-252 Q0,-258 12,-252 M-58,-252 L${-w},-256 M58,-252 L${w},-256" stroke="#0d1517" stroke-width="5" fill="none"/><path d="M-50,-250 l14,0 -8,14Z M20,-250 l14,0 -8,14Z" fill="#7fc3bb" opacity=".6"/></g>`,
      flower: `<g transform="translate(-72,-58)">${[0, 51, 103, 154, 206, 257, 308].map(a => `<ellipse rx="8" ry="17" cy="-16" transform="rotate(${a})" fill="#fffdf0" stroke="#c9cbb7" stroke-width="1.5"/>`).join('')}<circle r="8" fill="#e6b93a"/></g>`,
      helmet: `<path d="M${-w - 16},-268 C${-w - 26},-388 ${w + 26},-388 ${w + 16},-268 Q0,-290 ${-w - 16},-268Z" fill="#c9372a"/><path d="M20,-360 C${w + 20},-352 ${w + 18},-300 ${w + 16},-268 Q50,-280 24,-281Z" fill="#7d1719"/><path d="M${-w - 6},-300 C${-w},-340 -30,-352 -8,-354" stroke="#f58a72" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${-w - 2},-262 Q-60,-170 0,-136 Q60,-170 ${w + 2},-262" fill="none" stroke="#231a1c" stroke-width="5"/>`,
      tag9: `<g transform="translate(-6,-78)"><path d="M-40,-44 L0,0 L40,-44" fill="none" stroke="#b9a479" stroke-width="3"/><rect x="-26" y="0" width="52" height="38" rx="3" fill="#ece0bd"/><text x="0" y="29" text-anchor="middle" font-family="Saira Stencil One,sans-serif" font-size="30" fill="#c9342a">9</text></g>`
    };
    const A = [].concat(p.acc || []);
    const hat = A.includes('helmet') || A.includes('nonla');
    return `<g class="bust">
      ${back ? `<path d="${back}" fill="${hc}"/>` : ''}
      <path d="M-30,-176 L-34,-104 Q0,-84 34,-104 L30,-176Z" fill="${S}"/><path d="M-30,-160 Q4,-128 31,-170 L34,-104 Q14,-92 -4,-93 Q14,-120 -30,-146Z" fill="${D}"/>
      ${clothes(p, FABRIC[p.color || 'navy'])}
      <ellipse cx="${-w - 2}" cy="-234" rx="11" ry="19" fill="${S}"/><ellipse cx="${w + 2}" cy="-234" rx="11" ry="19" fill="${D}"/>
      <clipPath id="${id}"><path d="${H}"/></clipPath><path d="${H}" fill="${S}"/>
      <g clip-path="url(#${id})">
        <path d="M22,-350 C48,-300 30,-268 42,-244 C54,-214 26,-196 34,-120 L130,-110 L130,-350Z" fill="${D}" opacity=".72"/>
        <path d="M22,-350 C48,-300 30,-268 42,-244 C54,-214 26,-196 34,-120 L130,-110 L130,-350Z" fill="url(#hatch)"/>
        <path d="M-60,-256 Q-30,-272 -8,-250 Q-14,-226 -34,-226 Q-54,-228 -60,-256Z M60,-256 Q30,-272 8,-250 Q14,-226 34,-226 Q54,-228 60,-256Z" fill="${D}" opacity=".5"/>
        <path d="M${-w},-226 Q${-w + 24},-204 ${-w + 28},-160 L${-w - 10},-150Z" fill="${D}" opacity=".42"/>
        <path d="M-60,-120 Q0,-168 60,-120 L60,-100 L-60,-100Z" fill="${D}" opacity=".5"/>
        <path d="M${-w + 8},-300 Q-40,-324 -4,-318" fill="none" stroke="${L}" stroke-width="16" stroke-linecap="round" opacity=".55"/>
        <ellipse cx="-38" cy="-212" rx="13" ry="9" fill="${L}" opacity=".6"/>
      </g>
      ${old}
      ${eye(-31, 1)}${eye(31, -1)}
      <path d="M3,-246 C6,-224 19,-212 13,-202 Q4,-196 -4,-200 Q4,-216 3,-246Z" fill="${D}" opacity=".8"/><path d="M-3,-240 C-5,-224 -8,-216 -6,-210" stroke="${L}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
      <path d="M-12,-203 Q-7,-198 -3,-201 M5,-201 Q9,-198 13,-203" stroke="#4a221c" stroke-width="3" fill="none" stroke-linecap="round"/>
      ${M}
      ${p.tears ? `<g class="tears"><path d="M-38,-230 C-46,-206 -40,-190 -42,-172 M36,-230 C44,-206 38,-190 41,-170" stroke="#cdf6f3" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/><circle cx="-42" cy="-168" r="5" fill="#dffcf8"/><circle cx="41" cy="-166" r="5" fill="#dffcf8"/></g>` : ''}
      ${!A.includes('helmet') ? `<path d="${front}" fill="${hc}"/><path d="M${-w + 7},-292 C-46,-308 -28,-316 -8,-319" fill="none" stroke="${hl}" stroke-width="7" stroke-linecap="round" opacity="${p.hair === 'thin' || hat ? 0 : .9}"/>` : ''}
      ${A.map(a => acc[a] || '').join('')}
    </g>`;
  }

  const silhouette = p => {
    const w = 64 + (p.jaw || 0), [b, fr] = HAIR[p.hair || 'short'](w);
    return `<path d="${headPath(w, -142)} ${b || ''} ${p.hair === 'thin' ? '' : fr} M-158,40 C-160,-66 -118,-94 -46,-110 L-30,-170 L30,-170 L46,-110 C118,-94 160,-66 158,40Z"/>${[].concat(p.acc || []).includes('nonla') ? '<path d="M-142,-262 Q0,-226 142,-262 L6,-404 Q0,-410 -6,-404Z"/>' : ''}`;
  };

  function hand(n, S, D, L, sleeve) {
    const claw = S === SKIN.z[0];
    const k = n - 1, gap = 72 / k, fw = Math.min(17, gap - 1.5);
    let s = `<path d="M-54,-26 Q-44,-72 -4,-70 Q42,-66 50,-22 L42,2 L-40,4Z" fill="${sleeve[0]}"/><path d="M10,-69 Q42,-62 50,-22 L42,2 L14,3Z" fill="${sleeve[1]}" opacity=".8"/><path d="M-41,-4 Q0,8 42,-6 L42,3 Q0,16 -40,6Z" fill="${sleeve[2]}"/>
      <path d="M-38,2 Q0,14 38,0 L42,30 Q0,44 -42,32Z" fill="${S}"/><path d="M12,8 L38,0 L42,30 L14,36Z" fill="${D}" opacity=".6"/>`;
    s += `<path d="M36,8 C58,12 66,28 60,46 C56,54 46,52 47,44 C48,34 40,30 34,28Z" fill="${D}"/><path d="M36,8 C54,12 62,28 57,44 C54,50 48,48 48,42 C48,32 40,28 34,26Z" fill="${S}"/>`;
    for (let i = 0; i < k; i++) {
      const x = -38 + i * gap, h = 40 + 9 * Math.sin((i + .6) / k * Math.PI);
      s += `<rect x="${f(x)}" y="24" width="${f(fw)}" height="${f(h)}" rx="${f(fw / 2)}" fill="${S}"/><path d="M${f(x + fw * .68)},28 v${f(h - 12)}" stroke="${D}" stroke-width="${f(fw * .4)}" stroke-linecap="round" opacity=".7"/>
        <path d="M${f(x + 3)},${f(24 + h - 13)} q${f(fw / 2 - 3)},-5 ${f(fw - 6)},0 ${claw ? `v9 l${f(-(fw - 6) / 2)},20 l${f(-(fw - 6) / 2)},-20Z` : `v7 q${f(-(fw / 2 - 3))},5 ${f(-(fw - 6))},0Z`}" fill="${claw ? '#120a0a' : L}"/><path d="M${f(x + 3)},40 h${f(fw - 6)}" stroke="${D}" stroke-width="2" opacity=".6"/>`;
    }
    return s;
  }
  function hands(p) {
    const c = SKIN[p.skin || 'a'], sl = FABRIC[p.color || 'navy'], n = p.fingers || 5;
    return `<g class="hands"><ellipse cx="-104" cy="58" rx="66" ry="12" fill="#1c0b0b" opacity=".4"/><ellipse cx="112" cy="58" rx="66" ry="12" fill="#1c0b0b" opacity=".4"/>
      <g transform="translate(-108,-2)">${hand(n, ...c, sl)}</g><g transform="translate(108,-2) scale(-1,1)">${hand(5, ...c, sl)}</g></g>`;
  }

  /* ---------- món đồ ---------- */
  const ITEMS = {
    umbrella: ['Ô đen cán gỗ', `<path d="M60,14 C26,18 12,44 12,62 Q22,52 34,62 Q46,52 60,62 Q74,52 86,62 Q98,52 108,62 C108,44 94,18 60,14Z" fill="#25343a"/><path d="M60,14 C82,20 98,44 108,62 Q98,52 86,62 Q84,32 60,14Z" fill="#101c21"/><path d="M60,14 C44,24 34,42 34,62" stroke="#4d6c74" stroke-width="2.5" fill="none"/><path d="M60,8 V96 q0,14 -13,14 q-11,0 -11,-11" fill="none" stroke="#a8673d" stroke-width="6" stroke-linecap="round"/>`],
    jar: ['Giọng nói trong lọ', `<ellipse cx="60" cy="108" rx="36" ry="6" fill="#000" opacity=".25"/><path d="M34,34 h52 q8,10 8,22 v40 q0,12 -12,12 h-44 q-12,0 -12,-12 v-40 q0,-12 8,-22Z" fill="url(#glass)" stroke="#d6fff2" stroke-width="2"/><path d="M40,82 q6,-26 12,0 t12,-8 t12,4 t10,0" fill="none" stroke="#d83a2c" stroke-width="4" stroke-linecap="round"/><path d="M36,56 v34" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><rect x="32" y="18" width="56" height="17" rx="4" fill="url(#brass)"/>`],
    photo: ['Khuôn mặt trong ảnh cưới', `<g transform="rotate(-6 60 60)"><rect x="18" y="10" width="84" height="100" fill="#f4ecd4"/><rect x="26" y="18" width="68" height="70" fill="#7fae9f"/><path d="M34,88 q2,-26 18,-28 q14,2 16,28Z" fill="#22333a"/><path d="M56,88 q2,-24 16,-26 q14,2 16,26Z" fill="#fbf7ec"/><circle cx="52" cy="48" r="11" fill="#d7a585"/><circle cx="73" cy="50" r="11" fill="#ecdcc0"/><path d="M62,50 q11,-20 22,2 l3,20 h-26Z" fill="#fff" opacity=".6"/></g>`],
    clock: ['Đồng hồ quả quýt', `<path d="M60,20 q-30,-20 -40,6 q-6,20 10,18" fill="none" stroke="#c8963e" stroke-width="4" stroke-dasharray="6 3"/><circle cx="60" cy="68" r="38" fill="url(#brass)"/><circle cx="60" cy="68" r="29" fill="#f6eed6"/><path d="M60,44 v6 M60,86 v6 M36,68 h6 M78,68 h6" stroke="#3a2a20" stroke-width="3"/><path d="M60,68 L71,52 M60,68 L78,76" stroke="#22191a" stroke-width="4" stroke-linecap="round"/><rect x="54" y="20" width="12" height="13" rx="3" fill="#c8963e"/>`],
    sandal: ['Một chiếc dép trẻ con', `<g transform="rotate(-24 60 60)"><path d="M40,14 q22,-12 34,10 q8,18 2,36 q-4,14 2,28 q2,20 -18,20 q-20,0 -18,-20 q6,-16 -2,-34 q-8,-28 0,-40Z" fill="#8c1d1e"/><path d="M38,12 q22,-12 34,10 q8,18 2,36 q-4,14 2,28 q2,18 -18,18 q-20,0 -18,-18 q6,-16 -2,-34 q-8,-28 0,-40Z" fill="#e3664d"/><path d="M34,60 Q48,30 54,24 Q66,34 78,56" fill="none" stroke="#f7e7c2" stroke-width="8" stroke-linecap="round"/></g>`],
    letter: ['Bức thư chưa gửi', `<g transform="rotate(5 60 60)"><rect x="10" y="28" width="100" height="66" fill="#efe3c4"/><path d="M10,28 L60,68 L110,28" fill="#dccaa0"/><path d="M10,94 L46,58 M110,94 L74,58" stroke="#b9a478" stroke-width="2"/><path d="M10,28 h100 v66 h-100Z" fill="none" stroke="#c43a2f" stroke-width="4" stroke-dasharray="12 8"/><circle cx="60" cy="66" r="11" fill="#c9342a"/><circle cx="57" cy="63" r="4" fill="#ef7a66"/></g>`],
    keys: ['Chùm chìa khoá nhà', `<circle cx="60" cy="30" r="19" fill="none" stroke="url(#steel)" stroke-width="6"/><g transform="rotate(20 60 46)"><circle cx="60" cy="58" r="13" fill="url(#brass)"/><circle cx="60" cy="55" r="4" fill="#33211a"/><path d="M56,70 h8 v36 h-8Z M64,90 h9 v6 h-9Z M64,100 h7 v5 h-7Z" fill="#c8963e"/></g><g transform="rotate(-28 60 46)"><circle cx="60" cy="58" r="12" fill="url(#steel)"/><circle cx="60" cy="55" r="4" fill="#33211a"/><path d="M57,70 h7 v32 h-7Z M50,86 h8 v5 h-8Z M50,96 h8 v5 h-8Z" fill="#8fa6a0"/></g>`],
    tape: ['Cuộn băng có tiếng cười', `<rect x="10" y="26" width="100" height="68" rx="6" fill="#263238"/><rect x="18" y="33" width="84" height="38" fill="#f0e5c6"/><path d="M18,41 h84" stroke="#d63a2b" stroke-width="7"/><rect x="34" y="48" width="52" height="19" rx="9" fill="#1a2226"/><circle cx="45" cy="57.500" r="7" fill="#e9f3ec"/><circle cx="75" cy="57.500" r="7" fill="#e9f3ec"/><circle cx="45" cy="57.500" r="2.500" fill="#1a2226"/><circle cx="75" cy="57.500" r="2.500" fill="#1a2226"/><path d="M30,94 l6,-16 h48 l6,16Z" fill="#3e4f56"/>`],
    bear: ['Con gấu bông', `<circle cx="34" cy="26" r="13" fill="#8a5a38"/><circle cx="86" cy="26" r="13" fill="#6b4128"/><ellipse cx="60" cy="86" rx="32" ry="28" fill="#a06d45"/><path d="M64,58 q30,6 28,30 q-6,24 -28,26Z" fill="#6b4128" opacity=".7"/><circle cx="60" cy="42" r="30" fill="#b17a50"/><path d="M66,13 q26,8 24,32 q-6,24 -24,26 q12,-28 0,-58Z" fill="#7d4d30" opacity=".8"/><ellipse cx="60" cy="52" rx="13" ry="10" fill="#e0b88b"/><circle cx="48" cy="38" r="4.500" fill="#1c1212"/><path d="M69,34 l9,9 M78,34 l-9,9" stroke="#1c1212" stroke-width="3"/><path d="M55,49 h10 l-5,6Z" fill="#1c1212"/>`],
    lunch: ['Cặp lồng cơm', `<path d="M34,30 Q60,-6 86,30" fill="none" stroke="#8da39d" stroke-width="5"/><rect x="28" y="28" width="64" height="24" rx="4" fill="url(#steel)"/><rect x="26" y="52" width="68" height="26" rx="3" fill="url(#steel)"/><rect x="26" y="79" width="68" height="28" rx="5" fill="url(#steel)"/><path d="M26,52 h68 M26,79 h68" stroke="#3f5651" stroke-width="3"/><path d="M22,30 v72 M98,30 v72" stroke="#6b827c" stroke-width="5"/><path d="M34,60 v12 M34,86 v14" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>`],
    mirror: ['Cái gương soi', `<ellipse cx="60" cy="48" rx="35" ry="41" fill="url(#brass)"/><ellipse cx="60" cy="48" rx="27" ry="33" fill="#173b3b"/><path d="M42,34 q8,-16 22,-17 l-26,46 q-3,-16 4,-29Z" fill="#7fc3b6" opacity=".7"/><path d="M56,46 q7,-8 14,0 M58,60 q6,5 12,0" stroke="#0a1f1f" stroke-width="3" fill="none"/><path d="M54,88 h12 l3,26 h-18Z" fill="#a8762c"/>`],
    radio: ['Cái đài bán dẫn', `<path d="M88,30 L104,4" stroke="#b9cbc5" stroke-width="4"/><rect x="10" y="28" width="100" height="72" rx="8" fill="#b8392f"/><path d="M70,28 h32 q8,0 8,8 v56 q0,8 -8,8 h-32Z" fill="#7d1a1b"/><circle cx="40" cy="64" r="23" fill="#2a1a1a"/>${[-14, -7, 0, 7, 14].map(y => `<path d="M${40 - Math.sqrt(400 - y * y)},${64 + y} H${40 + Math.sqrt(400 - y * y)}" stroke="#e8d9b4" stroke-width="2.500"/>`).join('')}<rect x="70" y="42" width="32" height="15" fill="#f0e5c6"/><path d="M84,42 v15" stroke="#c9342a" stroke-width="3"/><circle cx="78" cy="78" r="8" fill="#e8d9b4"/><circle cx="96" cy="78" r="8" fill="#c7b58c"/>`],
    cage: ['Lồng chim trống', `<path d="M60,6 v10" stroke="#a8673d" stroke-width="5"/><path d="M22,96 V56 Q24,16 60,16 Q96,16 98,56 V96Z" fill="#123634" opacity=".35"/><g fill="none" stroke="#a8673d" stroke-width="4"><path d="M22,96 V56 Q24,16 60,16 Q96,16 98,56 V96 M41,96 V52 Q44,20 60,16 Q76,20 79,52 V96 M60,16 V96 M22,58 h76"/></g><rect x="14" y="94" width="92" height="12" rx="4" fill="#7b4326"/><path d="M40,76 h40" stroke="#d9a25c" stroke-width="5"/>`],
    name: ['Tên của chính mình', `<g transform="rotate(-7 60 60)"><rect x="16" y="30" width="90" height="62" rx="6" fill="#f3ead0"/><path d="M16,36 q0,-6 6,-6 h78 q6,0 6,6 v12 h-90Z" fill="#1f5a50"/><rect x="24" y="56" width="22" height="28" fill="#c9bd9b"/><path d="M54,62 h42 M54,74 h28" stroke="#b9ab85" stroke-width="5" stroke-dasharray="7 6"/><rect x="52" y="18" width="16" height="16" rx="3" fill="url(#steel)"/></g>`],
    year: ['Một năm đã mất', `<rect x="18" y="20" width="84" height="88" fill="#efe4c6"/><path d="M18,20 h84 v24 h-84Z" fill="#c9342a"/><path d="M34,12 v16 M60,12 v16 M86,12 v16" stroke="#56706b" stroke-width="5" stroke-linecap="round"/>${[56, 70, 84, 98].map(y => [30, 45, 60, 75, 90].map(x => `<path d="M${x - 4},${y - 4} l8,8 M${x + 4},${y - 4} l-8,8" stroke="#6f6452" stroke-width="2.200"/>`).join('')).join('')}<path d="M102,108 l-26,0 26,-26Z" fill="#c8b98f"/>`],
    candy: ['Hộp kẹo của bà', `<ellipse cx="60" cy="98" rx="44" ry="12" fill="#7d1a1b"/><path d="M16,46 v52 q44,20 88,0 v-52Z" fill="#cf3b2d"/><path d="M66,58 q28,-2 38,-12 v52 q-14,9 -38,12Z" fill="#7d1a1b"/><ellipse cx="60" cy="46" rx="44" ry="13" fill="#f0c964"/><ellipse cx="60" cy="44" rx="33" ry="8" fill="#c98f2e"/><path d="M34,78 l16,-8 16,8 -16,8Z" fill="#f0e5c6"/>`],
    you: ['Một người', `<ellipse cx="60" cy="108" rx="30" ry="6" fill="#000" opacity=".25"/><path d="M34,106 V74 q0,-18 26,-18 q26,0 26,18 V106Z" fill="#c9993c"/><path d="M64,56 q22,2 22,18 V106 H66Z" fill="#7d5819"/><circle cx="60" cy="36" r="19" fill="#e6c3a2"/><path d="M40,38 q-4,-26 20,-26 q24,0 20,26 l-8,-10 -10,6 -8,-6 -8,8Z" fill="#1f1718"/><path d="M60,58 l-12,18 h24Z" fill="none" stroke="#efe3c4" stroke-width="2.500"/><rect x="47" y="76" width="26" height="17" fill="#efe3c4"/><path d="M51,82 h18 M51,88 h11" stroke="#c9342a" stroke-width="2.500"/>`]
  };
  const item = (k, red) => `<svg viewBox="0 0 120 120" class="item" aria-hidden="true">${ITEMS[k][1]}${red ? '<g transform="translate(84,74) rotate(14)"><path d="M0,0 L-14,-16" stroke="#e9dfc3" stroke-width="2.5"/><path d="M0,0 l10,-8 h22 v34 h-32 v-18Z" fill="#e02b1f"/><circle cx="8" cy="3" r="3.4" fill="#fff"/><path d="M8,14 h18 M8,20 h12" stroke="#fff" stroke-width="2.6"/></g>' : ''}</svg>`;

  /* ---------- cảnh trong quầy ---------- */
  const bus = (x, y, s, body, dest) => `<g transform="translate(${x},${y}) scale(${s})">
    <ellipse cx="190" cy="172" rx="205" ry="13" fill="#041616" opacity=".55"/>
    <path d="M10,34 Q12,10 38,8 H352 Q378,10 382,46 L388,152 H6Z" fill="${body}"/><path d="M6,104 H386 L388,152 H6Z" fill="#d9ceb0"/><path d="M6,100 H386 v9 H6Z" fill="#c9342a"/>
    <path d="M10,34 Q12,10 38,8 H352 Q366,9 374,22 H22Z" fill="#fff" opacity=".22"/>
    ${[26, 80, 134, 188, 242].map((q, i) => `<rect x="${q}" y="34" width="47" height="46" rx="5" fill="${i === 3 ? '#143c3d' : '#f3e6a9'}"/><path d="M${q + 6},80 v-14 q8,-16 18,0 v14Z" fill="#17383a" opacity="${i % 2 ? .75 : 0}"/>`).join('')}
    <path d="M300,34 h66 q8,24 10,50 h-76Z" fill="#cdeee0"/><path d="M300,34 h28 l-20,50 h-8Z" fill="#fff" opacity=".5"/>
    <rect x="300" y="13" width="64" height="16" rx="2" fill="#17211f"/><text x="332" y="26" font-size="13" text-anchor="middle" fill="#ff7a55" font-family="Saira Stencil One,sans-serif">${dest}</text>
    <circle cx="86" cy="154" r="24" fill="#101717"/><circle cx="86" cy="154" r="11" fill="#7f958f"/><circle cx="300" cy="154" r="24" fill="#101717"/><circle cx="300" cy="154" r="11" fill="#7f958f"/>
    <circle cx="380" cy="126" r="9" fill="#fffbe0"/></g>`;

  const rain = (x, y, w, h, n) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden"><g class="rain">${Array.from({ length: n }, (_, i) => { const a = (i * 97) % w, b = (i * 61) % h; return [0, -h].map(o => `<path d="M${a},${b + o} l-5,26" />`).join(''); }).join('')}</g></svg>`;

  function scene() {
    return `<svg id="scene" viewBox="0 0 1000 720" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Quầy thất lạc nhìn từ bên trong ra phòng chờ bến xe">
    <rect width="1000" height="720" fill="url(#wall)"/>
    <path d="M0,330 H1000 V600 H0Z" fill="url(#dado)"/><path d="M0,326 H1000 v9 H0Z" fill="#8f3a2c"/>
    <g fill="#b8e2cf" opacity=".6"><path d="M330,96 q24,-14 44,4 q18,22 -4,34 q-30,8 -44,-10 q-10,-16 4,-28Z M612,266 q30,-12 46,8 q6,22 -20,26 q-34,0 -26,-34Z"/></g><path d="M344,106 q14,-6 24,6" stroke="#3b8274" stroke-width="2.5" fill="none"/>
    <path d="M0,120 L340,326 M1000,120 L700,326" stroke="#2f7a6c" stroke-width="2" opacity=".35"/>
    <!-- cửa ra sân -->
    <rect x="64" y="96" width="262" height="392" fill="#3c2019"/><rect x="78" y="110" width="234" height="378" fill="url(#nightsky)"/>
    <svg x="78" y="110" width="234" height="378" overflow="hidden"><path d="M0,200 h30 v-34 h34 v20 h26 v-52 h40 v44 h38 v-24 h30 v46 h36 v178 H0Z" fill="#113a3f"/><g fill="#e9d98f" opacity=".7"><path d="M40,176 h6 v8 h-6Z M102,146 h7 v9 h-7Z M116,164 h7 v9 h-7Z M176,166 h6 v8 h-6Z"/></g>
      <path d="M0,300 H234 V378 H0Z" fill="#17494a"/><path d="M20,330 H214 l20,48 H0Z" fill="#e9c96e" opacity=".14"/>${bus(-150, 190, .82, '#3f9084', '02:17')}<g id="haunt"><path d="M116,378 C112,300 104,250 124,214 C118,170 134,146 154,146 C176,146 190,170 184,214 C206,250 198,300 196,378Z" fill="#020808"/><image id="hauntI" x="92" y="128" width="124" height="155" opacity=".62"/></g></svg>
    <g stroke="#b7e6df" stroke-width="2" opacity=".5">${rain(78, 110, 234, 378, 34)}</g>
    <path d="M195,110 V488 M78,250 H312" stroke="#3c2019" stroke-width="7"/><path d="M84,116 l60,0 -60,110Z" fill="#fff" opacity=".07"/>
    <!-- bảng giờ, đồng hồ -->
    <rect x="690" y="86" width="250" height="180" rx="4" fill="#12302d"/><rect x="690" y="86" width="250" height="34" rx="4" fill="#c9342a"/><text x="815" y="111" text-anchor="middle" font-size="22" fill="#fdf3d8" font-family="Saira Stencil One,sans-serif">GIỜ XE CHẠY</text>
    <g font-family="Saira Stencil One,sans-serif" font-size="19" fill="#ffd98c">${[['HÀ NỘI', '22:15'], ['VINH', '23:40'], ['ĐÀ LẠT', '01:05']].map((r, i) => `<text x="706" y="${148 + i * 29}" >${r[0]}</text><text x="924" y="${148 + i * 29}" text-anchor="end">${r[1]}</text>`).join('')}<g fill="#ff6d52"><text x="706" y="236" id="lastBus">———</text><text x="924" y="236" text-anchor="end">02:17</text></g></g>
    <path d="M690,124 h250 v9 h-250Z" fill="#000" opacity=".25"/>
    <g transform="translate(618,150)"><circle r="44" fill="#0b2624" opacity=".35" cx="6" cy="7"/><circle r="42" fill="#7a2a20"/><circle r="35" fill="#f5eed8"/>${Array.from({ length: 12 }, (_, i) => `<path d="M0,-32 v${i % 3 ? 4 : 8}" transform="rotate(${i * 30})" stroke="#2a1b18" stroke-width="${i % 3 ? 2 : 4}"/>`).join('')}<path id="hh" d="M0,4 V-19" stroke="#1c1515" stroke-width="5.500" stroke-linecap="round"/><path id="mm" d="M0,6 V-28" stroke="#1c1515" stroke-width="3.500" stroke-linecap="round"/><circle r="4" fill="#c9342a"/></g>
    <!-- ghế chờ -->
    ${[700, 790, 880].map((x, i) => `<g transform="translate(${x},372)"><path d="M8,0 h58 q8,0 8,10 l4,52 h-82 l4,-52 q0,-10 8,-10Z" fill="${i === 1 ? '#c9372a' : '#2c6f95'}"/><path d="M44,0 h22 q8,0 8,10 l4,52 h-30Z" fill="${i === 1 ? '#7c1a1b' : '#173f59'}"/><path d="M-8,62 h90 l8,20 h-106Z" fill="${i === 1 ? '#e2604a' : '#4c93b8'}"/><path d="M4,82 v66 M70,82 v66" stroke="#10302d" stroke-width="7"/></g>`).join('')}
    <!-- đèn tuýp -->
    <path d="M340,40 H660 L860,600 H140Z" fill="url(#cone)" class="tubeglow"/><rect x="342" y="22" width="316" height="13" fill="#2b5a52"/><rect x="352" y="34" width="296" height="13" rx="6" fill="#f4fff9" class="tube"/>
    <g id="shade" transform="translate(566,556) scale(1.52)" fill="#0c3530"></g>
    <g id="dimmer"><rect width="1000" height="720" fill="url(#vig)"/></g>
    <rect id="gloom" width="1000" height="720" fill="#020c0c"/><g id="who" transform="translate(500,566) scale(1.36)"></g><image id="fiend" x="226" y="6" width="548" height="685"/>
    <!-- khung quầy -->
    <path d="M0,0 H1000 V20 H0Z" fill="#38191a"/><rect x="0" y="0" width="46" height="600" fill="url(#woodD)"/><rect x="954" y="0" width="46" height="600" fill="url(#woodD)"/><path d="M46,0 v600 M954,0 v600" stroke="#a8673d" stroke-width="4"/>
    <g id="shutter"><rect x="44" y="-20" width="912" height="600" fill="#5d7f78"/>${Array.from({ length: 24 }, (_, i) => `<path d="M44,${-20 + i * 25} h912 v13 h-912Z" fill="#84a79e"/><path d="M44,${-7 + i * 25} h912 v5 h-912Z" fill="#2f4d47"/>`).join('')}<rect x="44" y="560" width="912" height="20" fill="#2a433e"/>
      <g transform="translate(500,280) rotate(-3)"><rect x="-190" y="-62" width="380" height="124" fill="#ece2c6"/><rect x="-180" y="-52" width="360" height="104" fill="none" stroke="#c9342a" stroke-width="5"/><text y="-2" text-anchor="middle" font-family="Saira Stencil One,sans-serif" font-size="46" fill="#c9342a" id="shutT">HẾT CA</text><text y="36" text-anchor="middle" font-family="Be Vietnam Pro,sans-serif" font-size="19" font-weight="600" fill="#33221c" id="shutS">Đồ không ai nhận thuộc về quầy</text></g></g>
    <!-- mặt quầy -->
    <path d="M0,566 H1000 V720 H0Z" fill="url(#wood)"/><path d="M0,562 H1000 v12 H0Z" fill="#d49a68"/><path d="M0,650 H1000 V720 H0Z" fill="#3d1f19"/><path d="M0,644 H1000 v10 H0Z" fill="#214f47"/>
    <g stroke="#4a281c" stroke-width="2.500" opacity=".45" fill="none"><path d="M0,592 Q260,584 520,596 T1000,588 M0,618 Q300,628 600,612 T1000,622"/></g>
    <g id="hands" transform="translate(500,566) scale(1.36)"></g>
    <g id="prop" transform="translate(560,470)"></g>
    <!-- phích, điện thoại, chuông -->
    <g transform="translate(58,470)"><ellipse cx="34" cy="150" rx="46" ry="10" fill="#1c0b0b" opacity=".45"/><path d="M4,30 Q4,14 34,14 Q64,14 64,30 V144 Q34,156 4,144Z" fill="url(#redm)"/><path d="M10,-8 h48 v24 h-48Z" fill="url(#steel)"/><path d="M4,62 q30,10 60,0 v34 q-30,10 -60,0Z" fill="#f2e6c4"/><circle cx="34" cy="83" r="11" fill="#e6b93a"/><path d="M64,34 q26,14 22,48 q-4,24 -22,26" fill="none" stroke="#9c211d" stroke-width="7"/></g>
    <g id="phone" class="hot" tabindex="0" role="button" aria-label="Điện thoại bàn" transform="translate(172,560)"><ellipse cx="70" cy="78" rx="86" ry="13" fill="#1c0b0b" opacity=".45"/><path d="M14,76 Q20,28 48,22 H94 Q120,28 128,76Z" fill="#1f3d3a"/><path d="M80,22 H94 Q120,28 128,76 H92Z" fill="#0d2422"/><circle cx="70" cy="50" r="20" fill="#e6dcc0"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${f(70 + 13 * Math.cos(i * .62 - 2.2))}" cy="${f(50 + 13 * Math.sin(i * .62 - 2.2))}" r="3" fill="#1f3d3a"/>`).join('')}<circle cx="70" cy="50" r="6" fill="#c9342a"/><g class="handset"><path d="M-2,16 Q0,-8 26,-6 L36,6 H104 L114,-6 Q140,-8 142,16 Q142,26 126,26 H112 L104,18 H36 L28,26 H14 Q-2,26 -2,16Z" fill="#2f5d57"/><path d="M8,2 Q30,-6 40,8 H100" fill="none" stroke="#7fb5a8" stroke-width="4" stroke-linecap="round"/></g></g>
    <g id="bell" class="hot" tabindex="0" role="button" aria-label="Chuông đuổi khách" transform="translate(786,574)"><ellipse cx="56" cy="62" rx="70" ry="12" fill="#1c0b0b" opacity=".5"/><rect x="0" y="48" width="112" height="14" rx="5" fill="#2a1512"/><path d="M8,48 Q10,0 56,-2 Q102,0 104,48Z" fill="url(#brass)"/><path d="M22,40 Q26,12 48,8" stroke="#fff7d6" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="48" y="-16" width="16" height="15" rx="5" fill="#8a5a1e"/></g>
    <g id="torchG"><circle id="torchC" cx="500" cy="280" r="900" fill="url(#torch)"/></g>
    </svg>`;
  }

  /* ---------- trang bìa: khe dưới cửa cuốn ---------- */
  const gap = () => `<svg viewBox="0 0 1600 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs><radialGradient id="gLit" cx=".6" cy=".55" r=".55"><stop offset="0" stop-color="#5f9d86"/><stop offset=".45" stop-color="#1f3f39"/><stop offset="1" stop-color="#0a0305"/></radialGradient><linearGradient id="gFlo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb89f"/><stop offset=".3" stop-color="#2a3b38"/><stop offset="1" stop-color="#14060a"/></linearGradient></defs>
    <rect width="1600" height="330" fill="#0a0305"/><rect width="1600" height="262" fill="url(#gLit)"/>
    <g fill="#0a0305"><path d="M0,0 H1600 V22 H0Z"/><path d="M60,90 h330 v12 H60Z M60,196 h330 v10 H60Z M96,90 V40 h54 v50Z M176,90 l14,-52 h34 l14,52Z M268,90 V28 h40 v62Z M330,90 q0,-34 22,-34 t22,34Z M84,196 v-60 h70 v60Z M186,196 v-44 h92 v44Z M300,196 l22,-70 22,70Z M70,102 v160 h12 v-160Z M368,102 v160 h12 v-160Z"/></g>
    <g fill="#ffe27a"><path d="M118,66 l16,-6 v22 l-16,-4Z M206,70 l15,-5 v20 l-15,-4Z M110,168 l16,-6 v22 l-16,-4Z M232,176 l16,-6 v20 l-16,-4Z" opacity=".75"/></g>
    <rect y="258" width="1600" height="72" fill="url(#gFlo)"/><g stroke="#0a0305" stroke-width="2" opacity=".35"><path d="M0,282 H1600 M120,258 L20,330 M360,258 L290,330 M600,258 L570,330 M840,258 L850,330 M1080,258 L1130,330 M1320,258 L1410,330 M1540,258 L1680,330"/></g></svg>`;

  /* ---------- bến xe nhìn từ ngoài: nền các cảnh chuyển và kết thúc ---------- */
  function title() {
    return `<svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="1200" height="800" fill="url(#tsky)"/>
    <path d="M0,470 v-130 h60 v-50 h70 v70 h50 v-120 h86 v90 h60 v-40 h70 v96 h70 v-150 h66 v110 h70 v-64 h90 v90 h70 v-120 h90 v140 h60 v-70 h90 v60 h70 v-110 h128 v258Z" fill="#1d5a59"/>
    <g fill="#f0dc92" opacity=".55">${[[80, 320], [206, 270], [230, 300], [340, 330], [470, 250], [470, 290], [620, 330], [780, 280], [800, 320], [980, 330], [1110, 290], [1140, 330]].map(a => `<rect x="${a[0]}" y="${a[1]}" width="9" height="13"/>`).join('')}</g>
    <path d="M0,470 H1200 V560 H0Z" fill="#123f3d"/>
    <path d="M0,360 H470 l34,40 H0Z" fill="#0e3634"/><path d="M0,400 H504 v14 H0Z" fill="#c9342a"/><path d="M60,414 v130 M240,414 v130 M430,414 v130" stroke="#0b2b2a" stroke-width="13"/>
    <path d="M0,540 H1200 V800 H0Z" fill="url(#wet)"/>
    ${bus(-60, 388, 1.12, '#357f78', '02:17')}
    <path d="M368,560 L640,640 L640,720 L350,590Z" fill="#fff6c8" opacity=".13"/>
    <g transform="translate(20,575) scale(1,.55)" opacity=".28"><path d="M0,0 h330 v120 h-330Z" fill="#f3e6a9"/><path d="M0,40 h330 v10 h-330Z" fill="#0a2826"/></g>
    <!-- cột đèn -->
    <path d="M1130,560 V150 q0,-34 -40,-34 h-26" fill="none" stroke="#0a2726" stroke-width="13"/><ellipse cx="1052" cy="120" rx="30" ry="9" fill="#f7fff0"/><path d="M1026,124 h52 l130,440 H880Z" fill="url(#cone)" opacity=".55"/>
    <!-- quầy -->
    <g transform="translate(640,196)">
      <path d="M-14,372 h414 l26,18 h-466Z" fill="#071f1e" opacity=".7"/>
      <path d="M360,72 l46,-22 v320 h-46Z" fill="#153f3b"/><rect x="0" y="70" width="362" height="306" fill="#2f7d70"/><rect x="0" y="262" width="362" height="114" fill="#194d45"/><path d="M0,256 h362 v8 H0Z" fill="#8f3a2c"/>
      <path d="M-26,40 H376 l44,-24 H20Z" fill="#7c1a1b"/><path d="M-30,40 H380 L364,92 H-14Z" fill="#cf3b2d"/>${[0, 2, 4, 6].map(i => `<path d="M${-30 + i * 58.6},40 h58.600 l-3,52 h-54Z" fill="#efe3c4"/>`).join('')}
      <rect x="42" y="112" width="244" height="150" fill="#0f3a36"/><rect x="50" y="120" width="228" height="142" fill="#bdf0da"/><path d="M50,120 h228 v40 H50Z" fill="#e9fff4"/>
      <g fill="#4b9486"><path d="M56,170 h216 v5 H56Z M56,214 h216 v5 H56Z"/></g><g><path d="M66,170 v-22 h16 v22Z" fill="#c9342a"/><circle cx="106" cy="157" r="12" fill="#c8963e"/><path d="M128,170 v-28 h22 v28Z" fill="#2c6f95"/><path d="M236,170 l10,-30 10,30Z" fill="#5a3122"/><path d="M64,214 v-18 h26 v18Z" fill="#7a4461"/><path d="M104,214 v-28 h12 v28Z" fill="#164840"/><path d="M236,214 v-22 h28 v22Z" fill="#c9993c"/></g>
      <g fill="#0e2f2c"><path d="M150,262 v-34 q2,-22 28,-24 q26,2 28,24 v34Z"/><circle cx="178" cy="186" r="19"/><path d="M158,190 q-6,-28 20,-28 q26,0 20,28Z"/></g><g class="stare" fill="#f6ffe9"><circle cx="171" cy="186" r="3"/><circle cx="185" cy="186" r="3"/></g>
      <path d="M96,120 v142 M232,120 v142" stroke="#0f3a36" stroke-width="4"/><path d="M30,258 h270 v15 H30Z" fill="#a8673d"/><path d="M30,273 h270 v7 H30Z" fill="#4a281c"/>
      <rect x="304" y="122" width="42" height="60" fill="#ece2c6"/><path d="M310,134 h30 M310,144 h30 M310,154 h22 M310,164 h28" stroke="#6b5a48" stroke-width="3"/>
      <g class="neon"><rect x="16" y="-36" width="330" height="66" rx="6" fill="#0c2b2a"/><rect x="24" y="-28" width="314" height="50" rx="4" fill="none" stroke="#ff6d52" stroke-width="3"/><text x="181" y="11" text-anchor="middle" font-family="Saira Stencil One,sans-serif" font-size="39" fill="#ffe2d2" stroke="#ff5436" stroke-width="1.500">THẤT LẠC</text></g>
      <path d="M50,284 h228 l70,260 H-30Z" fill="url(#refl)" transform="translate(0,90)" opacity=".7"/><path d="M60,430 h240 l20,130 H40Z" fill="url(#reflR)"/>
    </g>
    <!-- An -->
    <g transform="translate(560,430)"><path d="M-4,214 L-150,330 L-60,340 L34,216Z" fill="#051b1a" opacity=".55"/><path d="M-18,120 L-22,212 h20 L4,140 L14,212 h20 L26,118Z" fill="#16272c"/><path d="M-28,40 Q-30,16 4,14 Q36,16 36,40 L34,128 H-26Z" fill="#c9993c"/><path d="M12,14 Q36,16 36,40 L34,128 H16Z" fill="#f0cd7f"/><path d="M-46,34 q0,-12 14,-14 h16 v78 h-22 q-10,-2 -10,-14Z" fill="#214f6b"/><path d="M-46,64 h30" stroke="#133245" stroke-width="4"/><circle cx="5" cy="-8" r="21" fill="#1f1718"/><path d="M12,-26 q16,8 12,28 l-8,8Z" fill="#e6c3a2"/><path d="M-6,8 h22 v10 h-22Z" fill="#9c7260"/></g>
    <g stroke="#cdeee8" stroke-width="2" opacity=".42">${rain(0, 0, 1200, 800, 120)}</g>
    <g fill="none" stroke="#a8d8cd" stroke-width="2" opacity=".5">${[[420, 690, 40], [840, 730, 56], [1020, 660, 34], [250, 750, 46], [660, 760, 30]].map(a => `<ellipse cx="${a[0]}" cy="${a[1]}" rx="${a[2]}" ry="${a[2] * .2}"/>`).join('')}</g>
    </svg>`;
  }

  const face = p => `<svg viewBox="-110 -372 220 262" class="face" aria-hidden="true"><rect x="-110" y="-372" width="220" height="262" fill="#6fb3a2"/>${bust(p)}</svg>`;
  return { gap, scene, bust, hands, silhouette, item, ITEMS, title, face, defs, FABRIC, HAIR, SKIN };
})();
