{
  const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const wait = ms => new Promise(r => setTimeout(r, ms)), pad = n => String(n).padStart(2, '0'), num = n => Number(n || 0).toLocaleString('vi-VN');
  const { NIGHTS, RULES, ENDINGS, MEM, BOOK, LOOK, SIGNS, ACTS } = Story;
  const FAKES = Object.keys(RULES).filter(k => RULES[k].fake).map(Number), MEM5 = [...MEM, 'Tiếng mẹ gọi'], LAST = 7, MORE = NIGHTS.length; // LAST: đêm kết truyện, sau đó là ca khuya
  const FACES = [LOOK.an, { hair: 'long', cloth: 'aodai', color: 'plum', skin: 'c' }, { hair: 'part', cloth: 'shirt', color: 'sky', skin: 'b' }, { hair: 'bob', cloth: 'hoodie', color: 'pink', skin: 'a', mouth: 'smile' }, { hair: 'short', cloth: 'jacket', color: 'olive', skin: 'd', acc: ['helmet'] }, { hair: 'fringe', cloth: 'shirt', color: 'red', skin: 'c', acc: ['glasses'] }, { hair: 'bun', cloth: 'wool', color: 'mint', skin: 'd', mouth: 'smile' }, { hair: 'short', cloth: 'shirt', color: 'navy', skin: 'b', acc: ['nonla'] }];
  const set = { sound: true, music: true, look: 1, ...(Store.LS.get('set') || {}) };
  const S = () => Store.save;
  let scr = 'title', run = null, busy = false, typing = null, lamp = 0, clockT = 0, token = 0, peeks = [], cur = null, form = 0; // form: 0 dạng người, 1 đang méo, 2 đã hoá quỷ
  const D = () => window.World?.desk; // quầy 3D, null khi đang dùng tranh 2D
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Art.defs}</svg>`);

  { // hạt nhiễu cho camera, vẽ một lần
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 190; } g.putImageData(d, 0, 0); document.documentElement.style.setProperty('--noise', `url(${c.toDataURL()})`);
  }

  const ico = d => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = {
    x: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', pause: '<path d="M9 5v14M15 5v14"/>',
    gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', cash: '<path d="M3 7h18v10H3Z"/><circle cx="12" cy="12" r="2.500"/>',
    mind: '<path d="M5 4h14v16H5Z"/><path d="M8 15l3-4 2 2.500 1.500-1.500L16 15"/>', cell: '<path d="M4 8h14v8H4ZM21 11v2"/><path d="M8 11v2M12 11v2"/>'
  };
  // số liệu của một đêm: chỉ tiêu, giờ, ký ức, pin
  const fact = (k, t, name) => `<span title="${name}" aria-label="${name}: ${t}">${ico(I[k])}${t}</span>`;
  const facts = (n, duo) => `<p class="facts">${n === LAST ? '' : fact('cash', Shift.currency(Shift.goal(n)), 'Chỉ tiêu')}${fact('clock', Shift.stamp(Shift.start(n, duo, S()).ms), 'Giờ nhận khách')}${fact('mind', Shift.mind(n, duo, S()), 'Ký ức')}${fact('cell', Shift.power(n, duo, S()), 'Pin đèn')}</p>`;
  const backBtn = (attr, name = 'Quay lại') => `<button class="ico back" ${attr} aria-label="${name}">${ico(I.back)}</button>`;

  /* ---------- màn hình ---------- */
  function show(name) {
    World.screen(name);
    scr = name; if (Duo.live && Duo.me.lob && name !== 'duo') Duo.set({ lob: 0 }); for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== 's-' + name;
    if (name !== 'game') { clearInterval(clockT); token++; if (name !== 'cut') pend = null; }
    if (name !== 'game') Guide.stop(); if (name !== 'title') openUp(1); Sound.scene(name === 'game' ? 'shift' : name === 'title' ? 'title' : 'calm'); $('#s-' + name).scrollTop = 0;
  }
  function dialog(title, html, cls = '') {
    $('#dlgT').textContent = title; $('#dlgB').className = cls; $('#dlgB').innerHTML = html; $('#dlgX').hidden = /\blost\b/.test(cls);
    if (!$('#dlg').open) $('#dlg').showModal(); $('#dlg').scrollTop = 0; return $('#dlgB');
  }
  const close = () => $('#dlg').close();
  const modal = () => document.querySelector('dialog[open]');

  /* hướng dẫn: tự hiện một lần cho người mới, xem lại lúc nào cũng được */
  const knows = k => Store.LS.get('guide')?.[k], learnt = k => Store.LS.set('guide', { ...Store.LS.get('guide'), [k]: 1 });
  const howTo = () => notebook('how');
  const TOUR = [
    ['#stage', 'Người đến nhận đồ', 'Nhìn kỹ vị khách trước mặt. Có gì lạ thì hỏi thêm.'],
    ['#docs', 'So phiếu với sổ', 'Đối chiếu số phiếu, họ tên và món đồ. Lệch một chữ cũng phải từ chối.'],
    [['#rulesPane', '#bRules'], 'Nội quy', 'Mở tờ nội quy trước khi quyết định. Mỗi đêm có thể có thêm vài dòng.'],
    ['#tools', 'Soi đèn', 'Nhìn lên tường phía sau khách. Mỗi lần soi tốn một pin.'],
    ['#acts', 'Quyết định', 'Khách không phải người thì bấm chuông ngay. Với người thật, chỉ trả đồ khi phiếu khớp và nội quy cho phép.'],
    ['#hMem', 'Ký ức', 'Mỗi lần xử lý sai, bạn quên một điều. Quên hết thì phải trực lại đêm nay.']
  ];
  const TOUR3 = [
    [['#stick', '#say'], 'Đi và nhìn', ['Đẩy cần tròn để đi. Vuốt màn hình để nhìn quanh.', 'Di chuột để nhìn quanh. Dùng W A S D để đi. Nhìn vào vật cần dùng rồi nhấn E hoặc bấm chuột trái.']],
    ['#spots [data-id=rules]', 'Nội quy trên bàn', 'Đọc tờ giấy này đầu mỗi ca. Có đêm, người trực trước để lại vài dòng viết tay.'],
    ['#spots [data-id=stamp]', 'Con dấu', 'Nếu phiếu sai, bấm vào con dấu trên bàn để từ chối. Dù chỉ lệch một chữ trong tên cũng đừng bỏ qua.'],
    ['#spots [data-id=bell]', 'Chuông', 'Đêm nay, nếu soi đèn mà khách không có bóng, hãy bấm chuông. Đừng đưa đồ cho họ.'],
    [['#stick', '#hBatt'], 'Kiểm tra khách', ['Chạm vào phiếu và sổ để đối chiếu. Cầm đèn soi tường sau lưng khách. Mỗi lần soi tốn 1 pin.', 'Nhấn R để đọc nội quy, C để so phiếu với sổ. Nhấn L để cầm đèn, nhấn L lần nữa để soi. Mỗi lần soi tốn 1 pin.']],
    ['#hCash', 'Trả đúng món', 'Nếu được phép trả, nhớ số trong sổ. Vào kho lấy món có số đó, mang ra quầy rồi bấm vào khách. Mỗi lượt đúng mang về 10.000 ₫.'],
    ['#hLimit', 'Giờ nhận khách', 'Đạt chỉ tiêu trước khi hết giờ. Còn thời gian, bạn có thể nhận thêm khách để tăng tiền thưởng.'],
    ['#hMem', 'Ký ức', 'Sai một lần, bạn quên một điều. Quên hết thì phải trực lại đêm nay.']
  ];
  const stuck = () => $('#dlgB').classList.contains('lost'); // hộp thoại phải chọn một trong hai nút
  $('#dlgX').innerHTML = ico(I.x); $('#dlgX').onclick = () => stuck() || close();
  $('#dlg').addEventListener('click', e => { if (e.target === $('#dlg') && !stuck()) close(); });
  $('#dlg').addEventListener('cancel', e => { if (stuck()) e.preventDefault(); });

  function drawTitle() {
    const saved = Store.LS.get('run'), played = Object.keys(S().nights).length, b = [];
    if (saved) b.push(['Trở lại quầy', () => resume(saved)]);
    b.push([played || S().nick ? 'Chơi một mình' : 'Nhận việc', enter], ['Chơi hai người', duoOpen]);
    b.push(['Bảng xếp hạng', () => board('story')], ['Cài đặt', settings]);
    const was = $('#titleBtns .on')?.textContent, pick = e => { for (const x of $('#titleBtns').children) x.classList.toggle('on', x === e); };
    $('#titleBtns').replaceChildren(...b.map(([t, f]) => { const e = document.createElement('button'); e.textContent = t; e.onclick = () => { pick(e); Sound.boot(); Sound.play('pick'); f(); }; e.onpointerenter = e.onfocus = () => { if (!e.classList.contains('on')) Sound.play('hover'); pick(e); }; return e; }));
    pick([...$('#titleBtns').children].find(e => e.textContent === was) || $('#titleBtns').firstChild);
    $('#who-am').textContent = Store.error || ''; drawAcc(); lurk();
  }
  /* cửa cuốn lúc mới vào: chữ đổi dần, chạm thì cửa kéo lên. Trình duyệt chỉ cho phát tiếng sau lần chạm đầu tiên,
     nên cú chạm mở cửa cũng là cú bật nhạc. Dòng có số 1 ở cuối là lời của thứ đứng sau cửa. */
  const DOOR = [['Thất lạc', 'Bấm để mở cửa'], ['Lost & Found', 'Tap to open the door'], ['Objets trouvés', 'Touchez pour ouvrir la porte'], ['Đừng mở', 'Nó đứng ngay sau cửa', 1],
    ['忘れ物', 'タップしてドアを開ける'], ['Fundbüro', 'Tippe, um die Tür zu öffnen'], ['분실물', '탭하여 문 열기'], ['02:17', 'Có ai gõ cửa', 1],
    ['ของหาย', 'แตะเพื่อเปิดประตู'], ['Objetos perdidos', 'Toca para abrir la puerta'], ['失物招领', '点击开门'], ['Quên gì à?', 'Vào mà tìm', 1]];
  let shutUp = true, doorT = 0;
  (function turnSign(i) {
    if (!shutUp) return; const [t, p, bad] = DOOR[i % DOOR.length], g = $('#gateBtn'), b = document.createElement('b'), s = document.createElement('span');
    b.textContent = t; s.textContent = p; g.classList.toggle('bad', !!bad); g.replaceChildren(b, s); doorT = setTimeout(turnSign, bad ? 950 : 1350, i + 1);
  })(0);
  function openUp(quiet) {
    if (!shutUp) return; shutUp = false; clearTimeout(doorT); const l = $('#s-title').classList, room = $('#gap'); if (!room.firstChild) room.innerHTML = Art.gap(); l.remove('closed'); setTimeout(() => { $('#gateBtn').hidden = true; }, 260);
    if (!quiet) { Sound.play('shutter'); l.add('lift'); setTimeout(() => l.remove('lift'), 1300); } setTimeout(lurk, quiet ? 0 : 900);
  }
  $('#s-title').addEventListener('click', () => { if (shutUp) { Sound.boot(); openUp(); } });
  for (const k of ['pointerup', 'keydown', 'click']) addEventListener(k, () => set.sound && Sound.boot(), true);
  async function lurk() { if (shutUp || $('#gap').offsetWidth === 0) return; // thứ nằm sau cửa cuốn
    const g = $('#gap'); if (!g.firstChild) g.innerHTML = Art.gap();
    if (lurk.on) return; lurk.on = 1;
    const [a, b] = await Promise.all([Ghost.load('grip'), Ghost.load('peek')]); lurk.on = 0; if (!a || !b || $('#s-title .grip')) return;
    g.insertAdjacentHTML('beforeend', `<div class="peek"><div class="sway"><img src="${b}" alt=""><b class="eye idle"><i></i></b></div></div>`);
    $('.gate').insertAdjacentHTML('beforeend', `<div class="grip" aria-hidden="true">${Ghost.GRIP.map((f, i) => `<i style="background-image:url(${a});background-position:${i / 12 * 100}% 0;left:${(f.x - 75) / 14}%;top:${f.y / 2.9}%;rotate:${f.a.toFixed(1)}deg;animation-duration:${f.h ? 11 : 8}s;animation-delay:${(f.h ? 5 + (6 - f.i) * .1 : 2.5 + f.i * .1).toFixed(1)}s"></i>`).join('')}</div>`);
    setTimeout(() => { $('#s-title').classList.add('in'); g.classList.add('in'); }, 60);
  }
  // con mắt nhìn theo chuột; màn cảm ứng thì tự liếc, chạm vào đâu nhìn về đó một lúc
  function look(x, y) {
    const e = $('#s-title .eye'); if (!e) return; const r = e.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, d = Math.hypot(dx, dy) || 1, k = d / (d + 90);
    e.classList.remove('idle'); e.firstChild.style.transform = `translate(${(dx / d * k * 30).toFixed(1)}%,${(dy / d * k * 32).toFixed(1)}%)`;
  }
  const lookAway = () => { const e = $('#s-title .eye'); if (e) { e.classList.add('idle'); e.firstChild.style.transform = ''; } };
  { let xy = null, back = 0;
    addEventListener('pointermove', e => { if (scr !== 'title' || e.pointerType === 'touch') return; if (!xy) requestAnimationFrame(() => { look(...xy); xy = null; }); xy = [e.clientX, e.clientY]; });
    addEventListener('pointerdown', e => { if (scr !== 'title' || e.pointerType !== 'touch') return; look(e.clientX, e.clientY); clearTimeout(back); back = setTimeout(lookAway, 1600); });
    document.documentElement.addEventListener('mouseleave', lookAway); }
  /* góc trên trái trang bìa: chưa đăng nhập là nút, đăng nhập rồi là ảnh thẻ và tên */
  const badge0 = () => Art.face(FACES[S().face] || FACES[0]);
  function drawAcc() {
    const a = $('#acc'), m = Store.mode, on = m === 'server' ? !!Store.user : m === 'claude' && Store.online && !!S().nick, name = S().nick || Store.user?.name || 'Tài khoản';
    a.hidden = !on && m !== 'server'; a.classList.toggle('on', on); a.innerHTML = on ? `${badge0()}<b>${esc(name)}</b>` : 'Đăng nhập';
    a.setAttribute('aria-label', on ? `Tài khoản: ${name}` : 'Đăng nhập'); a.onclick = () => { Sound.boot(); Sound.play('pick'); on ? account() : authDialog(); };
  }
  function account() {
    const s = S(), u = Store.user?.name;
    const b = dialog('Tài khoản', `<div class="acc">${badge0()}<div><h3>${esc(s.nick || u || 'Chưa có tên')}</h3>${u && u !== s.nick ? `<p>${esc(u)}</p>` : ''}</div><dl><div><dt>Điểm cốt truyện</dt><dd>${num(Store.story(s))}</dd></div><div><dt>Ca vô tận</dt><dd>${num(s.endless)}</dd></div><div><dt>Ca đôi</dt><dd>${num(s.duo)}</dd></div></dl></div>
      <div class="row"><button class="btn green" id="acE">Sửa thẻ</button>${Store.mode === 'server' ? '<button class="btn red" id="acO">Đăng xuất</button>' : ''}</div>`);
    b.querySelector('#acE').onclick = () => profile(landed); if ($('#acO')) $('#acO').onclick = async () => { $('#acO').disabled = true; try { await signOut(); close(); } catch (x) { $('#acO').disabled = false; } };
  }
  async function signOut() { await Store.logout(); show('title'); drawTitle(); }
  // vừa đăng nhập xong: ở trang bìa thì ở lại trang bìa, chưa có tên trên thẻ thì hỏi tên
  function landed() { if (scr === 'hub') hub(); else if (scr === 'title') S().nick ? drawTitle() : profile(landed); }
  function enter() { S().nick ? hub() : profile(hub); }

  /* ---------- tài khoản ---------- */
  function profile(next) {
    let face = S().face || 0;
    const b = dialog('Thẻ nhân viên', `<label>Tên trên thẻ<input id="nick" maxlength="16" autocomplete="off" value="${esc(S().nick || Store.user?.name || '')}"></label>
      <div class="faces" role="group" aria-label="Ảnh thẻ">${FACES.map((f, i) => `<button aria-pressed="${i === face}" aria-label="Ảnh ${i + 1}" data-i="${i}">${Art.face(f)}</button>`).join('')}</div>
      <p class="err" id="nErr" hidden></p><div><button class="btn red" id="nOk">Lưu thẻ</button></div>`);
    b.querySelectorAll('.faces button').forEach(x => x.onclick = () => { face = +x.dataset.i; b.querySelectorAll('.faces button').forEach(y => y.setAttribute('aria-pressed', y === x)); });
    const ok = () => {
      const n = $('#nick').value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) { $('#nErr').hidden = false; $('#nErr').textContent = 'Tên cần ít nhất 2 ký tự.'; return $('#nick').focus(); }
      Store.commit(s => { s.nick = n; s.face = face; }); close(); (next || hub)();
    };
    $('#nOk').onclick = ok; $('#nick').onkeydown = e => { if (e.key === 'Enter') ok(); };
  }
  // Google không cho đăng nhập trong trình duyệt nhúng của Messenger, Zalo..., nên chỗ đó chỉ chỉ đường
  const inApp = /FBAN|FBAV|FB_IAB|Messenger|Instagram|Zalo|TikTok|musical_ly|BytedanceWebview|Line\//i.test(navigator.userAgent);
  const gBtn = () => !Store.google ? '' : `${inApp ? '<p class="gNote">Mở bằng Safari hoặc Chrome để đăng nhập Google.</p>' : `<button type="button" class="gbtn" id="aG"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>Tiếp tục với Google</button>`}<p class="gOr"><span>hoặc</span></p>`;
  // sau khi điền email, tên, mật khẩu: nhập mã trong email, đúng mã thì tài khoản mới được tạo
  function codeDialog(f) {
    const fail = x => { $('#mErr').hidden = false; $('#mErr').textContent = x.message; }, back = m => authDialog(m, 'register', f);
    dialog('Nhập mã', `<form id="mc" style="display:grid;gap:14px"><p>Mã đã gửi tới <b>${esc(f.mail)}</b></p><label>Mã xác nhận<input id="mCode" class="code1" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required></label>
      <p class="err" id="mErr" hidden></p><div class="row"><button class="btn red">Tạo tài khoản</button><button type="button" class="link" id="mAgain" disabled></button><button type="button" class="link" id="mBack">Quay lại</button></div></form>`);
    const box = $('#mc'), here = () => box.isConnected && $('#dlg').open; let left = 60, busy = 0; $('#mCode').focus(); $('#mBack').onclick = () => back();
    const tick2 = () => { const b = $('#mAgain'); if (!here()) return clearInterval(wait); if (busy) return; b.disabled = left > 0; b.textContent = left > 0 ? `Gửi lại (${left})` : 'Gửi lại mã'; if (left > 0) left--; }, wait = setInterval(tick2, 1000); tick2();
    $('#mAgain').onclick = async () => { busy = 1; $('#mAgain').disabled = true; try { await Store.askCode(f.mail, f.name, f.pass); left = 60; if (here()) $('#mErr').hidden = true; } catch (x) { if (here()) fail(x); } busy = 0; tick2(); };
    box.onsubmit = async e => {
      e.preventDefault(); const b = $('#mc .btn'), v = $('#mCode').value.replace(/\D/g, ''); if (v.length < 6) return fail({ message: 'Mã có ít nhất 6 chữ số.' }); b.disabled = true;
      try { await Store.proveCode(f.mail, v); } catch (x) { if (here()) { fail(x); b.disabled = false; $('#mCode').select(); } return; }
      try { await Store.signup(f.name, f.pass); close(); landed(); } catch (x) { if (here()) back(x.message); }
    };
  }
  function authDialog(err = '', kind = 'login', f = {}) {
    const bad = m => { $('#aErr').hidden = false; $('#aErr').textContent = m; };
    const draw = () => {
      const reg = kind === 'register', mail = reg && Store.mail, go = mail ? 'Gửi mã' : reg ? 'Tạo tài khoản' : 'Đăng nhập';
      const b = dialog(reg ? 'Tạo tài khoản' : 'Đăng nhập', `<div class="tabs" role="tablist"><button role="tab" aria-selected="${!reg}" data-k="login">Đăng nhập</button><button role="tab" aria-selected="${reg}" data-k="register">Tạo tài khoản</button></div>
        ${reg ? '' : gBtn()}<form id="af" style="display:grid;gap:14px">${mail ? `<label>Email<input id="aMail" type="email" autocomplete="email" maxlength="120" required value="${esc(f.mail || '')}"></label>` : ''}<label><span>Tên đăng nhập${reg ? '<i>3-20 ký tự, không dấu</i>' : ''}</span><input id="aName" name="username" autocomplete="username" maxlength="20" required value="${esc(f.name || '')}"></label>
        <label><span>Mật khẩu${reg ? '<i>Từ 8 ký tự</i>' : ''}</span><input id="aPass" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" minlength="8" maxlength="100" required value="${esc(f.pass || '')}"></label>
        <p class="err" id="aErr" hidden></p><div><button class="btn red">${go}</button></div></form>`);
      b.querySelectorAll('[data-k]').forEach(t => t.onclick = () => { kind = t.dataset.k; err = ''; f = {}; draw(); }); if (err) bad(err);
      if ($('#aG')) $('#aG').onclick = async () => { const g = $('#aG'); g.disabled = true; try { await Store.goGoogle(); } catch (x) { g.disabled = false; bad(x.message); } };
      $('#af').onsubmit = async e => {
        e.preventDefault(); const box = $('#af'), btn = $('#af .btn'), name = $('#aName').value.trim(), pass = $('#aPass').value; btn.disabled = true; if (mail) btn.textContent = 'Đang gửi…';
        try {
          if (mail) { const n = { mail: $('#aMail').value.trim(), name, pass }, sent = await Store.askCode(n.mail, name, pass); if (sent) { if (box.isConnected && $('#dlg').open) codeDialog(n); return; } await Store.signup(name, pass); }
          else await Store.auth(kind, name, pass);
          close(); landed();
        } catch (x) { if (!box.isConnected) return; bad(x.message); btn.disabled = false; btn.textContent = go; }
      };
    };
    draw();
    const was = Store.google; Store.ready?.then(() => Store.google !== was && kind === 'login' && $('#af') && !$('#aName').value && !$('#aPass').value && draw()); // câu trả lời "có bật Google không" về sau khi hộp thoại đã mở
  }
  addEventListener('pageshow', e => { if (e.persisted && $('#aG')) $('#aG').disabled = false; }); // bấm quay lại từ trang Google

  /* ---------- bảng chấm công ----------
     Một màn vừa khung ngang: trên là thẻ và ví, giữa là đêm đang chọn, dưới là dãy ô các đêm, bên phải là các lối đi khác. */
  let tonight = 0;
  function hub() {
    Story.named?.(S().nick); show('hub'); const s = S(), open = n => n === 1 || !!s.nights[n - 1], all = MORE;
    const next = NIGHTS.findIndex((_, i) => !s.nights[i + 1]) + 1, rank = s.nights[MORE] ? 'Quản lý bến' : s.nights[12] ? 'Trưởng ca đêm' : s.nights[LAST] ? 'Qua thử việc' : 'Đang thử việc';
    if (!tonight || !open(tonight) || tonight > all) tonight = Math.min(all, next || all);
    const go = (a, t, more = '', off) => `<button data-a="${a}" ${off ? 'disabled' : ''}>${t}${more ? `<span>${more}</span>` : ''}</button>`;
    const pickNight = () => {
      const n = tonight, r = s.nights[n];
      $('#tonight').innerHTML = `<p class="nth">Đêm ${n}</p><h1>${NIGHTS[n - 1].title}</h1>${facts(n)}<div class="row"><button class="btn red" data-a="go">${r ? 'Trực lại' : 'Vào ca'}</button>${r ? `<p class="grade" aria-label="Hạng ${r.grade}"><i>${r.grade}</i>${num(r.pts)} điểm</p>` : ''}</div>`;
      document.querySelectorAll('#s-hub [data-n]').forEach(b => { b.setAttribute('aria-pressed', +b.dataset.n === n); if (+b.dataset.n === n) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - (b.parentElement.clientWidth - b.offsetWidth) / 2; });
    };
    $('#s-hub').innerHTML = `<div class="hub">
      <header><button class="who" data-a="profile">${Art.face(FACES[s.face] || FACES[0])}<b>${esc(s.nick || 'Chưa có tên')}</b><span>${rank}</span></button>
        <button class="purse" data-a="shop" aria-label="Tạp hoá, ví còn ${Shift.currency(s.wallet)}">${ico(I.cash)}${Shift.currency(s.wallet)}</button>
        <button class="ico" data-a="settings" aria-label="Cài đặt">${ico(I.gear)}</button><button class="ico" data-a="title" aria-label="Ra trang bìa">${ico(I.x)}</button></header>
      <section id="tonight"></section>
      <nav aria-label="Các mục khác">${go('shop', 'Tạp hoá')}${go('endless', 'Ca vô tận', s.nights[3] ? s.endless ? num(s.endless) : '' : 'sau đêm 3', !s.nights[3])}${go('duo', 'Ca đôi', s.duo ? num(s.duo) : '')}${go('board', 'Xếp hạng')}${go('book', 'Sổ tay')}</nav>
      <div class="days" style="--n:${all}">${NIGHTS.slice(0, all).map((_, i) => { const k = i + 1, r = s.nights[k]; return `<button data-n="${k}" class="${k > LAST ? 'late' : ''}" ${open(k) ? '' : 'disabled'} aria-label="Đêm ${k}${r ? ', hạng ' + r.grade : ''}"><b>${k}</b>${r ? `<i>${r.grade}</i>` : ''}</button>`; }).join('')}</div>
      ${Store.error ? `<p class="err">${esc(Store.error)}</p>` : ''}</div>`;
    pickNight();
    $('#s-hub').onclick = e => {
      const t = e.target.closest('button'); if (!t) return; Sound.boot(); Sound.play('click');
      if (t.dataset.n) { tonight = +t.dataset.n; return pickNight(); }
      ({ go: () => startNight(tonight), profile: () => profile(hub), settings, title: () => { show('title'); drawTitle(); }, endless: startEndless, duo: duoOpen, board: () => board('story'), book: () => notebook('book'), shop })[t.dataset.a]?.();
    };
  }
  /* tạp hoá: chạm một lần để xem, chạm lần nữa để mua */
  function shop() {
    let sel = '';
    const draw = () => {
      const s = S(), money = Store.purse(s);
      const b = dialog('Tạp hoá', `<p>Chọn một món rồi bấm lần nữa để mua. Vật dụng dành cho ca trực một mình.</p><div class="goods">${Shop.LIST.map(x => {
        const n = Shop.left(s, x.id), full = n >= x.max, poor = money < x.price, on = sel === x.id;
        return `<button data-buy="${x.id}" class="${full ? 'own' : poor ? 'poor' : ''}" aria-pressed="${on}">${Shop.icon(x.id)}<b>${x.name}${x.max > 1 && n ? ` ×${n}` : ''}</b><span>${x.use}</span><em>${full ? x.max > 1 ? 'Đã đủ' : 'Đã có' : on ? poor ? 'Không đủ tiền' : `Mua ${Shift.currency(x.price)}` : Shift.currency(x.price)}</em></button>`;
      }).join('')}</div>`, 'shop');
      $('#dlgT').innerHTML = `Tạp hoá <span class="purse">${ico(I.cash)}${Shift.currency(money)}</span>`;
      b.querySelectorAll('[data-buy]').forEach(e => e.onclick = () => {
        const id = e.dataset.buy; if (e.classList.contains('own')) return;
        if (sel !== id) { sel = id; Sound.play('click'); } else if (Shop.buy(id)) { sel = ''; Sound.play('batt'); if (scr === 'hub') hub(); } else return Sound.play('bad');
        draw(); $(`#dlg [data-buy=${id}]`)?.focus();
      });
    };
    draw();
  }
  /* sổ tay: cách chơi, cẩm nang, các kết thúc, nhật ký ca trực */
  function notebook(tab) {
    const T = { how: ['Cách chơi', how], book: ['Cẩm nang', book], ends: ['Kết thúc', ends], hist: ['Nhật ký', hist] };
    const b = dialog('Sổ tay', `<div class="tabs" role="tablist">${Object.entries(T).map(([k, [t]]) => `<button role="tab" aria-selected="${k === tab}" data-k="${k}">${t}</button>`).join('')}</div>${T[tab][1]()}`);
    b.querySelectorAll('[data-k]').forEach(t => t.onclick = () => { Sound.play('paper'); notebook(t.dataset.k); });
  }
  const how = () => `${Guide.basic()}${D() ? Guide.keys() + Guide.touch() : ''}<h2>Hai người</h2>${Guide.duo(SEATS())}`;
  async function board(kind) {
    const L = { story: 'Cốt truyện', endless: 'Ca vô tận', duo: 'Ca đôi' };
    const tabs = `<div class="tabs" role="tablist">${Object.entries(L).map(([k, t]) => `<button role="tab" aria-selected="${k === kind}" data-k="${k}">${t}</button>`).join('')}</div>`;
    const b = dialog('Bảng xếp hạng', tabs + '<p id="lbW">Đang tải…</p>');
    const bind = () => b.querySelectorAll('[data-k]').forEach(t => t.onclick = () => board(t.dataset.k)); bind();
    let rows, fail; const my = ++board.n;
    try { rows = await Promise.race([Store.top(kind), wait(10000).then(() => { throw 0; })]); } catch { fail = 1; }
    if (my !== board.n || !$('#dlg').open) return;
    b.innerHTML = tabs + (fail ? '<p class="err">Chưa tải được. Thử lại sau.</p>' : rows.length ? `<ol class="lb">${rows.map((r, i) => `<li class="${r.me ? 'me' : ''}"><span>${i + 1}</span>${Art.face(FACES[r.face] || FACES[0])}<b>${esc(r.nick)}<small>${kind === 'story' ? `${+r.nights || 0} đêm, ${+r.endings || 0} kết thúc` : kind === 'duo' ? `trực cùng ${esc(String(r.mate || 'đồng nghiệp').slice(0, 16))}` : `chuỗi dài nhất ${+r.streak || 0}`}</small></b><span>${num(r[kind])}</span></li>`).join('')}</ol>` : '<p>Chưa có ai.</p>');
    bind();
  }
  board.n = 0;
  const page = (p, h = 'h2') => `<${h}>${p.t}</${h}><small>Ghi chép sau ca · ${p.from}</small><ul>${p.b.map(x => `<li>${x}</li>`).join('')}</ul><p class="quote">“${p.say}”</p><button class="link" data-copy="${esc(p.say)}">Sao chép lời nhắn</button>`;
  document.addEventListener('click', async e => { const b = e.target.closest('[data-copy]'); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Đã sao chép'; } catch { b.textContent = 'Chưa sao chép được. Hãy chọn và sao chép đoạn chữ trên.'; } });
  function book() {
    const got = BOOK.map((p, i) => S().book.includes(i + 1) ? p : null), all = got.filter(Boolean);
    const txt = 'CẨM NANG TÌM VIỆC\n\n' + all.map(p => `${p.t}\n${p.b.map(x => '- ' + x).join('\n')}\nCâu mẫu: ${p.say}`).join('\n\n');
    return `${all.length ? `<div><button class="btn red" data-copy="${esc(txt)}">Sao chép ${all.length} trang</button></div>` : ''}
      ${got.map((p, i) => p ? `<article class="page">${page(p, 'h3')}</article>` : `<p>Trang ${i + 1} · Hoàn thành đêm ${i + 1} để đọc</p>`).join('')}
      <p class="small">Theo Bộ luật Lao động 2019, chỉ để tham khảo.</p>`;
  }
  function ends() { return `<div class="ends">${Object.entries(ENDINGS).map(([k, v]) => S().endings.includes(k) ? `<div><h3>${v.t}</h3><p>${v.hint}</p></div>` : `<div class="no"><h3>Chưa tìm ra</h3><p>Gợi ý: ${v.hint}</p></div>`).join('')}</div>`; }
  function hist() { const h = S().history; return h.length ? `<ul class="tally">${h.map(x => `<li><span>${x.night ? 'Đêm ' + x.night : 'Ca vô tận'}${x.duo ? ' với ' + esc(x.duo) : ''}, ${new Date(x.at).toLocaleString('vi-VN', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</span><b>${x.fail ? '' : num(x.pts) + ' điểm, '}${x.fail ? 'trượt, ' : ''}đúng ${x.ok}/${x.total}${x.bonus ? `, thưởng ${Shift.currency(x.bonus)}` : ''}</b></li>`).join('')}</ul>` : '<p>Sau ca đầu tiên, kết quả sẽ được ghi ở đây.</p>'; }
  const soundRows = () => `<label class="sw">Âm thanh<input type="checkbox" id="setSnd" ${set.sound ? 'checked' : ''}></label><label class="sw">Nhạc nền<input type="checkbox" id="setMus" ${set.music ? 'checked' : ''}></label><label class="sw">Độ nhạy<input type="range" id="setLook" min=".4" max="2" step=".1" value="${set.look}"></label>`;
  const bindSound = b => { b.onchange = () => { set.sound = $('#setSnd').checked; set.music = $('#setMus').checked; set.look = +$('#setLook').value || 1; Sound.music(set.music); Store.LS.set('set', set); Sound.boot(); Sound.set(set.sound); sndBtn(); if (scr === 'title') lurk(); }; };
  function settings() {
    const acc = Store.mode === 'server';
    const b = dialog('Cài đặt', `${soundRows()}${acc ? `<button class="sw" id="setAcc">Tài khoản<span>${Store.user ? 'Đăng xuất' : 'Đăng nhập'}</span></button>` : ''}`, 'slim');
    bindSound(b);
    if (acc) $('#setAcc').onclick = async () => { if (!Store.user) return authDialog(); $('#setAcc').disabled = true; try { await signOut(); close(); } catch { if ($('#setAcc')) $('#setAcc').disabled = false; } };
  }
  const sndBtn = () => { { const b = $('#tSound'); b.innerHTML = ico('<path d="M4 9v6h4l5 4V5L8 9Z" fill="currentColor"/>' + (set.sound ? '<path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' : '<path d="M17 9.500l5 5M22 9.500l-5 5"/>')); b.setAttribute('aria-label', set.sound ? 'Tắt âm thanh' : 'Bật âm thanh'); } };
  $('#bExit').innerHTML = ico(I.pause);
  $('#tSound').onclick = () => { set.sound = !set.sound; Store.LS.set('set', set); Sound.boot(); Sound.set(set.sound); sndBtn(); };

  /* ---------- mở màn ---------- */
  function cut(html) { show('cut'); if (!$('#cutArt').firstChild) $('#cutArt').innerHTML = Art.title(); $('#cutB').innerHTML = html; return new Promise(r => { $('#s-cut').onclick = e => { const b = e.target.closest('[data-go]'); if (b) { Sound.play('click'); r(b.dataset.go); } }; }); }
  async function startNight(k, o) { // o: thông tin ca đôi
    Story.named?.(o?.host || S().nick); const n = NIGHTS[k - 1], me = {}, P = play;
    await cut(`${o ? '' : backBtn('data-go="0"', 'Về bảng chấm công')}<p class="nth">Đêm ${k}</p><h2>${n.title}</h2>${n.intro.map((t, i) => `<p class="ln" style="animation-delay:${i * .9}s">${t}</p>`).join('')}${facts(k, !!o)}<div class="row"><button class="btn red" data-go="1">Tiếp tục</button></div>`).then(v => { if (v === '0') { hub(); throw 0; } }).catch(() => me.out = 1);
    if (me.out || play !== P) return;
    if (n.tape) { Sound.play('click'); await cut(`<div class="tape">${Art.item('tape')}</div><h2>Cuốn băng của chị Thu</h2>${n.tape.map((t, i) => `<p class="ln hand" style="animation-delay:${i * .9}s">${t}</p>`).join('')}<div><button class="btn red" data-go="1">Tắt máy</button></div>`); }
    const open3 = f => { if (o) enterDuo({ mode: 'story', night: k, f, ...o }); else begin({ mode: 'story', night: k, f }); };
    if (!n.sms) return open3({}); // ca khuya: không còn ai nhắn tin nữa
    const m = n.sms, f = {}, ph = (more) => `<div class="phone"><header><span>${m.from}</span><span>22:0${k}</span></header><p class="bub in">${m.t}</p>${more}</div>`;
    const a = m.ch[+await cut(ph(m.ch.map((c, i) => `<button class="opt" data-go="${i}">${c.t}</button>`).join('')))];
    if (a.truth) f.truth = 1; if (a.lie) f.lie = 1;
    await cut(ph(`${a.truth || a.lie || !/^Không/.test(a.t) ? `<p class="bub out">${a.t}</p>` : ''}<p class="bub in ln">${a.r}</p><button class="btn red" data-go="1">Mở cửa quầy</button>`));
    if (play !== P) return; open3(f);
  }
  async function startEndless() {
    const w = Story.week(); let ns = [], fail;
    cut('<h2>Ca vô tận</h2><p class="ln">Đang tải…</p>');
    try { ns = await Promise.race([Store.notes(w), wait(8000).then(() => { throw 0; })]); } catch { fail = 1; }
    ns = ns.filter(n => !n.me); const show2 = [];
    for (const s of Object.keys(SIGNS).sort(() => Math.random() - .5)) { const c = ns.filter(n => n.sign === s); if (c.length && show2.length < 3) show2.push(c[Math.floor(Math.random() * c.length)]); }
    const v = await cut(`${backBtn('data-go="0"', 'Về bảng chấm công')}<h2>Ca vô tận</h2><p class="ln">Hôm nay là ngày ${Story.DATE}. Càng khuya, khách càng ít kiên nhẫn. Khi bạn quên điều cuối cùng, ca trực sẽ kết thúc.</p><p class="ln">Tuần này, hãy để ý những vị khách ${Object.values(SIGNS).join(', ')}.</p>
      ${show2.length ? `<p class="ln">Người trực trước để lại mấy lời. Đừng vội tin hết.</p>${show2.map(noteHtml).join('')}` : ''}
      <div class="row"><button class="btn red" data-go="1">Vào ca</button></div>`);
    if (v === '0') return hub();
    begin({ mode: 'endless', night: 0, f: {}, notes: show2, votes: {}, seen: [], week: w });
  }
  const noteHtml = n => `<div class="note">“Khách ${SIGNS[n.sign]} thì ${ACTS[n.act]}.”<small>${esc(n.nick)} · Giúp đúng ${n.saved} lượt, chỉ sai ${n.hurt} lượt.</small></div>`;

  function begin(o) {
    const power = Shift.power(o.night, o.duo, S()), mem = Shift.mind(o.night, o.duo, S());
    run = { i: 0, mem, max: mem, slips: [], pts: 0, streak: 0, best: 0, ok: 0, total: 0, batt: power, full: power, shift: Shift.start(o.night, o.duo, S()), pq: 0, seenR: [], marked: [], lost: 0, ...o };
    open();
  }
  function resume(r) { if (r.duo) return rejoin(r); run = r; open(); }
  const full = r => r?.max || 5; // bản lưu cũ chưa có max: luôn năm ký ức
  const keep = () => { if (run && (run.mem || !run.done)) Store.LS.set('run', run.done ? { ...run, i: run.i + 1, cur: null, done: 0 } : run); }; // khách đã xử lý xong thì lần sau vào thẳng khách kế tiếp
  function open() {
    Shift.resume(run); Shift.enter(run); Story.named?.(run.host || S().nick);
    show('game'); if (!$('#sceneBox').firstChild) { $('#sceneBox').innerHTML = Art.scene(); wire(); }
    const st = $('#stage').classList; st.remove('here', 'lit', 'scare', 'dong', 'ringing', 'haunted', 'fiend', 'born', 'heal'); unpeek(); st.add('shut');
    const last = ['CHƯA TỚI', 'CHƯA TỚI', 'TRỄ', 'TRỄ', 'ĐANG TỚI', 'ĐANG TỚI', 'VỀ NHÀ', 'TĂNG CA', 'ĐỢI KHÁCH', 'HẾT CHỖ', 'MẤT TÍN HIỆU', 'QUAY LẠI', 'ĐÓN KHÁCH', 'TRỜI TẠNH', 'CHỜ VÉ', 'TẮT LOA', 'NGỪNG BÁN', 'QUAY LẠI', 'CÒN 2 GHẾ', 'RỜI BẾN'];
    $('#lastBus').textContent = run.mode === 'story' ? last[run.night - 1] : 'KHÔNG CÓ';
    $('#shutT').textContent = run.mode === 'story' ? 'ĐÊM ' + run.night : 'CA VÔ TẬN'; $('#shutS').textContent = 'Đồ không ai nhận thuộc về quầy';
    D()?.open({ title: $('#shutT').textContent, sub: $('#shutS').textContent, board: $('#lastBus').textContent, look: FACES[S().face] || FACES[0], seed: (run.seed || 0) + run.night * 131 + 17, hard: run.night !== 1, fast: Shop.has('shoes'), cat: !run.duo && Shop.has('cat') });
    if (run.duo) D()?.mate(FACES[Duo.mate?.face] || FACES[0], Duo.mate?.nick || 'Đồng nghiệp'); $('#s-game').classList.remove('reading', 'radio'); hint('');
    sndBtn(); takeSeat(seatOf(run.i), 1); rules(); hud(); blankDesk(); say('', ''); const t = ++token;
    setTimeout(() => { if (t !== token) return; Sound.play('shutter'); st.remove('shut'); setTimeout(() => t === token && step(), 900); }, 700); haunt(t);
  }
  function blankDesk() { $('#tools').innerHTML = $('#docs').innerHTML = $('#acts').innerHTML = ''; D()?.papers(null); D()?.hook(false); }

  /* ---------- HUD, nội quy ---------- */
  const Q = () => Shift.queue(run);
  function hud() {
    Shift.hud(run);
    const n = run.mode === 'story' ? Q().length : 0, ev = n ? Q()[run.i] : null;
    const mins = n ? Math.round(22 * 60 + Math.min(run.i, n - 1) / Math.max(1, n - 1) * 257) : 22 * 60 + run.i * 7;
    const time = ev?.time || pad(Math.floor(mins / 60) % 24) + ':' + pad(mins % 60), [h, m] = time.split(':').map(Number);
    $('#hNight').textContent = n ? 'Đêm ' + run.night : 'Ca vô tận'; $('#hTime').textContent = time;
    $('#hh').setAttribute('transform', `rotate(${h % 12 * 30 + m / 2})`); $('#mm').setAttribute('transform', `rotate(${m * 6})`); D()?.clock(h, m);
    $('#hMem').innerHTML = MEM5.slice(0, full(run)).map((t, i) => `<i class="${i < run.mem ? '' : 'off'}" title="${t}"></i>`).join(''); $('#hMem').setAttribute('aria-label', `Còn ${run.mem} trên ${full(run)} ký ức`);
    const cells = Math.max(run.batt, run.full || Shift.power(run.night, run.duo, S())); $('#hBatt').innerHTML = Array.from({ length: Math.min(cells, 11) }, (_, i) => `<i class="${i < run.batt ? '' : 'off'}"></i>`).join(''); $('#hBatt').setAttribute('aria-label', `Pin đèn còn ${run.batt} lần`);
    if (run.mode === 'endless') { $('#hCash').textContent = num(run.pts); $('#hCash').classList.remove('met'); }
    $('#dimmer').style.opacity = .55 + (full(run) - run.mem) / full(run) * .55; Sound.fear(form === 2 && cur && isGhost(cur) && !busy ? 1 : (full(run) - run.mem) / full(run));
  }
  const activeRules = () => run.mode === 'story' ? NIGHTS[run.night - 1].rules : ['p1', 'p2', 2, 5, 7, 8, 9];
  function rules() {
    const st = run.mode === 'story' && NIGHTS[run.night - 1].strike, date = run.mode === 'story' ? NIGHTS[run.night - 1].date : Story.DATE;
    const html = `<h2>Nội quy quầy</h2><p class="small">Ngày ${date} tháng 11</p><ol>${activeRules().map(k => {
      const r = RULES[k]; if (r.print) return `<li class="rule print"><b>In</b><span>${r.t}</span></li>`;
      const cutd = run.mode === 'story' && struck().includes(k), his = cutd && !S().struck.includes(k), seen = run.seenR.includes(k);
      return `<li class="rule ${cutd ? 'cut' : ''} ${seen ? (r.fake ? 'float' : 'press') : ''}"><b>${r.n}</b><span style="font-family:'${r.font}',cursive">${r.t}</span><small>${r.by === 'không ký tên' ? r.by : 'ký: ' + r.by}</small>${seen ? `<em>${r.fake ? 'Mực nổi trên mặt giấy. Lật ra sau, không có vết hằn.' : 'Nét bút hằn rõ sang tận mặt sau.'}</em>` : ''}${st ? `<div class="rb">${seen ? '' : `<button data-soi="${k}" ${run.batt ? '' : 'disabled'}>Soi chữ (1 pin)</button>`}<button data-cut="${k}" ${his ? 'disabled' : ''}>${his ? 'Đồng nghiệp đã gạch' : cutd ? 'Khôi phục' : 'Gạch bỏ'}</button></div>` : ''}</li>`;
    }).join('')}</ol>${run.mode === 'endless' ? `<h3>Lời người trước để lại</h3>${run.notes.length ? run.notes.map(n => `<li class="rule"><b>?</b><span style="font-family:var(--pen)">Khách ${SIGNS[n.sign]} thì ${ACTS[n.act]}.</span><small>${esc(n.nick)}: cứu ${n.saved}, hại ${n.hurt}</small></li>`).join('') : '<p class="small">Chưa có.</p>'}` : ''}<p class="small">${run.night === 20 ? 'Đọc kỹ những dòng cuối trước khi đưa tay về phía chuông.' : run.night === 11 ? 'Đêm nay, nhớ kiểm cả tay lẫn mắt trước khi kết luận.' : run.night === 7 ? 'Chỉ còn một dòng. Bạn vẫn nhớ những dòng đã mất chứ?' : 'Xét dấu hiệu phải bấm chuông trước, rồi mới so phiếu.'}</p>${run.duo ? '<h3>Ca đôi</h3><p class="small">Tin nhắn lúc 02:17 là giả. Đồng nghiệp gõ tường ba tiếng. Nếu chỉ nghe hai tiếng, đừng gõ lại.</p>' : ''}<button class="link" data-how>Cách chơi</button>`;
    $('#rulesPane').innerHTML = html; if ($('#dlg').open && $('#dlgB').classList.contains('papery')) { $('#dlgB').innerHTML = `<div class="sheet" style="padding:8px 0">${html}</div>`; }
  }
  document.addEventListener('click', e => {
    if (!run || scr !== 'game') return; if (e.target.closest('[data-how]')) return howTo(); const b = e.target.closest('[data-soi],[data-cut]'); if (!b) return;
    const k = +(b.dataset.soi || b.dataset.cut);
    if (b.dataset.soi && run.batt > 0) { run.batt--; run.seenR.push(k); Sound.play('click'); }
    if (b.dataset.cut) { Sound.play('paper'); const on = S().struck.includes(k); Store.commit(s => { s.struck = on ? s.struck.filter(x => x !== k) : [...s.struck, k]; }); run.marked = on ? run.marked.filter(x => x !== k) : [...run.marked, k]; if (run.duo) Duo.set({ struck: S().struck, marked: run.marked }); }
    keep(); hud(); rules(); toolState();
  });

  /* ---------- lời thoại ----------
     Trong cảnh 3D lời nói tự tan như phụ đề. Chạm vào khách thì nghe lại. */
  let hushT = 0;
  const hush = () => { if (!$('#acts .opt')) $('#speech').classList.add('quiet'); };
  function say(name, text) {
    clearTimeout(hushT); $('#speech').classList.remove('quiet'); $('#spkr').textContent = name; const el = $('#say'); if (typing) typing.stop(); el.textContent = ''; D()?.talk(!!text && name !== 'Camera số 2');
    return new Promise(res => {
      let i = 0; const fast = matchMedia('(prefers-reduced-motion:reduce)').matches;
      const fin = () => { clearInterval(t); el.textContent = text; typing = null; D()?.talk(false); if (D()) hushT = setTimeout(hush, 5500); res(); };
      const t = setInterval(() => { i += 2; el.textContent = text.slice(0, i); if (i % 8 === 0) Sound.play('type'); if (i >= text.length) fin(); }, 28);
      typing = { stop: fin }; if (fast || !text) fin();
    });
  }
  $('#speech').onclick = () => typing?.stop();
  let hintT = 0;
  function hint(t) { const e = $('#hint'); clearTimeout(hintT); if (!e) { if (t) flash(t); return; } e.textContent = t; if (t) hintT = setTimeout(() => e.textContent = '', 4500); }
  function flash(t) { $('#flash').innerHTML = `<span>${esc(t)}</span>`; }

  /* ---------- nguyên hình ---------- */
  const isGhost = c => c && (c.noShadow || c.fingers > 5 || c.glow);
  const unpeek = () => { peeks.forEach(clearTimeout); peeks = []; };
  const after = (ms, f) => peeks.push(setTimeout(f, ms));
  async function armGhost(c) {
    const im = $('#fiend'); im.removeAttribute('href'); if (!isGhost(c) && !c.face) return;
    const u = await Ghost.load(Ghost.kind(c)); if (cur !== c || !u) return; im.setAttribute('href', u);
    if (c.face && seat !== 'back') { form = 2; $('#stage').classList.add('fiend', 'born'); Sound.play('breath'); }
  }
  // ca đôi: mỗi chỗ ngồi chỉ thấy loại dấu hiệu của mình
  const sees = c => isGhost(c) && (seat === 'all' || (seat === 'back' ? c.noShadow : c.glow || c.fingers > 5));
  // bước 1: vẫn là người đó, nhưng mắt rỗng và miệng rách dần
  function corrupt() {
    if (form || busy || !sees(cur) || calm()) return; form = 1; D()?.form(1); Sound.play('crack');
    $('#who').innerHTML = `<g class="twitch">${Art.bust({ ...cur.look, mouth: 'wide', brow: 'mad', hollow: 1, tears: 0, fingers: cur.fingers })}</g>`;
  }
  // bước 2: hoá quỷ hẳn, và nó chỉ đợi thêm sáu giây
  function turn(quick) {
    if (form === 2 || !isGhost(cur) || !$('#fiend').hasAttribute('href')) return; form = 2; D()?.form(2); const st = $('#stage').classList, c = cur;
    if (quick) return st.add('fiend');
    Sound.play('turn'); Sound.fear(1); [[0, 1], [90, 0], [190, 1], [270, 0], [420, 1], [480, 0], [620, 1]].forEach(([ms, on]) => after(ms, () => st.toggle('fiend', !!on)));
    after(620, () => { $('#hands').innerHTML = Art.hands({ ...c.look, skin: 'z', color: 'ink', fingers: c.fingers }); flash('Nó đang áp sát. Quyết định ngay!'); });
    if (run.duo) Duo.set({ turned: run.i }); doom(c);
  }
  const tick = left => { const n = Math.ceil(left / 1000); if (left > 0 && n <= 5 && n !== tick.n) Sound.play('tick'); tick.n = n; };
  function doom(c) { // từ lúc nó hoá quỷ chỉ còn vài giây
    run.doomed = run.i; if (run.mode === 'endless') return run.hurry = 1;
    const T = run.duo ? 10000 : 6000, t = token; let left = T, at = performance.now(); $('#timer').hidden = false; $('#timer').classList.add('low'); clearInterval(clockT);
    clockT = setInterval(() => { const n = performance.now(); if (run?.duo ? Duo.on : !$('#dlg').open && !document.hidden) left -= n - at; at = n; $('#timer i').style.transform = `scaleX(${Math.max(0, left / T)})`; tick(left); if (left <= 0 && t === token) { clearInterval(clockT); timeUp(c); } }, 100);
  }
  const timeUp = c => { if (!run.duo) decide(c, 'late'); else if (Duo.host1) settle('late'); };
  let jumps = Math.floor(Math.random() * 3);
  async function jump(kind, near) { // near: bản 3D cho nó lao tới trước, tranh cận mặt hiện sau
    const u = await Ghost.load(kind); if (near && D()) { Sound.play('growl'); D().lunge(); await wait(720); } if (!u) return; const j = $('#jump'), i = j.firstElementChild; i.src = u; j.className = 'k' + jumps++ % 3; j.hidden = false; i.style.animation = 'none'; void i.offsetWidth; i.style.animation = '';
    Sound.play('scare'); try { navigator.vibrate?.([80, 40, 300]); } catch { } await wait(1150); j.hidden = true;
  }
  /* ---------- hù doạ ----------
     Lần nào bị hù cũng phải có lý do. Xử sai một con quỷ thì chính nó chưa rời bến (run.loose) và sẽ tìm bạn đúng một lần, theo một trong
     bảy kiểu (run.way): ba kiểu lúc bạn vào kho cho khách sau, bốn kiểu ở quầy khi khách sau vừa đi. Trượt đêm thì nó đến bắt.
     Kiểu nào lâu chưa gặp thì ra trước, nhớ qua các đêm. Ngoài sân mưa chỉ có bóng đứng nhìn sau khi đã sai ít nhất một lần. */
  const STORE = ['behind', 'shelf', 'hang'], DESK = ['dark', 'rise', 'rush', 'ring'];
  function fresh(list) { // kiểu lâu chưa gặp nhất, cùng hạng thì bốc ngẫu nhiên
    const log = Store.LS.get('boos') || [], age = k => { const i = log.lastIndexOf(k); return i < 0 ? -1 : i; }, k = list.map(k => [age(k), Math.random(), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
    Store.LS.set('boos', [...log.filter(x => x !== k), k]); return k;
  }
  function boo(kind) { return D()?.prowl(kind) || Promise.resolve(); }
  function strike(kind, x) { // trong kho; trả về true nếu nó ra tay
    if (!run || run.loose == null || run.loose >= run.i || run.way !== kind || !cur || busy || calm() || modal()) return false;
    if (!D()?.prowl(kind, x)) return false; run.loose = null; keep(); return true;
  }
  async function haunt(t) {
    $('#hauntI').setAttribute('href', await Ghost.load('drown')); let yard = performance.now() + 14000, deep = false;
    while (t === token && run) {
      await wait(250); if (t !== token || !run) return; const st = $('#stage').classList, g = $('#s-game').classList, was = deep; deep = g.contains('inStore');
      if (calm() || modal() || busy || st.contains('lit') || st.contains('shut') || g.contains('tasking')) continue;
      if (deep ? strike('behind') : was && strike('hang')) continue;
      if (!run.slips?.length || performance.now() < yard) continue;
      yard = performance.now() + 16000 + Math.random() * 16000; Sound.play('whisper'); st.add('haunted'); await wait(2300); st.remove('haunted');
    }
  }
  const specter = async kind => { const u = await Ghost.load(kind), i = document.createElement('img'); i.className = 'specter'; i.alt = ''; i.src = u; if (scr === 'result') $('#s-result').prepend(i); };

  /* ---------- khách ---------- */
  function person(look, o = {}, face) {
    D()?.guest(look, { ...o, face }); D()?.still(o.prop && o.prop !== 'lunch' ? o.prop : null);
    const p = { ...look, ...o }, st = $('#stage').classList; form = 0; st.remove('here', 'lit', 'scare', 'dong', 'fiend', 'born', 'heal'); unpeek(); clearTimeout(lamp);
    const kid = o.kid ? ' transform="translate(0,78) scale(.8)"' : '';
    $('#who').innerHTML = `<g class="walk"><g${kid}>${Art.bust(p)}</g></g>`; $('#hands').innerHTML = o.kid ? '' : `<g class="walk">${Art.hands(p)}</g>`; $('#shade').innerHTML = p.noShadow ? '' : `<g${kid}>${Art.silhouette(p)}</g>`; $('#prop').innerHTML = o.prop ? `<svg x="60" y="10" width="150" height="150" viewBox="0 0 120 120">${Art.ITEMS[o.prop][1]}</svg>` : '';
    void $('#stage').offsetWidth; st.add('here');
  }
  function empty(prop) { D()?.clear(); D()?.still(prop || null); cur = null; form = 0; unpeek(); $('#stage').classList.remove('here', 'lit', 'scare', 'dong', 'fiend', 'born', 'heal'); $('#who').innerHTML = $('#hands').innerHTML = $('#shade').innerHTML = ''; $('#prop').innerHTML = prop ? `<svg x="-150" y="-60" width="210" height="210" viewBox="0 0 120 120">${Art.ITEMS[prop][1]}</svg>` : ''; }
  function docs(tk, bk, o = {}) {
    D()?.papers({ tk: { ...tk, item: o.itemT || tk.item }, bk: { ...bk, item: o.itemB || bk.item }, red: o.red, pay: o.pay, shelf: !!cur });
    const row = (k, v, c = '', w = '') => `<dt>${k}</dt><dd class="${c}" ${run.duo ? `data-say="${esc(`${w}: ${k.toLowerCase()} ${v}`)}" tabindex="0" role="button"` : ''}>${esc(v)}</dd>`, It = Art.ITEMS;
    const doc = (cls, h, w, x, item, l) => `<div class="doc ${cls}"><h3>${h}</h3><dl>${row(l, x.no, 'no', w)}${row('Họ tên', x.name, '', w)}${row('Món đồ', item || It[x.item][0], '', w)}${row('Ngày gửi', `${x.date} tháng 11`, '', w)}</dl></div>`;
    const A = doc('stub', 'Phiếu nhận đồ', 'Phiếu ghi', tk, o.itemT, 'Số phiếu'), B = doc('book', 'Sổ quầy', 'Sổ ghi', bk, o.itemB, 'Số');
    const pay = o.pay ? ' Khách đẩy một xấp tiền qua quầy.' : '', shelf = `${Art.item(bk.item, o.red)}<span>${o.shelf || (o.red ? 'Món đồ trong kho buộc thẻ đỏ.' : 'Món đồ trong kho buộc thẻ trắng.')}`;
    $('#docs').innerHTML = seat === 'front' ? `${A}<div class="shelf tip"><span>${pay ? `<b>${pay}</b><br>` : ''}Bấm vào từng dòng để gửi qua bộ đàm. Nhờ người trong kho kiểm tra bóng khách trên camera.</span></div>` : seat === 'back' ? `${B}<div class="shelf">${shelf}</span></div>` : `${A}${B}<div class="shelf">${shelf}${pay}</span></div>`;
  }
  function toolState() { const l = $('#bLamp'); if (l) { l.disabled = !run.batt || busy; l.textContent = D() ? 'Soi' : `${seat === 'back' ? 'Phóng to' : 'Soi đèn'} (còn ${run.batt})`; } const g = $('#rGive'); if (g) g.disabled = !run?.duo || !run.batt; }
  function shine() {
    const z = seat === 'back' ? 'zoom' : 'lit', d = D(); if (!run || busy || !run.batt || !$('#bLamp') || $('#stage').classList.contains(z)) return;
    if (d && !d.canLamp()) return; d?.dropPapers(); shutRules();
    run.batt--; keep(); Sound.play(z === 'zoom' ? 'zoom' : 'lamp'); hud(); rules(); toolState();
    if (z === 'zoom') { const c = cur; $('#stage').classList.add('zoom'); frame(); Sound.play('radio'); say('Camera số 2', 'Hình đã rõ. Nhìn lên tường sau lưng khách.'); if (sees(c) && !calm()) { after(2600, corrupt); after(4200, () => !busy && turn()); } clearTimeout(lamp); lamp = setTimeout(() => { $('#stage').classList.remove('zoom'); frame(); if (cur === c && !busy) say('Camera số 2', 'Màn hình lại phủ đầy sọc nhiễu.'); }, 6500); return; }
    $('#torchG').setAttribute('transform', 'translate(60,30)'); $('#stage').classList.add('lit'); clearTimeout(lamp); if (sees(cur) && !calm()) { after(1300, corrupt); after(2900, () => !busy && turn()); } lamp = setTimeout(() => { $('#stage').classList.remove('lit'); Sound.play('click'); }, 6500);
  }

  /* Đồng hồ nhận khách tách khỏi đồng hồ hoá quỷ và việc chung.
     Mỗi lần chốt, cả hai dùng số mili giây còn lại trên máy chủ phòng. */
  let shiftTimer;
  function serviceClock(c) {
    clearInterval(shiftTimer);
    const r = run;
    if (!r.night || !r.shift.ms) return;
    let at = performance.now(), shown = Math.ceil(r.shift.ms / 1000);
    shiftTimer = setInterval(() => {
      if (r !== run || scr !== 'game' || c !== cur || busy) return clearInterval(shiftTimer);
      const now = performance.now(), elapsed = now - at; at = now;
      if (r.duo ? !Duo.on : document.hidden || modal() || $('#tour')) return;
      Shift.tick(r, elapsed);
      const sec = Math.ceil(r.shift.ms / 1000);
      if (sec !== shown) { shown = sec; Shift.hud(r); keep(); }
      if (!sec) {
        clearInterval(shiftTimer);
        if (!r.duo && Shift.lost(r)) return failed('time');
        if (c.extra) timeUp(c);
        else flash(Shift.passed(r) ? 'Quầy đã chốt doanh thu. Bạn vẫn phải ở lại đến 02:17.' : 'Hết giờ.');
      }
    }, 125);
  }
  // đưa nhầm món: khách lắc đầu, mất giờ. Ca đôi thì mất công đi lấy lại là đủ, vì đồng hồ theo máy chủ phòng.
  const SLIP = 8000;
  function wrongItem() {
    if (!run || busy) return; if (run.duo || Shop.has('gloves')) return hint('Nhầm món rồi. Xem lại số trong sổ.');
    if (run.mode === 'story') { if (run.shift.ms > 0) { Shift.tick(run, SLIP); Shift.hud(run); keep(); } } else run.fine = SLIP;
    hint('Nhầm món, mất 8 giây. Kiểm tra lại số trong sổ.');
  }
  function moreGuests() {
    blankDesk(); empty(); busy = false; $('#tools').onclick = null;
    say('Bảng chấm công', Shift.prompt(run));
    options([{ t: 'Nhận thêm khách' }, { t: 'Chốt sổ, chờ 02:17', end: true }], choice => {
      if (choice.end) run.shift.closeAt = run.i + 1;
      next();
    });
  }

  async function step() {
    clearInterval(shiftTimer); Shift.enter(run);
    pend = null; run.pq = 0; if (run.duo) takeSeat(run.mode === 'story' && !Q()[run.i] ? 'both' : seatOf(run.i));
    keep(); hud(); clearInterval(clockT); $('#timer').hidden = true; if (run.duo) rules();
    if (run.mode === 'story') {
      const e = Q()[run.i];
      if (Shift.lost(run)) return failed('time');
      if (!e) return finish();
      if (e.type === 'offer') return Shift.passed(run) && Shift.met(run) ? moreGuests() : next(); // chưa đủ chỉ tiêu thì khách cứ thế vào
      if (e.extra) {
        if (!run.cur) { run.cur = Shift.visitor(run, run.duo ? seeded(run.i) : Math.random); keep(); }
        return customer(run.cur);
      }
      return e.type === 'c' ? customer(e) : e.type === 'phone' ? phone(e) : e.type === 'final' ? final() : talk(e);
    }
    if (!run.cur) { run.cur = run.duo ? Story.gen(run.i, seeded(run.i), run.week) : Story.gen(run.i); if (run.i && run.i % 3 === 0) run.batt = Math.max(run.batt, Math.min(run.full || 4, run.batt + 1)); keep(); hud(); rules(); }
    customer(run.cur);
  }
  const next = () => {
    run.i++; run.cur = null; run.done = 0; const t = token;
    if (run.loose == null || run.i < run.loose + 2 || calm() || run.mode === 'story' && Shift.lost(run)) return step();
    run.loose = null; keep(); blankDesk(); empty(); say('', ''); boo(DESK.includes(run.way) ? run.way : fresh(DESK)).then(() => t === token && run && step());
  };
  // hết một lượt: chơi một mình thì đi tiếp, ca đôi thì đợi nhau, có khi còn việc trong quầy
  const advance = b => { if (!run) return; if (!run.duo) return next(); gate(1, b, () => choreDue(run.i) ? doChore() : next()); };

  async function customer(c) {
    const t = token; busy = false; cur = c; Sound.play('paper'); $('#s-game').classList.remove('asking');
    person(c.look, { fingers: c.fingers, noShadow: c.noShadow, glow: c.glow, tears: c.tears }, c.face);
    setTimeout(() => t === token && cur === c && Sound.play(c.face && seat !== 'back' ? 'drag' : 'steps'), 120); armGhost(c); docs(c.tk, c.bk, { red: c.red, pay: c.pay });
    $('#tools').innerHTML = `<button class="lamp" id="bLamp"></button><div class="qs">${(c.ask || []).map((q, i) => `<button data-q="${i}">${q[0]}</button>`).join('')}</div><button id="bRules">Nội quy</button>`; if (seat === 'back') $('#tools').innerHTML = '<button class="lamp" id="bLamp"></button><button id="bRules">Nội quy</button>'; if (D()) $('#bRules').insertAdjacentHTML('beforebegin', `<button id="bDocs">${{ front: 'Phiếu', back: 'Sổ' }[seat] || 'Phiếu và sổ'}</button>`); toolState(); whisper(c);
    if (!run.duo && !run.purr && isGhost(c) && !c.face && Shop.has('cat')) { run.purr = 1; setTimeout(() => { if (t === token && cur === c && !busy) { D()?.hiss(); Sound.play('cat'); } }, 3200); }
    $('#tools').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'bLamp') return shine(); if (b.id === 'bRules') return openRules(); if (b.id === 'bDocs') return D()?.lift('both'); if (b.dataset.q && !busy) { $('#s-game').classList.remove('asking'); say(c.name, c.ask[b.dataset.q][1]); b.disabled = true; if (![...document.querySelectorAll('#tools [data-q]')].some(x => !x.disabled)) after(900, corrupt); } };
    $('#acts').innerHTML = `<button class="btn green" data-d="give" data-k="give">Trả đồ</button><button class="btn red" data-d="refuse" data-k="refuse">Từ chối</button><button class="btn brass" data-d="bell" data-k="bell">Bấm chuông</button>`;
    if (seat === 'back') say('Camera số 2', 'Phóng to để xem bóng khách. Tốn 1 pin.'); else say(c.name, c.line);
    serviceClock(c);
    const vote = ask(['give', 'refuse', 'bell'], k => decide(c, k)); $('#acts').onclick = e => { const b = e.target.closest('[data-d]'), k = b?.dataset.d; if (!b || busy || k === 'give' && D() && !D().give()) return; if (k === 'give' && seat === 'back' && !D()) Duo.set({ hand: run.i }); vote(k); }; giveLabel();
    const how = D() ? 'solo3' : 'solo'; if (run.night === 1 && !run.i && !run.duo && !S().nights[1] && !knows(how)) setTimeout(() => t === token && cur === c && !busy && !modal() && Guide.tour(D() ? TOUR3 : TOUR, () => learnt(how)), D() ? 3000 : 1000);
    if (run.mode === 'endless') {
      const T = (Shift.patience?.(run.i, !!run.duo, !!D()) ?? (run.duo ? Math.max(26, 60 - run.i) : Math.max(13, 34 - run.i * .7) + (D() ? 14 : 0))) * 1000; let left = T, at = performance.now(); run.left = 1; $('#timer').hidden = false;
      clockT = setInterval(() => { const n = performance.now(); if (run?.duo ? Duo.on : !$('#dlg').open && !document.hidden) left -= n - at; at = n; if (run.fine) { left -= run.fine; run.fine = 0; } if (run.hurry) { left = Math.min(left, run.duo ? 10000 : 6000); run.hurry = 0; } if (left < T * (run.duo ? .25 : .4)) corrupt(); run.left = Math.max(0, left / T); $('#timer i').style.transform = `scaleX(${run.left})`; $('#timer').classList.toggle('low', left < 5000); tick(left); if (left <= 0 && t === token) { clearInterval(clockT); timeUp(c); } }, 100);
    }
  }
  function openRules() {
    const d = D(); if (!d) { dialog('Nội quy', '', 'papery'); return rules(); }
    if (seat === 'front') return hint('Nhờ người trong kho đọc nội quy qua bộ đàm.'); if ($('#s-game').classList.contains('reading')) return shutRules();
    rules(); d.dropPapers(); $('#s-game').classList.add('reading'); $('#rulesPane').scrollTop = 0; Sound.play('paper');
  }
  function shutRules() { const g = $('#s-game').classList; if (g.contains('reading')) { g.remove('reading'); Sound.play('paper'); } }
  const giveLabel = () => { const d = D(), b = $('#acts [data-d=give]'); if (b && d) b.textContent = seat === 'back' ? (d.held ? 'Đưa đồ' : 'Lấy đồ') : seat === 'front' || d.held ? 'Trả đồ' : 'Lấy đồ'; };

  // Hai ca có cách xử lý khác thường. Lời kể phải theo hành động, không suy ra thân phận khách từ nút đã bấm.
  function exceptionText(night, c, action, right) {
    if (night === 11 && c.noShadow && c.sol === 'give') {
      return right ? 'Khách ôm món đồ đi khỏi quầy. Một cái bóng tất tả chạy theo.' : 'Khách đứng chờ thêm một lát. Sau lưng họ, bức tường vẫn trống trơn.';
    }
    if (night !== 20) return '';
    if (right) {
      if (action === 'bell') return 'Chuông vừa dứt, hai chữ TỪ CHỐI đã in lên phiếu.';
      if (action === 'refuse') return 'Bạn đóng dấu. Từ ngăn kéo vọng ra một tiếng chuông. Ô cửa trống không.';
      return '';
    }
    if (action === 'give') return 'Khách cầm món đồ đi. Trên sổ, dòng tên vừa bị gạch đỏ.';
    if (action === 'bell') return 'Bạn bấm chuông. Một vệt mực đỏ loang trên phiếu.';
    return 'Con dấu chạm giấy. Dưới lòng bàn tay bạn vang lên một tiếng chuông.';
  }
  const WRONG = {
    ghost: 'Nó cầm lấy món đồ, rồi cầm luôn một thứ khác trong đầu bạn.', ghost2: 'Nó không đi. Nó cúi sát ô cửa và đọc to một điều chỉ mình bạn biết.', live: 'Người khách bịt tai khuỵu xuống. Đó là một người sống.', keep: 'Khách đứng lặng một lúc rồi đi. Trong kho, món đồ khóc khẽ.', give: 'Món đồ rời quầy sai chủ. Trong sổ, một cái tên vừa biến mất.', late: 'Khách bỏ đi trước khi bạn kịp quyết định.'
  };
  async function decide(c, a) {
    clearInterval(shiftTimer);
    if (busy) return; busy = true; const t = token; clearInterval(clockT); $('#timer').hidden = true; clearTimeout(lamp); unpeek(); $('#stage').classList.remove('lit'); toolState(); if (run.duo) document.querySelectorAll('#rLog .fake').forEach(e => { e.className = 'it out'; });
    document.querySelectorAll('#tools [data-q]').forEach(b => b.disabled = true);
    const right = a === c.sol, mercy = c.mercy && a === 'give', st = $('#stage').classList; run.total++; shutRules(); hint(''); D()?.end(a, { right: right || mercy, scare: isGhost(c) && !right && !calm() });
    if (a === 'bell') Sound.play('bell'); else if (a !== 'late') { Sound.play('stamp'); ($('.stub') || $('.book'))?.insertAdjacentHTML('beforeend', `<span class="stamped">${a === 'give' ? 'ĐÃ TRẢ' : 'TỪ CHỐI'}</span>`); }
    let gain = 0, out, head, cls = '';
    if (right) {
      run.streak++; run.ok++; run.best = Math.max(run.best, run.streak); gain = 100 + Math.min(run.streak - 1, 10) * 10 + (run.mode === 'endless' ? Math.round((run.left || 0) * 50) : 0);
      head = run.mode === 'endless' ? `Đúng, cộng ${gain} điểm` : 'Đúng'; out = c.out || exceptionText(run.night, c, a, true) || ({ give: 'Khách ôm món đồ vào lòng, khẽ gật đầu rồi bước ra sân.', refuse: 'Khách gấp tờ phiếu làm tư, bỏ vào túi áo rồi đi.', bell: 'Chuông ngân. Dưới chân quầy chỉ còn một vũng nước.' })[a]; if (a === 'give' && c.face && !isGhost(c)) { st.add('heal'); setTimeout(() => cur === c && st.remove('fiend', 'born'), 250); }
      if (a === 'bell') { const go = () => { if (t !== token || cur !== c) return; if (isGhost(c) && !calm()) { turn(1); Sound.play('shriek'); } st.add('dong'); }; if (sees(c) && !calm() && !form) { busy = false; corrupt(); busy = true; setTimeout(go, 420); } else go(); } else setTimeout(() => Sound.play('good'), 200);
    } else if (mercy) { gain = 60; run.streak = 0; run.f.heart = (run.f.heart || 0) + 1; cls = 'mercy'; head = 'Bạn đã phá lệ'; out = c.mercy; }
    else {
      const saved = !run.duo && Shop.spend('incense'); // nén nhang chết thay
      run.streak = 0; if (!saved) run.mem--; (run.slips ||= []).push([c.name, a === 'late' ? 'Để khách đợi quá lâu.' : c.why]); cls = 'bad'; head = (a === 'late' ? 'Hết giờ' : 'Xử lý sai') + (saved ? ' · Nhang đã tàn, ký ức vẫn còn' : '');
      out = a === 'late' ? WRONG.late : exceptionText(run.night, c, a, false) || (c.sol === 'bell' ? (a === 'give' ? WRONG.ghost : WRONG.ghost2) : a === 'bell' ? WRONG.live : a === 'give' ? WRONG.give : WRONG.keep);
      if (isGhost(c) && !run.duo && run.mem) { run.loose = run.i; run.way = fresh([...STORE, ...DESK]); setTimeout(() => t === token && run && D()?.mark({ ...c.look, kid: c.kid }), 2600); out += ' Nó chưa rời bến.'; } // ca đôi hai máy phải đi cùng nhịp nên nó không quay lại
      if (isGhost(c) && !calm()) { if (!form) { busy = false; corrupt(); busy = true; } setTimeout(() => { if (t !== token || cur !== c) return; st.add('scare'); st.remove('here', 'fiend'); jump(Ghost.kind(c), 1).then(() => st.remove('scare')); }, 480); } else { Sound.play('bad'); }
      if (!saved) { setTimeout(() => Sound.play('lose'), 500); flash('Bạn vừa quên mất ' + MEM5[run.mem].toLowerCase() + '.'); }
    }
    if (right && c.extra && run.night <= LAST) gain = 0; // ca khuya chỉ có khách ngẫu nhiên nên vẫn tính điểm
    head += Shift.record(run, right, mercy, c.extra);
    run.pts += gain;
    if (run.mode === 'endless' && c.sign) { if (!run.seen.includes(c.sign)) run.seen.push(c.sign); (run.notes || []).filter(n => n.sign === c.sign).forEach(n => run.votes[n.id] = n.act === c.sol ? 1 : -1); }
    hud(); say(c.name, out);
    $('#acts').innerHTML = `<div class="verdict ${cls}"><b>${head}</b>${c.why}</div><button class="btn full ${run.mem ? '' : 'red'}" id="bNext">${run.mem ? 'Tiếp tục' : 'Kết thúc ca'}</button>`;
    $('#bNext').onclick = () => { Sound.play('click'); if (t !== token) return; if (!run.mem) return run.mode === 'story' ? failed('mind') : finishEndless(); advance($('#bNext')); };
    $('#bNext').focus({ preventScroll: true }); $('#desk').scrollTop = 1e4;
    run.done = 1; Store.LS.set('run', { ...run, i: run.i + 1, cur: null, done: 0 }); if (!run.mem) Store.LS.del('run');
  }

  /* ---------- cảnh trò chuyện ---------- */
  function options(list, cb, alone) { const go = ask(list.filter(c => !c.lock).map(c => c.t), k => { const c = list.find(c => c.t === k); $('#acts').onclick = null; if (c) cb(c); }, { alone }); $('#acts').innerHTML = list.map((c, i) => `<button class="opt" data-i="${i}" data-k="${esc(c.t)}" ${c.lock ? 'disabled' : ''}>${esc(c.t)}${c.lock ? `<br>${esc(c.lock)}` : ''}</button>`).join(''); $('#acts').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { if (!run.duo || alone) Sound.play('click'); go(list[b.dataset.i].t); } }; }
  function goOn(label = 'Tiếp tục', f = next) { $('#acts').onclick = null; $('#acts').insertAdjacentHTML('beforeend', `<button class="btn full" id="bNext">${label}</button>`); $('#bNext').onclick = e => { Sound.play('click'); if (f === next) advance(e.currentTarget); else f(); }; $('#bNext').focus({ preventScroll: true }); }
  async function talk(e) {
    cur = null; form = 0; unpeek(); $('#fiend').removeAttribute('href'); busy = false; blankDesk(); $('#tools').onclick = null; const off4 = struck().includes(4);
    if (e.look) person(e.look, { kid: e.kid, prop: e.prop }); else empty(e.still);
    if (e.still) $('#docs').innerHTML = `<div class="shelf">${Art.item(e.still)}<span>${Art.ITEMS[e.still][0]}</span></div>`;
    const card = e.card || (e.mom ? ['lunch', 'Bà không có phiếu. Chỉ có một cặp lồng cơm còn ấm.'] : e.kid ? ['bear', 'Thẻ số 9. Mực ở ô ngày gửi đã nhoè hết.'] : e.look ? ['letter', 'Một tờ đơn xin việc gấp tư. Khoa vuốt mãi vẫn còn nếp.'] : null);
    if (card) $('#docs').innerHTML = `<div class="shelf">${Art.item(card[0])}<span>${card[1]}</span></div>`;
    let ch = e.ch; if (e.mom && off4) ch = [{ ...ch[1], t: 'Mời bà ngồi, nghe bà nói' }, { ...ch[0], t: 'Từ chối' }];
    if (e.guess) { const n = clues(); if (n) $('#docs').innerHTML = `<div class="shelf"><span>${['Tên em ở trên trời.', 'Phải đợi trời tối. Có hôm tròn vành vạnh.', 'Mẹ gọi hai tiếng. Tiếng sau có dấu nặng.'].slice(0, n).join(' ')}</span></div>`; }
    options(ch, async c => {
      const f = run.f; for (const k of ['truth', 'clue', 'khoa', 'name9', 'open0']) if (c[k]) f[k] = (f[k] || 0) + c[k];
      let v = '';
      if (c.pts) { run.pts += c.pts; v = `Cộng ${c.pts} điểm`; }
      if (c.listen) { f.heard = (f.heard || 0) + 1; const p = off4 ? 100 : -50; run.pts = Math.max(0, run.pts + p); v = off4 ? 'Bạn đã gạch dòng 4. Cộng 100 điểm.' : 'Bạn đã làm trái dòng 4. Trừ 50 điểm.'; }
      if (c.refuse && !off4) { run.pts += 50; v = 'Bạn đã làm theo dòng 4. Cộng 50 điểm.'; }
      if (c.deposit) lose();
      hud(); $('#acts').innerHTML = v ? `<div class="verdict ${c.listen && !off4 ? 'mercy' : ''}"><b>${v}</b></div>` : ''; goOn(); say(e.who, c.r);
      run.done = 1; keep();
    });
    say(e.who, e.line);
  }
  function lose() { if (run.mem > 1) run.mem--; run.lost++; flash('Bạn vừa quên mất ' + MEM5[run.mem].toLowerCase() + '.'); Sound.play('lose'); }
  const clues = () => Object.entries(S().nf).filter(([k]) => +k < 6).reduce((t, [, f]) => t + (f.clue || 0), 0);

  /* ---------- điện thoại bàn: đợi đủ ba hồi ---------- */
  async function phone(e) {
    const t = token; blankDesk(); empty(); busy = false; let n = 0, state = 0;
    const st = $('#stage').classList; say('Quầy trống', 'Điện thoại bàn reo.'); $('#docs').innerHTML = '<div class="shelf"><span>Không có khách. Phòng chờ chỉ còn tiếng mưa.</span></div>';
    const press = ask([], k => { if (k === 'none') { state = 1; phone.pick = null; st.remove('ringing'); say('Quầy trống', 'Điện thoại ngừng reo. Đầu dây bên kia đã bỏ cuộc.'); $('#acts').innerHTML = ''; return goOn(); } if (run.duo) n = Number(k) || 0; answer(); }, { any: 1, val: () => String(n) }), pick = () => { if (!state) press(String(n)); };
    const draw = () => { $('#acts').innerHTML = `<div class="verdict"><b>Đã reo ${n} hồi</b>Nhớ lời Hậu dặn. Đếm từng hồi chuông.</div><button class="btn full brass" id="bPick">Nhấc máy</button>`; $('#bPick').onclick = pick; };
    const answer = () => {
      if (state) return; state = 1; st.remove('ringing'); phone.pick = null; Sound.play('click'); D()?.hook(true);
      if (n < 3) { lose(); hud(); $('#acts').innerHTML = `<div class="verdict bad"><b>Bạn nhấc máy quá sớm</b>Chờ đủ ba hồi chuông rồi mới nhấc máy.</div>`; say('Đầu dây bên kia', 'Chỉ có tiếng thở. Rồi giọng của chính bạn: “Cảm ơn nhé, tôi đang thiếu đúng cái này.”'); return goOn(); }
      let i = 0; const line = () => { const last = i === e.call.length - 1; say(e.who, e.call[i]); $('#acts').innerHTML = ''; if (last && e.ch) return options(e.ch, c => { if (c.deposit) lose(); if (c.pts) run.pts += c.pts; hud(); $('#acts').innerHTML = c.pts ? `<div class="verdict"><b>Cộng ${c.pts} điểm</b></div>` : ''; goOn('Cúp máy'); say(e.who, c.r); }); i++; goOn(last ? 'Cúp máy' : 'Nghe tiếp', last ? next : line); }; line();
    };
    phone.pick = pick; draw();
    while (!state && t === token) {
      st.add('ringing'); Sound.play('ring'); await wait(1000); st.remove('ringing'); if (state || t !== token) return; n++; draw(); await wait(900);
      if (n >= 8 && !state) { if (!run.duo) press('none'); else if (Duo.host1) settle('none'); }
    }
  }

  /* ---------- đêm cuối ---------- */
  function final() {
    cur = null; $('#fiend').removeAttribute('href'); blankDesk(); busy = false; person(LOOK.me, { prop: 'lunch' }); $('#hTime').textContent = '02:17';
    const nf = { ...S().nf, 7: run.f }, sum = k => Object.values(nf).reduce((t, f) => t + (f[k] || 0), 0);
    const fakes = FAKES.filter(k => S().struck.includes(k)).length, close3 = sum('truth') >= 3 || sum('heard') >= 3;
    const mine = { no: '0000', name: Story.NAME || 'An', item: 'you', date: 9 }; docs(mine, mine, { itemT: 'Con tôi', itemB: 'Một người', shelf: 'Tìm thấy lúc 2 giờ 17, đêm bạn lỡ xe. Chưa có người nhận.' });
    say('Người phụ nữ xách cặp lồng', 'Cô đến đón con. Phiếu đây cháu. Nó ngồi ngay chỗ cháu đang ngồi ấy.');
    options([
      { t: 'Trả món đồ số 0000 cho mẹ', k: 've' }, { t: 'Từ chối mẹ và ký hợp đồng', k: 'lai' },
      { t: 'Nhờ Khoa giữ quầy hộ một lát', k: 'doi', lock: sum('khoa') < 0 ? 'Không thấy Khoa đâu.' : '' },
      { t: 'Đốt tờ nội quy', k: 'dot', lock: fakes < 3 || !sum('name9') ? 'Tờ giấy chưa chịu cháy.' : '' }
    ], c => {
      if (c.k !== 've' || close3) return finish(c.k);
      say('Mẹ', 'Hôm ấy con bảo mẹ là con có việc rồi. Trong sổ lại ghi con trượt cả bốn mươi ba lần. Thế là không khớp, hả con?');
      options([{ t: 'Con nói dối mẹ. Con chưa có việc.', k: 've' }, { t: 'Vâng, không khớp. Mời bác về.', k: 'lai' }], x => finish(x.k), 1);
    }, 1);
  }

  /* ---------- kết ca ---------- */
  // trượt đêm: quên hết, hoặc hết giờ mà chưa đủ chỉ tiêu. Vừa bị quỷ vồ vì lần sai cuối thì khỏi hù thêm
  function failed(why) {
    const r = run, k = r.night, two = r.duo; clearInterval(shiftTimer); token++; busy = true; Store.LS.del('run'); if (two) play = null;
    Store.commit(s => { s.history = [{ at: Date.now(), night: k, ...(two ? { duo: r.mate } : {}), fail: 1, ok: r.ok, total: r.total, pts: 0 }, ...s.history].slice(0, 20); });
    const showIt = () => {
      if (run) return; show('result'); Sound.play('fail');
      $('#s-result').innerHTML = `<div class="res lost"><div class="mark"><p class="nth">Đêm ${k}</p><h1>${why === 'mind' ? 'Bạn không còn nhớ đường về' : 'Quầy đã đóng, chưa đủ chỉ tiêu'}</h1></div>
        <div><ul class="tally"><li><span>Xử lý đúng</span><b>${r.ok}/${r.total}</b></li>${Shift.report(r, true)}</ul>${(r.slips || []).length ? `<ul class="slips">${r.slips.slice(-3).map(([n, w]) => `<li><b>${n}</b>${w}</li>`).join('')}</ul>` : ''}<button class="btn red" id="r1">${two ? 'Về phòng chờ' : 'Trực lại đêm này'}</button></div></div>${backBtn('id="r2"', 'Về bảng chấm công')}`;
      $('#r1').onclick = two ? duoOpen : () => startNight(k); $('#r2').onclick = hub; specter('grin');
    };
    const shut = () => { if (run) return; $('#stage').classList.remove('here'); $('#stage').classList.add('shut'); Sound.play('shutter'); setTimeout(showIt, 1100); };
    run = null; clearInterval(clockT); if (two || calm() || why === 'mind' && isGhost(cur)) return shut(); blankDesk(); empty(); say('', ''); boo(fresh(DESK)).then(shut);
  }
  function finish(ending) {
    const r = run, k = r.night, items = [['Xử lý đúng', r.pts, `${r.ok}/${r.total}`], ['Ký ức', r.mem * 50, `${r.mem}/${full(r)}`]];
    const his = r.duo && Array.isArray(M()?.marked) ? M().marked : []; r.marked = [...new Set([...r.marked, ...his])]; if (r.duo) play = null;
    const good = r.marked.filter(x => FAKES.includes(x)).length, bad = r.marked.length - good;
    if (good) items.push(['Gạch đúng dòng giả', good * 150, good]); if (bad) items.push(['Gạch nhầm dòng thật', bad * -100, bad]);
    const pts = Math.max(0, items.reduce((t, x) => t + x[1], 0)), q = r.total ? r.ok / r.total : 1, grade = q === 1 && r.mem >= full(r) ? 'S' : q >= .8 ? 'A' : q >= .6 ? 'B' : 'C';
    const old = S().nights[k], newP = BOOK[k - 1] && !S().book.includes(k), newE = ending && !S().endings.includes(ending);
    Store.LS.del('run'); if (!old) tonight = 0;
    if (!r.duo) r.f.reserve = r.batt >= 2 ? 1 : 0;
    Store.commit(s => { if (!old || pts > old.pts) s.nights[k] = { pts, grade, ok: r.ok, total: r.total }; s.nf[k] = r.f; if (newP) s.book.push(k); if (newE) s.endings.push(ending); s.history = [{ ...Shift.pay(s, r), at: Date.now(), night: k, ...(r.duo ? { duo: r.mate } : {}), pts, ok: r.ok, total: r.total }, ...s.history].slice(0, 20); });
    const showRes = () => {
      show('result'); Sound.play(ending ? 'click' : 'win'); const last = k === MORE;
      $('#s-result').innerHTML = `<div class="res"><div class="mark"><p class="nth">Đêm ${k}</p><p class="big" aria-label="Hạng ${grade}">${grade}</p></div>
        <div><ul class="tally">${items.map(x => `<li><span>${x[0]}</span><b>${x[2]}</b></li>`).join('')}${Shift.report(r)}<li class="sum"><span>${old && pts <= old.pts ? `Điểm ca này · Kỷ lục ${num(old.pts)}` : 'Điểm'}</span><b>${num(pts)}</b></li></ul>
        <div class="row"><button class="btn red" id="r1">${r.duo ? 'Về phòng chờ' : last ? 'Về bảng chấm công' : `Đêm ${k + 1}`}</button>${newP ? '<button class="link" id="r3">Đọc trang cẩm nang vừa mở</button>' : ''}</div></div></div>${backBtn('id="r2"', 'Về bảng chấm công')}`;
      $('#r1').onclick = r.duo ? duoOpen : last ? hub : () => startNight(k + 1); $('#r2').onclick = hub; if ($('#r3')) $('#r3').onclick = () => dialog('Cẩm nang', `<article class="page">${page(BOOK[k - 1])}</article>`);
    };
    run = null; $('#stage').classList.remove('here'); $('#stage').classList.add('shut'); Sound.play('shutter');
    if (!ending) return setTimeout(showRes, 1100);
    const E = ENDINGS[ending];
    setTimeout(() => { Sound.play('end'); show('result'); $('#s-result').innerHTML = `<div class="poster">${Art.title()}</div><div class="end">${Art.item({ ve: 'lunch', lai: 'name', doi: 'you', dot: 'cage' }[ending])}<h1>${E.t}</h1><p>${E.d}</p>${newE ? '<p>Kết thúc mới: +500 điểm</p>' : ''}<button class="btn red" id="r0">Xem kết quả</button></div>`; $('#r0').onclick = showRes; }, 1100);
  }
  function finishEndless() {
    const r = run, two = r.duo, rec = r.pts > ((two ? S().duo : S().endless) || 0); run = null; Store.LS.del('run'); if (two) play = null;
    Store.commit(s => { if (two) { if (rec) { s.duo = r.pts; s.duoWith = r.mate; } } else { s.endless = Math.max(s.endless, r.pts); s.eStreak = Math.max(s.eStreak, r.best); s.eRuns++; } s.history = [{ ...Shift.pay(s, r), at: Date.now(), night: 0, ...(two ? { duo: r.mate } : {}), pts: r.pts, ok: r.ok, total: r.total }, ...s.history].slice(0, 20); });
    Store.vote(Object.entries(r.votes).map(([id, v]) => ({ id, v }))).catch(() => { });
    const vs = r.notes.filter(n => r.votes[n.id]);
    show('result'); $('#s-result').innerHTML = `<div class="res"><div><h1>${rec ? 'Kỷ lục mới' : 'Hết ca'}</h1>${two ? `<p>Trực cùng ${esc(r.mate)}</p>` : ''}<p class="big">${num(r.pts)}</p><ul class="tally"><li><span>Xử lý đúng</span><b>${r.ok}/${r.total} khách</b></li><li><span>Chuỗi dài nhất</span><b>${r.best}</b></li><li><span>Kỷ lục</span><b>${num(two ? S().duo : S().endless)}</b></li>${Shift.bonus(r) ? `<li><span>Thưởng</span><b>+${Shift.currency(Shift.bonus(r))}</b></li>` : ''}</ul>
      ${vs.map(n => `<div class="note" style="margin-bottom:10px">${esc(n.nick)} ${r.votes[n.id] > 0 ? 'đã chỉ đúng' : 'đã chỉ sai'}.<small>Khách ${SIGNS[n.sign]} thì ${ACTS[Story.law(n.sign, r.week)]}.</small></div>`).join('')}
      <div class="row"><button class="btn red" id="r1">${two ? 'Về phòng chờ' : 'Trực ca nữa'}</button><button class="link" id="r3">Xếp hạng</button></div></div>
      <div class="page"><h2>Để lại lời cho người sau</h2><p>Nói thật hay nói dối tuỳ bạn.${r.seen.length ? ` Trong ca, bạn đã gặp khách ${r.seen.map(s => SIGNS[s]).join(', ')}.` : ''}</p><br>
      <label>Khách<select id="nSign">${Object.entries(SIGNS).map(([k, t]) => `<option value="${k}" ${k === r.seen.at(-1) ? 'selected' : ''}>${t}</option>`).join('')}</select></label><br><label>thì<select id="nAct">${Object.entries(ACTS).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></label><br><button class="btn red" id="nSend" ${Store.online ? '' : 'disabled'}>Viết vào nội quy</button><p class="small" id="nMsg" role="status" style="margin-top:12px">${Store.online ? '' : 'Cần đăng nhập.'}</p></div></div>${backBtn('id="r2"', 'Về bảng chấm công')}`;
    $('#r1').onclick = two ? duoOpen : startEndless; $('#r2').onclick = hub; $('#r3').onclick = () => board(two ? 'duo' : 'endless');
    $('#nSend').onclick = async () => { const b = $('#nSend'); b.disabled = true; try { await Store.leave(r.week, $('#nSign').value, $('#nAct').value); $('#nMsg').textContent = 'Đã để lại lời nhắn cho ca sau.'; Sound.play('paper'); } catch { $('#nMsg').textContent = 'Chưa gửi được. Thử lại nhé.'; } b.disabled = false; };
  }

  /* ========== ca đôi ==========
     seat: 'front' ngoài quầy (mặt khách, phiếu, đèn), 'back' trong kho (sổ, nội quy, camera), 'both' cả hai cùng xem, 'all' chơi một mình.
     Lựa chọn chung đi qua ask(): hai người chọn giống nhau thì máy của người mở phòng chốt, máy kia làm theo. */
  let seat = 'all', pend = null, waits = [], play = null, chore = null, lastG = 0, seen = 0, seenK = 0, seenP = 0, fakeKnock = 0, lostT = 0;
  const mate = () => esc(Duo.mate?.nick || 'Đồng nghiệp'), M = () => Duo.mate && Duo.mate.g === Duo.me?.g ? Duo.mate : null;
  const WHERE = { front: 'ngoài quầy', back: 'trong kho', both: 'cạnh bạn' };
  const seeded = k => Duo.rng((run.seed | 0) + k * 7919);
  const struck = () => run?.duo ? [...new Set([...S().struck, ...(Array.isArray(M()?.struck) ? M().struck : [])])] : S().struck;
  const until = f => new Promise(r => { waits.push([f, r]); setTimeout(sync); });
  function seatOf(i) {
    if (!run.duo) return 'all'; let n = Math.floor(i / 3);
    if (run.mode === 'story') { if (Q()[i]?.type !== 'c') return 'both'; n = Math.floor(Q().slice(0, i).filter(e => e.type === 'c').length / 2); }
    return n % 2 === 0 === Duo.host1 ? 'front' : 'back';
  }
  function takeSeat(s, quiet) {
    const old = seat, g = $('#s-game').classList; seat = s; g.remove('duo', 'front', 'back', 'both'); if (s !== 'all') g.add('duo', s);
    const st = $('#stage').classList; st.toggle('cam', s === 'back'); st.toggle('noshade', s === 'front'); st.remove('zoom'); frame();
    D()?.seat(s, { side: Duo.host1 ? -1 : 1, quick: quiet }); $('#radio').hidden = s === 'all'; if ($('#bRadio')) $('#bRadio').hidden = s === 'all'; $('#cam').hidden = s !== 'back'; if (s === 'all') return;
    const o = { front: 'back', back: 'front', both: 'both' }[s]; $('#rT').textContent = `Bộ đàm với ${Duo.mate?.nick || 'đồng nghiệp'}, ${WHERE[o]}`; $('#rI').placeholder = `Nói với ${Duo.mate?.nick || 'đồng nghiệp'}`; chips();
    if (!quiet && old !== s && s !== 'both') flash(s === 'back' ? 'Đổi chỗ · Bạn vào kho, tra sổ và xem camera' : 'Đổi chỗ · Bạn ra quầy, nhận phiếu và soi đèn');
  }
  function frame() {
    const s = $('#scene'), b = $('#stage'); if (!s) return; const flat = b.clientWidth / Math.max(1, b.clientHeight) > 1.78, z = b.classList.contains('zoom');
    s.setAttribute('viewBox', z ? '170 66 660 440' : flat ? '0 84 1000 562' : '0 0 1000 720'); s.setAttribute('preserveAspectRatio', flat && !z ? 'xMidYMid meet' : 'xMidYMid slice');
  }

  /* chọn chung */
  function ask(list, go, o = {}) {
    if (!run.duo || o.alone) return go;
    const p = pend = { i: run.i, q: run.pq++, list, go, ...o }; setTimeout(sync);
    return k => { if (pend !== p) return; Duo.set({ vote: { i: p.i, q: p.q, k: o.val ? o.val() : k } }); Sound.play('click'); sync(); };
  }
  const voteOf = s => { const v = s?.vote; return pend && v && v.i === pend.i && v.q === pend.q && (pend.any ? pend.val && /^\d$/.test(v.k) : pend.list.includes(v.k)) ? v.k : null; };
  function settle(k) { if (!pend) return; Duo.set({ res: { i: pend.i, q: pend.q, k, left: run.left || 0, ms: run.shift.ms } }); applyRes(Duo.me.res); }
  function applyRes(r) {
    if (Number.isFinite(r.ms)) run.shift.ms = Math.max(0, Math.min(Shift.start(run.night, run.duo).ms, r.ms));
    const p = pend; pend = null; run.left = Math.max(0, Math.min(1, Number(r.left) || 0)); p.go(r.k); }
  function paint() { // ai đang chọn gì
    if (!pend || pend.any) return; const a = voteOf(Duo.me), b = voteOf(M());
    document.querySelectorAll('#acts [data-k]').forEach(e => { e.setAttribute('aria-pressed', e.dataset.k === a); e.classList.toggle('hers', e.dataset.k === b); e.dataset.who = e.dataset.k === b ? Duo.mate.nick || 'Đồng nghiệp' : ''; });
    const t = !a && !b ? '' : a && b ? 'Hai người chọn khác nhau. Trao đổi qua bộ đàm rồi chọn lại.' : a ? `Đợi ${Duo.mate?.nick || 'đồng nghiệp'} chọn.` : `${Duo.mate?.nick || 'Đồng nghiệp'} ${{ give: 'muốn trả đồ', refuse: 'muốn từ chối', bell: 'muốn bấm chuông' }[b] || 'đã chọn'}. Đến lượt bạn.`;
    let e = $('#agree'); if (!e) { $('#acts').insertAdjacentHTML('afterbegin', '<p id="agree" role="status"></p>'); e = $('#agree'); } if (e.textContent !== t) { e.textContent = t; e.classList.toggle('no', !!(a && b)); }
  }
  // cổng: chỉ đi tiếp khi cả hai đã bấm
  function gate(n, b, go) {
    const id = run.i * 10 + n, t = token; if (b) { b.disabled = true; b.textContent = `Đợi ${Duo.mate?.nick || 'đồng nghiệp'}…`; }
    Duo.set({ ready: id, struck: S().struck, marked: run.marked }); until(() => !run?.duo || (M()?.ready || 0) >= id).then(() => { if (t === token && run) go(); });
  }

  // chạy mỗi khi có tin từ bên kia
  function sync(why) {
    if (why === 'closed') return gone('Phòng đã đóng');
    if (!Duo.live) { waits = waits.filter(([f, r]) => !(f() && (r(), 1))); return; }
    const m = M(), dm = Duo.mate; watch();
    if (scr === 'duo') lobby();
    if (!play && !Duo.host1 && dm?.plan?.g && dm.plan.g !== lastG && scr === 'duo' && okPlan(dm.plan)) return startDuo(dm.plan);
    waits = waits.filter(([f, r]) => { if (!f()) return true; r(); return false; });
    if (scr !== 'game' || !run?.duo) return;
    if (Array.isArray(m?.chat)) for (const c of m.chat.slice(-5)) if (c && c.n > seen) { seen = c.n; heard({ t: String(c.t).slice(0, 80), h: String(c.h).slice(0, 5) }); }
    if (m?.knock > seenK) { seenK = m.knock; Sound.play('knock3'); shakeBox(); heard({ t: `${dm.nick || 'Đồng nghiệp'} gõ tường ba tiếng.`, sys: 1 }); }
    if (m?.gave > seenP) { run.batt += Math.min(3, m.gave - seenP); seenP = m.gave; Sound.play('batt'); hud(); toolState(); heard({ t: `${dm.nick || 'Đồng nghiệp'} đưa bạn một viên pin.`, sys: 1 }); }
    if (m?.hand === run.i && seat === 'front' && cur && !busy) D()?.receive();
    if (m?.turned === run.i && cur && !busy && run.doomed !== run.i) { if (!calm() && !form) turn(); if (run.doomed !== run.i) { doom(cur); flash('Nó đang áp sát. Quyết định ngay!'); Sound.play('turn'); } }
    if (chore) chore.see?.(m?.tk?.i === run.i ? m.tk.v : null, Duo.host1 ? chore.m.p : Math.max(0, Math.min(1, Number(m?.tp) || 0)));
    if (!pend) return;
    const own = Duo.host1, r = own ? Duo.me.res : m?.res;
    if (r && r.i === pend.i && r.q === pend.q && (pend.any || r.k === 'late' || pend.list.includes(r.k))) return applyRes(r);
    if (chore && (m?.ready || 0) >= run.i * 10 + 10) return applyRes({ k: 'skip' });
    if (own) { const a = voteOf(Duo.me), b = voteOf(m); if (pend.any ? a || b : a && a === b) return settle(a || b); }
    paint();
  }
  Duo.onchange(sync);

  /* bộ đàm */
  const CHIPS = {
    front: ['Đủ năm ngón', 'Sáu ngón tay!', 'Mắt bình thường', 'Mắt sáng ngược!', 'Khách đưa tiền', 'Có bóng không?', 'Thẻ màu gì?', 'Đọc giúp nội quy'],
    back: ['Có bóng', 'Không có bóng!', 'Thẻ trắng', 'Thẻ đỏ!', 'Khớp sổ', 'Lệch sổ!', 'Tay mấy ngón?', 'Mắt có sáng không?', 'Gửi phiếu nhé'],
    both: ['Đồng ý', 'Khoan đã', 'Bạn chọn đi', 'Nghe thử xem'],
    task: ['Được rồi', 'Chưa đúng', 'Nhắc lại nhé', 'Tiếp đi', 'Lên', 'Xuống', 'Gần đúng rồi', 'Giữ nguyên!', 'Nhanh lên!']
  };
  const SIGNALS = [['nod', 'Gật đầu'], ['shake', 'Lắc đầu'], ['wave', 'Vẫy tay'], ['point', 'Chỉ tay']];
  function chips() { $('#rQ').innerHTML = (D() && !chore ? SIGNALS.map(([k, t]) => `<button class="sig" data-g="${k}">${t}</button>`).join('') : '') + CHIPS[chore ? 'task' : seat].map(t => `<button>${t}</button>`).join(''); }
  function heard(c) {
    const li = document.createElement('li'); li.className = c.sys ? 'sys' : c.me ? 'me' : c.fake ? 'it fake' : 'it';
    if (!c.sys) { const s = document.createElement('small'); s.textContent = c.h; li.append(s); } li.append(c.t); const l = $('#rLog'); l.append(li); while (l.children.length > 40) l.firstChild.remove(); l.scrollTop = 1e5; if (!c.me && !c.sys) Sound.play('radio'); if (!c.me && !$('#s-game').classList.contains('radio')) $('#bRadio')?.classList.add('new');
  }
  let sentAt = 0;
  function send(t) {
    t = String(t).trim().slice(0, 80); if (!t || !run?.duo || Date.now() - sentAt < 250) return false; sentAt = Date.now();
    const c = { n: (Duo.me.cn || 0) + 1, t, h: $('#hTime').textContent }; Duo.set({ cn: c.n, chat: [...(Duo.me.chat || []), c].slice(-5) }); heard({ ...c, me: 1 }); return true;
  }
  function shakeBox() { const e = $('#s-game'); e.classList.remove('knock'); void e.offsetWidth; e.classList.add('knock'); }
  $('#rQ').onclick = e => { const b = e.target.closest('button'); if (b?.dataset.g) { D()?.gesture(b.dataset.g); b.classList.add('said'); setTimeout(() => b.classList.remove('said'), 900); } else if (b) send(b.textContent); };
  $('#rF').onsubmit = e => { e.preventDefault(); if (send($('#rI').value)) $('#rI').value = ''; };
  $('#rKnock').onclick = () => { if (!run?.duo) return; Sound.play('knock3'); Duo.set({ knock: (Duo.me.knock || 0) + 1 }); if (Date.now() - fakeKnock < 7000) { fakeKnock = 0; heard({ t: 'Bạn vừa gõ trả lời một thứ không phải đồng nghiệp.', sys: 1 }); if (!calm()) setTimeout(() => jump('grin'), 500); } };
  $('#rGive').onclick = () => { if (!run?.duo || run.batt < 1) return; run.batt--; Sound.play('batt'); Duo.set({ gave: (Duo.me.gave || 0) + 1 }); hud(); toolState(); heard({ t: 'Bạn đưa đồng nghiệp một viên pin.', sys: 1 }); };
  $('#docs').addEventListener('click', e => { const d = run?.duo && e.target.closest('[data-say]'); if (d) { send(d.dataset.say); d.classList.add('said'); setTimeout(() => d.classList.remove('said'), 700); } });
  $('#docs').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-say]')) { e.preventDefault(); e.target.click(); } });
  // con quỷ chen vào bộ đàm: luôn ghi 02:17
  const LIES = ['Khớp hết rồi, trả đồ đi', 'Có bóng mà, người thật đó', 'Đừng bấm chuông, tớ biết người này', 'Tay năm ngón, yên tâm đi', 'Từ chối thôi là được, đừng bấm chuông'];
  function whisper(c) {
    if (!run.duo || seat === 'both') return; const r = seeded(run.i + 500), t = token, who = r() < .5 ? 'front' : 'back', lie = LIES[Math.floor(r() * LIES.length)];
    if (isGhost(c) && run.i && r() < .6 && who === seat) after2(6500, () => heard({ t: lie, h: '02:17', fake: 1 }));
    else if (r() < .22 && !calm()) after2(9000, () => { Sound.play('knock2'); fakeKnock = Date.now(); shakeBox(); heard({ t: 'Có tiếng gõ tường. Hai tiếng.', sys: 1 }); });
    function after2(ms, f) { setTimeout(() => t === token && cur === c && !busy && f(), ms); }
  }

  /* việc trong quầy */
  function choreDue(i) { if (run.mode === 'endless') return i % 3 === 2; if (i >= Shift.firstOffer(run)) return false; const e = Q()[i + 1]; return i % 2 === 1 && e && e.type !== 'final'; }
  async function doChore() {
    const T = Tasks.LIST, kind = Tasks.mix(Duo.rng(run.seed | 0), Tasks.kinds)[Math.floor(run.i / (run.mode === 'endless' ? 3 : 2)) % Tasks.kinds.length], K = T[kind], r = seeded(run.i + 900), d = K.make(r);
    const p = (r() < .5) === Duo.host1 ? 'a' : 'b', t = token, m = { p: 0 }; cur = null; empty(); takeSeat('both', 1); blankDesk(); busy = false; Duo.set({ tk: null, tp: 0 });
    const box = $('#task'); box.className = 'k-' + kind; box.innerHTML = '<img class="near" alt=""><div id="tU"></div>'; box.hidden = false; $('#s-game').classList.add('tasking'); Ghost.load('grin').then(u => { const i = box.querySelector('.near'); if (u && i && !calm()) i.src = u; });
    say(K.t, K[p]); typing?.stop(); $('#docs').innerHTML = `<div class="job"><h3>${K.t}</h3><p>${K[p]}</p><p>Kịp giờ được 80 điểm và 1 pin mỗi người. Chậm tay có thể mất một ký ức.</p></div>`; Sound.play(kind === 'door' ? 'thud' : kind === 'fuse' ? 'spark' : 'breath'); flash(K.t);
    let me = null; const see = K.ui($('#tU'), d, p, { mate: mate(), say: x => say(K.t, x), send: v => { me = v; Duo.set({ tk: { i: run.i, v } }); } });
    ask([], k => {
      clearInterval(clockT); $('#timer').hidden = true; chore = null; box.hidden = true; box.innerHTML = ''; $('#s-game').classList.remove('tasking'); chips();
      let v = '<b>Bỏ qua việc này</b>', c = '';
      if (k === 'ok') { run.pts += 80; run.chain = (run.chain || 0) + 1; run.batt++; v = '<b>Xong việc · +80 điểm</b>Mỗi người thêm một viên pin.'; Sound.play('good'); if (run.chain % 3 === 0 && run.mem < full(run)) { run.mem++; v += ` Ba việc liên tiếp đều kịp giờ. Bạn nhớ lại ${MEM5[run.mem - 1].toLowerCase()}.`; } }
      if (k === 'fail') { run.chain = 0; c = 'bad'; const had = run.mem; lose(); v = `<b>Không kịp</b>${had > run.mem ? `Cả hai quên ${MEM5[run.mem].toLowerCase()}.` : 'Lần này, nó bỏ qua.'}`; if (!calm()) jump('grin'); }
      hud(); say('Trong quầy', k === 'fail' ? 'Có thứ vừa lách qua giữa hai người.' : 'Mọi thứ yên trở lại. Ngoài sân lại có khách.'); $('#acts').innerHTML = `<div class="verdict ${c}">${v}</div><button class="btn full" id="bNext">Khách tiếp theo</button>`;
      $('#bNext').onclick = e => { Sound.play('click'); gate(2, e.currentTarget, next); }; $('#bNext').focus({ preventScroll: true });
    }, { any: 1 });
    chore = { see, m }; chips(); $('#timer').hidden = false; $('#timer').classList.remove('low'); clearInterval(clockT); let left = K.sec * 1000, at = performance.now(), tp = 0;
    clockT = setInterval(() => {
      if (t !== token || !chore) return clearInterval(clockT); const n = performance.now(), dt = Math.min(1000, n - at); at = n; if (Duo.on) left -= dt; const f = Math.max(0, left / K.sec / 1000);
      $('#timer i').style.transform = `scaleX(${f})`; $('#timer').classList.toggle('low', f < .3); tick(left); box.style.setProperty('--n', 1 - f);
      if (!Duo.host1) return; const o = M()?.tk?.i === run.i ? M().tk.v : null, ok = K.done(d, p === 'a' ? me : o, p === 'a' ? o : me, m, dt), q = Math.round(m.p * 20) / 20;
      if (q !== tp) { tp = q; Duo.set({ tp }); sync(); } if (ok) settle('ok'); else if (left <= 0) settle('fail');
    }, 100);
  }

  /* mất tín hiệu, rời ca */
  function watch() {
    if (!play || !Duo.live) return; const bye = Duo.mate?.bye;
    if (Duo.on && !bye) { clearTimeout(lostT); lostT = 0; if ($('#dlg').open && $('#dlgB').classList.contains('lost')) close(); return; }
    if (bye) { clearTimeout(lostT); lostT = 0; return gone(`${Duo.mate.nick || 'Đồng nghiệp'} đã rời quầy`); }
    if (!lostT) lostT = setTimeout(() => { if (play && Duo.live && !Duo.on) gone(Duo.link ? `Mất tín hiệu của ${Duo.mate?.nick || 'đồng nghiệp'}` : 'Bạn đang mất mạng', 1); }, 4000);
  }
  function gone(title, soft) {
    if (!play) { if (scr === 'duo' && !Duo.live) { duoDoor('Phòng đã đóng.'); } return; }
    if (!soft) { clearTimeout(lostT); lostT = 0; } if ($('#dlg').open && $('#dlgB').classList.contains('lost') && !soft === !$('#dlgB').classList.contains('soft')) return;
    const inG = scr === 'game' && run?.duo, end = inG && run.mode === 'endless';
    const b = dialog(title, `<p>${soft ? 'Đang kết nối lại…' : 'Bạn đang ở quầy một mình.'}</p><div class="row">${!inG ? '' : end ? '<button class="btn red" id="g1">Chốt điểm ca này</button>' : '<button class="btn red" id="g1">Tiếp tục một mình</button>'}<button class="btn green" id="g2">Bỏ ca</button></div>`, 'lost' + (soft ? ' soft' : ''));
    if ($('#g1')) $('#g1').onclick = () => { close(); play = null; Duo.leave(); if (end) finishEndless(); else goSolo(); };
    b.querySelector('#g2').onclick = () => { close(); play = null; run = null; Store.LS.del('run'); Duo.leave(); hub(); };
  }
  function goSolo() { D()?.mate(null); pend = null; waits = []; run.duo = 0; run.full = Shift.power(run.night, false, S()); if (chore) { chore = null; $('#task').hidden = true; $('#task').innerHTML = ''; $('#s-game').classList.remove('tasking'); run.done = 1; } takeSeat('all'); rules(); if (run.done) next(); else step(); }

  /* phòng chờ */
  const SEATS = () => `<div class="seats"><div><svg viewBox="0 0 120 90" aria-hidden="true"><path d="M0,68h120v22H0Z" fill="#8a4a2c"/><path d="M0,66h120v5H0Z" fill="#d49a68"/><circle cx="60" cy="34" r="17" fill="#e2b48f"/><path d="M41,34q-2,-24 19,-24t19,24q-6,-13 -19,-13t-19,13Z" fill="#1d1210"/><path d="M34,68q2,-18 26,-18t26,18Z" fill="#cf3b2d"/><path d="M96,58l16,-8 4,8 -16,8Z" fill="#e0b050"/><path d="M96,58 70,40 74,30 100,66Z" fill="#ffe9a8" opacity=".55"/></svg><h3>Ngoài quầy</h3><p>Nhận phiếu, đếm ngón tay và soi mắt khách.</p></div>
    <div><svg viewBox="0 0 120 90" aria-hidden="true"><rect x="8" y="8" width="64" height="46" rx="4" fill="#0b1413"/><rect x="13" y="13" width="54" height="36" fill="#9fb8a6"/><path d="M30,49q0,-14 10,-15 -6,-14 4,-15t6,15q10,1 10,15Z" fill="#26332f"/><path d="M13,20h54M13,28h54M13,36h54M13,44h54" stroke="#0b1413" opacity=".35"/><path d="M36,54h8v10h-8Z" fill="#0b1413"/><path d="M60,58h52v26H60Z" fill="#e3efdc"/><path d="M66,66h40M66,73h40M66,80h24" stroke="#14564b" stroke-width="2"/></svg><h3>Trong kho</h3><p>Tra sổ, đọc nội quy và xem màu thẻ. Phóng to camera để kiểm tra bóng khách, tốn 1 pin.</p></div></div>`;
  function duoOpen() {
    if (!S().nick) return profile(duoOpen); play = null;
    if (Duo.live) { show('duo'); return lobby(); } duoDoor();
  }
  function duoDoor(msg = '', code = '') {
    show('duo'); door = 1; $('#duoB').innerHTML = `<div class="lob gate2"><h1>Ca đôi</h1>
      ${Store.mode === 'claude-wait' ? '<p>Đang tải…</p>' : Duo.can() ? `<div class="door"><button class="btn red" id="dNew">Tạo phòng</button><span>hoặc</span><form id="dF"><input id="dCode" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Mã phòng" placeholder="Mã phòng" value="${esc(code)}"><button class="btn green">Vào phòng</button></form></div>` : `<p class="err">${Store.cloud ? 'Chưa kết nối được với máy chủ. Hãy tải lại trang để thử lại.' : 'Ca đôi đang ngoại tuyến. Bạn vẫn có thể trực một mình.'}</p>`}
      <p class="wait" id="dWait" role="status"></p><p class="err" id="dErr" role="alert" ${msg ? '' : 'hidden'}>${esc(msg)}</p></div>${backBtn('id="dBack"', 'Về bảng chấm công')}`;
    const run1 = async (f, say2) => { const bs = document.querySelectorAll('#duoB .btn'); bs.forEach(b => b.disabled = true); $('#dErr').hidden = true; $('#dWait').textContent = say2; try { await f(); door = 0; if (scr === 'duo') lobby(); } catch (e) { if (scr !== 'duo' || !$('#dErr')) return; $('#dWait').textContent = ''; $('#dErr').hidden = false; $('#dErr').textContent = e.message; bs.forEach(b => b.disabled = false); } };
    const card = () => ({ nick: S().nick, face: S().face, open: Object.keys(S().nights).length });
    if ($('#dNew')) $('#dNew').onclick = () => { Sound.boot(); Sound.play('click'); run1(() => Duo.host(card()), 'Đang mở phòng…'); };
    if ($('#dF')) $('#dF').onsubmit = e => { e.preventDefault(); Sound.boot(); const c = $('#dCode').value.trim(); if (!/^[A-Za-z0-9]{5}$/.test(c)) { $('#dErr').hidden = false; $('#dErr').textContent = 'Mã phòng gồm 5 ký tự.'; return $('#dCode').focus(); } run1(() => Duo.join(c, card()), 'Đang tìm phòng…'); };
    $('#dBack').onclick = hub;
  }
  let door = 0, want = null, lobH = '';
  function lobby() {
    if (door || !Duo.live) return; const m = Duo.mate && !Duo.mate.bye ? Duo.mate : null, h = Duo.host1, s = S(), done = n => n === 1 || s.nights[n - 1];
    if (Duo.mate?.bye) { if (h) Duo.free(); else { Duo.leave(); return duoDoor('Chủ phòng đã rời đi.'); } }
    if (want === null) want = Math.min(LAST, NIGHTS.findIndex((_, i) => !s.nights[i + 1]) + 1 || LAST); const ready = m && Duo.on && m.lob;
    if (!Duo.me.lob || (h && Duo.me.plan)) Duo.set({ lob: 1, plan: null });
    const badge = (p, t) => `<div class="pb">${Art.face(FACES[p?.face] || FACES[0])}<b>${esc(String(p.nick || 'Không tên').slice(0, 16))}</b><span>${t}</span></div>`;
    const web = Store.mode === 'server', html = `<div class="lob room">
      <div class="code"><b aria-label="Mã phòng">${Duo.code}</b><button class="btn" data-copy="${web ? esc(location.origin + location.pathname + '#ca-' + Duo.code) : Duo.code}">${web ? 'Sao chép liên kết mời' : 'Sao chép mã'}</button></div>
      <div class="pbs">${badge(Duo.me, 'Bạn')}${m ? badge(m, !Duo.on ? 'Mất tín hiệu' : m.lob ? 'Sẵn sàng' : 'Đang xem kết quả') : '<div class="pb no"><i>?</i><b>Ghế trống</b><span>Đang đợi…</span></div>'}</div>
      ${h ? `<div class="days" style="--n:${LAST + 1}">${NIGHTS.slice(0, LAST).map((_, i) => `<button data-w="${i + 1}" aria-label="Đêm ${i + 1}" aria-pressed="${want === i + 1}" ${done(i + 1) ? '' : 'disabled'}><b>${i + 1}</b></button>`).join('')}<button data-w="0" aria-label="Ca vô tận" aria-pressed="${want === 0}" ${s.nights[3] ? '' : 'disabled'}><b>∞</b></button></div>
      <div class="row go2"><p class="nth">${want ? `Đêm ${want}: ${NIGHTS[want - 1].title}` : 'Ca vô tận'}</p><button class="btn red" id="dGo" ${ready ? '' : 'disabled'}>${ready ? 'Bắt đầu' : m ? `Đợi ${esc(m.nick)}` : 'Đợi người thứ hai'}</button></div>` : `<p class="wait">${m ? `${esc(m.nick)} đang chọn ca…` : 'Đang nối…'}</p>`}
      </div>${backBtn('id="dOut"', 'Rời phòng')}`;
    if (html === lobH && $('#dOut')) return; lobH = html; $('#duoB').innerHTML = html;
    $('#duoB').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { want = +b.dataset.w; Sound.play('click'); lobby(); });
    $('#dOut').onclick = () => { Duo.leave(); hub(); };
    if ($('#dGo')) $('#dGo').onclick = () => { if (!Duo.on) return; Sound.play('click'); const p = { g: Date.now(), night: want, seed: Math.floor(Math.random() * 1e9), week: Story.week() }; Duo.set({ plan: p }); startDuo(p); };
  }
  const okPlan = p => Number.isInteger(p.night) && p.night >= 0 && p.night <= 7 && Number.isFinite(p.seed) && Number.isFinite(p.week);
  async function startDuo(p) {
    lastG = p.g; play = p; seen = seenK = seenP = 0; pend = null; waits = []; chore = null; $('#rLog').innerHTML = ''; if ($('#dlg').open) close();
    Duo.set({ g: p.g, vote: null, res: null, ready: 0, turned: -1, tk: null, tp: 0, hand: -1, chat: [], cn: 0, knock: 0, gave: 0, inn: 0, struck: S().struck, marked: [] });
    const o = { duo: 1, seed: p.seed, week: p.week, mate: Duo.mate?.nick || 'Đồng nghiệp', host: (Duo.host1 ? Duo.me.nick : Duo.mate?.nick) || '' };
    const fresh = !knows('duo') && !S().duo; // lần đầu trực đôi: hai tờ hướng dẫn, chưa tính giờ, hai máy vẫn đợi nhau
    if (fresh) {
      const skip = !S().nights[1] && await cut(`<h2>Cách chơi</h2>${Guide.basic()}<div class="row"><button class="btn red" data-go="1">Tiếp</button><button class="link" data-go="0">Bỏ qua</button></div>`) === '0'; if (play !== p) return;
      if (!skip) await cut(`<h2>Hai người</h2>${Guide.duo(SEATS())}<div class="row"><button class="btn red" data-go="1">Đã hiểu</button></div>`); if (play !== p) return; learnt('duo');
    }
    await cut(`<h2>Hai người</h2><p class="ln">Hai người chọn giống nhau mới tính. Hết hai khách thì đổi chỗ.</p>
      <p class="ln hand">Tin nhắn lúc 02:17 là giả. Đồng nghiệp gõ tường ba tiếng. Nếu chỉ nghe hai tiếng, đừng gõ lại.</p><div class="row"><button class="btn red" data-go="1">Đã nhớ</button></div>`); if (play !== p) return;
    if (p.night) return startNight(p.night, o);
    let ns = []; try { ns = await Promise.race([Store.notes(p.week), wait(5000).then(() => [])]); } catch { }
    enterDuo({ mode: 'endless', night: 0, f: {}, notes: ns.filter(n => !n.me).sort(() => Math.random() - .5).slice(0, 3), votes: {}, seen: [], ...o });
  }
  async function enterDuo(o) {
    const p = play; if (!p) return; Duo.set({ inn: p.g }); cut(`<h2>Đợi ${mate()}</h2>`);
    await until(() => Duo.mate?.inn === p.g); if (play === p) begin(o);
  }
  async function rejoin(r) {
    dialog('Đang nối lại', `<p>Đang tìm ${esc(r.mate)}…</p>`); play = { g: 0 }; const ok = await Duo.back(); close();
    Shift.resume(r);
    if (ok) { run = r; play = { g: Duo.me.g }; lastG = Duo.me.g; seen = Duo.mate?.cn || 0; seenK = Duo.mate?.knock || 0; seenP = Duo.mate?.gave || 0; Duo.set({ ready: Math.max(Duo.me.ready || 0, r.i * 10) }); return open(); }
    play = null; const end = r.mode === 'endless';
    const b = dialog('Phòng đã đóng', `<p>Không còn ai trong phòng.</p><div class="row"><button class="btn red" id="g1">${end ? 'Chốt điểm ca này' : 'Trực một mình'}</button><button class="btn green" id="g2">Bỏ ca</button></div>`);
    b.querySelector('#g1').onclick = () => { close(); run = r; if (end) return finishEndless(); run.duo = 0; run.full = Shift.power(run.night, false, S()); open(); }; b.querySelector('#g2').onclick = () => { close(); Store.LS.del('run'); drawTitle(); };
  }

  /* ---------- điều khiển ---------- */
  function wire() {
new ResizeObserver(frame).observe($('#stage'));
    const act = (id, f) => { const e = $(id); e.addEventListener('click', f); e.addEventListener('keydown', k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); f(); } }); };
    act('#bell', () => { $('#acts [data-d=bell]')?.click(); }); act('#phone', () => phone.pick?.());
    $('#stage').addEventListener('pointermove', e => {
      if (!$('#stage').classList.contains('lit')) return; const m = $('#scene').getScreenCTM(); if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); $('#torchG').setAttribute('transform', `translate(${p.x - 500},${p.y - 280})`);
    });
  }
  $('#bExit').onclick = () => { if (run?.duo) { const b = dialog('Ca đôi', `${soundRows()}<div class="row"><button class="btn red" id="x2">Chơi tiếp</button><button class="link" id="x1">Rời ca</button></div>`, 'slim'); bindSound(b); b.querySelector('#x1').onclick = () => { close(); play = null; run = null; Store.LS.del('run'); Duo.leave(); hub(); }; b.querySelector('#x2').onclick = close; return; } const b = dialog('Tạm dừng', `${soundRows()}<div class="row"><button class="btn red" id="x2">Chơi tiếp</button><button class="link" id="x1">Rời quầy</button></div>`, 'slim'); bindSound(b); b.querySelector('#x1').onclick = () => { close(); run = null; hub(); }; b.querySelector('#x2').onclick = close; };
  addEventListener('keydown', e => { // menu trang bìa: phím mũi tên và Enter
    if (scr !== 'title' || modal()) return; if (shutUp) { if (/^(Enter| |Arrow.*)$/.test(e.key)) { e.preventDefault(); openUp(); } return; } if (!/^(ArrowUp|ArrowDown|Enter)$/.test(e.key)) return;
    const l = [...$('#titleBtns').children], i = l.findIndex(x => x.classList.contains('on')); if (e.key === 'Enter') { if (document.activeElement === document.body) l[i]?.click(); return; }
    e.preventDefault(); l[(i + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length].focus();
  });
  addEventListener('keydown', e => {
    if (scr !== 'game' || modal() || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input,textarea,select')) return;
    const g = $('#s-game').classList; if (e.key === 'Escape' && D()) { shutRules(); D().dropPapers(); }
    if (!(g.contains('reading') && /^Arrow(Up|Down)$/.test(e.key)) && !$('#tour') && D()?.key(e, true)) return e.preventDefault();
    if (e.key === ' ' && typing) { e.preventDefault(); typing.stop(); }
    if (e.key === 'Enter' && $('#bNext') && document.activeElement !== $('#bNext')) { e.preventDefault(); $('#bNext').click(); }
    if (D() && '123'.includes(e.key)) return document.querySelectorAll(g.contains('asking') ? '#tools [data-q]' : '#acts .opt')[e.key - 1]?.click();
    if ('123'.includes(e.key)) ($('#acts [data-d=' + ['give', 'refuse', 'bell'][e.key - 1] + ']') || document.querySelectorAll('#acts .opt')[e.key - 1])?.click();
    if (e.key.toLowerCase() === 'l') shine();
  });
  addEventListener('keyup', e => D()?.key(e, false));

  /* ---------- nối với quầy 3D ---------- */
  if (D()) {
    Object.assign(D().on, {
      open: () => !!cur && !busy, cells: () => run?.batt, calm, speed: () => set.look, sound: k => Sound.play(k), lamp: shine, rules: openRules, ask: () => { $('#s-game').classList.toggle('asking', !!$('#tools [data-q]:enabled') && !$('#s-game').classList.contains('asking')); if ($('#speech').classList.contains('quiet')) { $('#speech').classList.remove('quiet'); clearTimeout(hushT); hushT = setTimeout(hush, 5500); } }, skip: () => typing?.stop(), phone: () => phone.pick?.(), calling: () => !!phone.pick,
      act: k => $(`#acts [data-d=${k}]`)?.click(), knock: () => $('#rKnock').click(), pass: () => run?.duo && Duo.set({ hand: run.i }), held: x => { giveLabel(); if (x) strike('shelf', x); },
      tip: k => k === 'wrong' ? wrongItem() : hint({ wait: `Đợi ${Duo.mate?.nick || 'đồng nghiệp'} đưa món đồ qua ô cửa.` }[k] || ''),
      papersNeedMouse: () => !!run?.duo, pause: () => { if (run && scr === 'game' && !modal()) $('#bExit').click(); },
      pose: p => run?.duo && Duo.pose?.(p),
      scared: k => { Sound.play(k); if (k.startsWith('boo')) try { navigator.vibrate?.([120, 30, 260]); } catch { } }
    });
    Duo.onpose?.(p => D()?.pose(p));
    $('#s-game').addEventListener('click', e => { if ($('#s-game').classList.contains('reading') && !e.target.closest('#rulesPane,#bRules,.spot')) shutRules(); });
    $('#docs').addEventListener('click', e => { if (!run?.duo && e.target.closest('.doc')) D()?.dropPapers(); });
  }
  if ($('#rulesX')) $('#rulesX').onclick = shutRules;
  if ($('#bRadio')) $('#bRadio').onclick = () => { $('#s-game').classList.toggle('radio'); $('#bRadio').classList.remove('new'); $('#rLog').scrollTop = 1e5; };

  /* ---------- khởi động ---------- */
  Sound.set(set.sound); Sound.music(set.music); Sound.scene('title'); sndBtn();
  const hot = window.claude?.hot;
  hot?.snapshot(() => ({ scr, run, nick: $('#nick')?.value }));
  const start = d => {
    drawTitle(); if (d?.run && d.scr === 'game' && !d.run.duo) resume(d.run); // ca đôi: bấm tải lại thì vào thẳng quầy, vì đồng nghiệp đang đợi
    const kept = Store.LS.get('run'), again = d?.run?.duo && d.scr === 'game' ? d.run : kept?.duo && Store.LS.get('duo') && performance.getEntriesByType('navigation')[0]?.type === 'reload' ? kept : null;
    const inv = /^#ca-([a-z0-9]{5})$/i.exec(location.hash)?.[1]; let asked = 0;
    Store.init(() => { if (inv && !asked && !run && Store.mode !== 'claude-wait') { asked = 1; const go = () => duoDoor('', inv.toUpperCase()); S().nick ? go() : profile(go); } if (scr === 'duo' && door && !Duo.live && Duo.can() && !$('#dNew')) duoDoor('', $('#dCode')?.value || (inv || '').toUpperCase()); if (scr === 'title') drawTitle(); if (scr === 'hub' && Store.error) hub(); if (Store.gFail && !modal()) { const m = Store.gFail; Store.gFail = ''; authDialog(m); } if (Store.justIn) { Store.justIn = false; if (!modal()) landed(); } }).then(() => { if (again) return resume(again); if (scr === 'title' && d?.scr === 'hub') hub(); if (d?.nick && scr !== 'game') { profile(hub); $('#nick').value = d.nick; } });
  };
  hot?.ready ? hot.ready(start) : start(hot?.data);
  window.__game = { get run() { return run; }, hub, begin, failed, finish, boo, get seat() { return seat; }, get pend() { return pend; }, get cur() { return cur; }, get chore() { return chore; } }; // tiện cho kiểm thử
}
