/* Hướng dẫn cho người mới.
   basic(), duo(ghế)  tờ cách chơi, dùng trong hộp thoại và trước ca đôi đầu tiên
   keys()             bảng phím của quầy 3D, tự ẩn trên máy cảm ứng
   touch()            cách chạm của quầy 3D, chỉ hiện trên máy cảm ứng
   tour(bước, xong)   làm sáng từng chỗ trên màn hình thật; mỗi bước: [bộ chọn, tiêu đề, lời] */
const Guide = (() => {
  const in3D = () => !!window.World?.desk;
  const row = (k, v, c = '') => `<dt>${k}</dt><dd class="${c}">${v}</dd>`;
  const body = 'M34,96q0,-26 18,-29q-10,-9 -10,-24q0,-19 18,-19t18,19q0,15 -10,24q18,3 18,29Z';
  const wall = shade => `<svg viewBox="0 0 120 96" aria-hidden="true"><path d="M0,0h120v96H0Z" fill="#2f6b60"/><circle cx="66" cy="44" r="42" fill="#ffe9a8" opacity=".8"/>${shade ? `<path d="${body}" transform="translate(20,-7)" fill="#1c3b36" opacity=".75"/>` : ''}<path d="${body}" fill="#7c2f2a"/><circle cx="60" cy="43" r="15" fill="#e2b48f"/></svg>`;
  const basic = () => `<div class="how">
    <section><div class="cmp"><div class="doc stub"><h3>Phiếu</h3><dl>${row('Số', '0388', 'no off')}${row('Món đồ', 'Chìa khoá')}</dl></div><div class="doc book"><h3>Sổ quầy</h3><dl>${row('Số', '0338', 'no off')}${row('Món đồ', 'Chìa khoá')}</dl></div></div>
      <h3>Đối chiếu giấy tờ</h3><p>So số phiếu, họ tên và món đồ. Ở đây, phiếu ghi 0388, sổ ghi 0338. Dù cùng là chìa khoá, bạn vẫn phải từ chối.</p></section>
    <section><div class="cmp"><figure>${wall(1)}<figcaption>Có bóng</figcaption></figure><figure>${wall(0)}<figcaption>Không có bóng</figcaption></figure></div>
      <h3>Nhìn bức tường sau lưng khách</h3><p>Mỗi lần soi tốn 1 pin. Nếu tường vẫn trống, hãy coi chừng. Đọc nội quy đêm nay trước khi bấm chuông.</p></section>
    <section><h3>Ba cách xử lý</h3>${in3D() ? '<ul><li><b>Trả đồ</b>Nếu được phép trả, vào kho lấy món có số trùng với sổ. Mang ra quầy, nhìn vào khách rồi đưa đồ.</li><li><b>Đóng dấu</b>Để từ chối khi phiếu sai hoặc nội quy cấm trả.</li><li><b>Bấm chuông</b>Khi khách có dấu hiệu nguy hiểm ghi trong nội quy.</li></ul></section>' : `<ul><li><span class="btn green">Trả đồ</span>Phiếu khớp và được phép trả.</li><li><span class="btn red">Từ chối</span>Phiếu sai hoặc nội quy cấm trả.</li><li><span class="btn brass">Bấm chuông</span>Khách có dấu hiệu nguy hiểm ghi trong nội quy.</li></ul></section>`}
    <section><h3>Chỉ tiêu và tiền thưởng</h3><p>Mỗi lượt đúng mang về 10.000 ₫. Mỗi lượt sai bị trừ tối đa 10.000 ₫ và mất một ký ức. Hết ký ức hoặc thiếu doanh thu khi đóng quầy, bạn phải trực lại.</p><p>Đạt chỉ tiêu và qua đêm, bạn được thưởng 20.000 ₫. Riêng đêm 7, doanh thu chỉ tính thưởng.</p><h3>Đọc kỹ nét chữ</h3><p>Từ đêm 3, khi thấy nút Soi chữ, bạn có thể dùng 1 pin để xem vết hằn trên giấy. Nếu nghi một dòng là giả, hãy gạch bỏ.</p></p></section></div>`;
  const duo = seats => `${seats}<div class="how">
    <section><h3>Bộ đàm</h3><p>Bấm vào một dòng trên phiếu hoặc sổ để gửi qua bộ đàm. Cả hai phải chọn cùng một cách xử lý.</p></section>${in3D() ? `
    <section><h3>Chuyển đồ qua ô cửa</h3><p>Người trong kho tìm đúng số ghi trong sổ rồi đặt món đồ vào ô cửa. Người ngoài quầy nhận lấy, quay lại và đưa tận tay khách.</p></section>` : ''}
    <section><h3>Việc chung</h3><p>Hai người sẽ thấy hai phần việc khác nhau. Làm kịp giờ, cả đội được 80 điểm và mỗi người thêm 1 pin. Hoàn thành ba việc liên tiếp đúng hạn để lấy lại một ký ức.</p></section></div>`;
  const KEYS = [['W A S D', 'Di chuyển'], ['Chuột', 'Nhìn quanh'], ['Chuột trái', 'Dùng vật trước mặt'], ['E', 'Cầm, dùng hoặc đưa đồ'], ['C', 'Xem hoặc cất giấy tờ'], ['R', 'Đọc hoặc cất nội quy'], ['L', 'Cầm đèn, nhấn lần nữa để soi'], ['Chuột phải', 'Soi khi đang cầm đèn'], ['Q', 'Đặt lên quầy hoặc cất lại'], ['1 2 3', 'Chọn lời đáp'], ['Space', 'Hiện trọn câu thoại'], ['Enter', 'Tiếp tục'], ['Esc', 'Hạ giấy tờ, hiện con trỏ']];
  const TOUCH = [['Cần tròn', 'Đi'], ['Vuốt màn hình', 'Nhìn quanh'], ['Chạm vào đồ', 'Cầm, dùng, đưa']];
  const touch = () => `<dl class="kb tc">${TOUCH.map(([k, v]) => `<div><dt>${v}</dt><dd>${k}</dd></div>`).join('')}</dl>`;
  const keys = () => `<dl class="kb">${KEYS.map(([k, v]) => `<div><dt>${v}</dt><dd>${(/^\S( \S)+$/.test(k) ? k.split(' ') : [k]).map(x => `<kbd>${x}</kbd>`).join('')}</dd></div>`).join('')}</dl>`;

  // phần tử đầu tiên trong danh sách bộ chọn đang thật sự nhìn thấy được
  const seen = e => !!e?.offsetWidth && (e.checkVisibility?.({ visibilityProperty: true }) ?? true);
  const find = sel => { const l = [].concat(sel); for (let i = 0; i < l.length; i++) for (const e of document.querySelectorAll(l[i])) if (seen(e)) return [e, i]; return [null, -1]; };

  let on = null;
  function stop() { if (!on) return; clearInterval(on.t); removeEventListener('resize', on.place); on.d.remove(); on = null; }
  function tour(steps, done) {
    stop(); steps = steps.filter(x => find(x[0])[0]); const d = document.createElement('dialog'); d.id = 'tour'; d.setAttribute('aria-labelledby', 'trT');
    d.innerHTML = '<div class="hole"></div><div class="coach"><small></small><h2 id="trT"></h2><p></p><div class="row"><button class="btn red" id="trN"></button><button class="link" id="trX">Bỏ qua</button></div></div>';
    document.body.append(d); const hole = d.firstChild, tip = d.lastChild, $ = s => d.querySelector(s); let i = -1, el = null, sel = '';
    const place = () => {
      if (!seen(el)) el = find(sel)[0]; if (!el) return; // chỗ bấm trong cảnh 3D đi theo góc nhìn, có lúc bị tạo lại
      const r = el.getBoundingClientRect(), W = Fit.w - Fit.right, H = innerHeight, g = 6, w = tip.offsetWidth, h = tip.offsetHeight, m = 12;
      const x0 = Math.max(4, r.left - g), y0 = Math.max(4, r.top - g), x1 = Math.min(W - 4, r.right + g), y1 = Math.min(H - 4, r.bottom + g, el.id === 'docs' ? document.querySelector('#acts').getBoundingClientRect().top - 2 : H); // giấy tờ cuộn bên dưới ba nút
      Object.assign(hole.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
      const cx = Math.min(W - w - m, Math.max(m, (x0 + x1 - w) / 2)), cy = Math.min(H - h - m, Math.max(m, (y0 + y1 - h) / 2));
      const [x, y] = H - y1 > h + 2 * m ? [cx, y1 + m] : y0 > h + 2 * m ? [cx, y0 - h - m] : W - x1 > w + 2 * m ? [x1 + m, cy] : x0 > w + 2 * m ? [x0 - w - m, cy] : [cx, H - h - m];
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    };
    const go = () => {
      if (++i >= steps.length) { stop(); return done(); }
      const [s, t, p] = steps[i], [e, hit] = find(s); if (!e) return go();
      sel = s; el = e; if (!el.matches('.spot')) el.scrollIntoView({ block: 'nearest' });
      $('small').textContent = `${i + 1}/${steps.length}`; $('h2').textContent = t; $('p').textContent = [].concat(p)[hit] || [].concat(p)[0]; $('#trN').textContent = i === steps.length - 1 ? 'Nhận khách' : 'Tiếp'; $('#trX').hidden = i === steps.length - 1; place();
    };
    $('#trN').onclick = () => { Sound.play('click'); go(); }; const quit = () => { stop(); done(); }; $('#trX').onclick = quit; d.addEventListener('cancel', e => { e.preventDefault(); quit(); });
    d.showModal(); on = { d, place, t: setInterval(place, 250) }; addEventListener('resize', place); go(); $('#trN').focus();
  }
  return { basic, duo, keys, touch, tour, stop };
})();
