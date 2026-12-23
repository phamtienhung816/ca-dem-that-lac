/* Bến trả tiền theo lượt xử lý. Ca truyện chỉ tính giờ lúc có khách:
   cuộc gọi, lời kể, chấm công và việc chung có nhịp riêng. */
window.Shift = (() => {
  /* Chỉ số 0 là ca vô tận, có hạn riêng cho từng khách.
     Cân theo bản 3D: mỗi lần trả đồ mất chừng 7 giây đi lấy, đọc nội quy vẫn tính giờ.
     Người làm kỹ dư khoảng 40% giờ ở đêm 1, còn khoảng 20% ở đêm 6. check-shift.js tính lại các số này. */
  const seconds = [0, 205, 177, 232, 135, 203, 176, 63];
  const goals = [5, 3, 4, 5, 4, 6, 5, 2];
  const cells = [4, 3, 3, 4, 3, 5, 4, 1];
  const lastCall = 15000; // còn ít hơn thế này thì không kịp phục vụ thêm ai
  const goal = night => goals[night] * 10000;
  const duration = (night, duo) => seconds[night] * (duo ? 1500 : 1000);
  const currency = n => (Number(n) || 0).toLocaleString('vi-VN') + '\u00a0₫';
  const stamp = ms => {
    const s = Math.ceil(ms / 1000);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };

  // Số giây chờ của khách thứ i trong ca vô tận. desk: bản 3D, phải đi lấy đồ.
  function patience(i, duo, desk) {
    if (desk) return duo ? Math.max(33, 67 - i) : Math.max(20, 45 - i * .82);
    return duo ? Math.max(26, 60 - i) : Math.max(13, 34 - i * .7);
  }

  function power(night, duo, save) {
    if (duo) return night ? 2 : 3;
    return cells[night] + (night > 1 && save.nf?.[night - 1]?.reserve ? 1 : 0);
  }
  function start(night, duo) {
    return { ms: duration(night, duo), earned: 0 };
  }
  function resume(r) {
    // Bản lưu cũ đã tới 02:17 phải tiếp tục đúng cảnh đó.
    if (r.shift) return;
    r.shift = start(r.night, r.duo);
    if (r.night && r.i >= firstOffer(r)) r.shift.closeAt = firstOffer(r);
  }
  function tick(r, elapsed) {
    r.shift.ms = Math.max(0, r.shift.ms - elapsed);
  }
  function bonus(r) {
    const surplus = r.shift.earned - goal(r.night);
    return surplus < 0 ? 0 : 20000 + 10000 * Math.floor(surplus / 30000);
  }
  function record(r, right, mercy, extra) {
    if (!right && !mercy) return '';
    if (r.night && !r.shift.ms) return ' · Hết giờ tính tiền';
    const before = bonus(r), amount = right ? 10000 : 5000;
    r.shift.earned += amount;
    const plus = bonus(r) - before;
    let cell = '';
    if (extra && right) {
      r.shift.extraOK = (r.shift.extraOK || 0) + 1;
      if (r.shift.extraOK % 3 === 0 && r.batt < r.full) {
        r.batt++;
        cell = ' · +1 pin';
      }
    }
    return ' · +' + currency(amount) + (plus ? ' · Thưởng ' + currency(plus) : '') + cell;
  }
  function pay(save, r) {
    const award = bonus(r);
    save.wallet = (Number(save.wallet) || 0) + award;
    return { earned: r.shift.earned, bonus: award };
  }
  function brief(night, duo, save) {
    const count = power(night, duo, save);
    return '<p class="shiftBrief">' + stamp(duration(night, duo)) + ' nhận khách · ' + count + ' pin' +
      (duo ? ' mỗi người' : '') + '<br>Bến trả 10.000\u00a0₫ mỗi lượt đúng. Đạt ' +
      currency(goal(night)) + ' thưởng 20.000\u00a0₫.</p>';
  }
  function report(r) {
    return '<li><span>Doanh thu</span><b>' + currency(r.shift.earned) + ' / ' + currency(goal(r.night)) +
      '</b></li><li><span>Thưởng vào ví</span><b>+' + currency(bonus(r)) + '</b></li>';
  }
  function hud(r) {
    const cash = document.getElementById('hCash'), time = document.getElementById('hLimit');
    const { ms, earned } = r.shift, target = goal(r.night);
    cash.textContent = earned / 1000 + '/' + target / 1000 + 'k\u00a0₫';
    cash.title = 'Doanh thu ' + currency(earned) + ' / ' + currency(target) + ' · Thưởng ' + currency(bonus(r));
    cash.setAttribute('aria-label', cash.title);
    cash.classList.toggle('met', earned >= target);
    time.textContent = r.night ? stamp(ms) : '∞';
    time.classList.toggle('low', !!r.night && ms <= 30000);
    time.title = r.night ? 'Giờ nhận khách còn lại' : 'Giới hạn riêng cho từng khách';
    time.setAttribute('aria-label', time.title + ' ' + time.textContent);
  }

  // Dùng số lượt tăng dần cho cả lời mời và khách làm thêm. Phiếu bầu,
  // kết quả, ghế và lần kết nối lại trong ca đôi đều tra theo số này.
  const offer = { type: 'offer', time: '02:16' };
  const extra = { type: 'c', time: '02:16', extra: true };
  const firstOffer = r => Story.NIGHTS[r.night - 1].q.length - 1;
  function enter(r) {
    if (!r.night || r.shift.closeAt != null) return;
    const delta = r.i - firstOffer(r);
    if (delta >= 0 && delta % 2 === 0 && r.shift.ms < lastCall) r.shift.closeAt = r.i;
  }
  function queue(r) {
    const original = Story.NIGHTS[r.night - 1].q;
    if (r.i < original.length - 1) return original;
    const q = original.slice(0, -1), end = r.shift.closeAt ?? r.i + 1;
    for (let i = q.length; i < end; i++) q.push((i - original.length + 1) % 2 ? extra : offer);
    q.push(original.at(-1));
    return q;
  }
  function prompt(r) {
    const remaining = goal(r.night) - r.shift.earned;
    const note = remaining > 0 ? 'Còn thiếu ' + currency(remaining) + ' để nhận thưởng.' :
      'Thưởng ' + currency(bonus(r)) + '. Cứ thêm 30.000\u00a0₫, thưởng thêm 10.000\u00a0₫.';
    return note + ' Đúng 3 khách thêm được 1 pin.';
  }
  function visitor(r, random) {
    const { date, rules } = Story.NIGHTS[r.night - 1];
    // Hết pin thì không gặp khách phải soi mới biết. Ca đôi, hai máy phải ra cùng một khách
    // nên không nhìn pin được: khách kiểu đó chỉ tới đầu mỗi nhóm ba, ngay sau lượt thưởng pin.
    const dark = r.duo ? (r.i - firstOffer(r) - 1) % 6 !== 0 : !r.batt;
    // Mức 0 không sinh luật ẩn tuần. Chỉ nhận khách có dấu hiệu đã học.
    for (let i = 0; i < 40; i++) {
      const c = Story.gen(0, random), age = Story.DATE - c.tk.date;
      if (c.noShadow && !rules.includes(2) || c.fingers > 5 && !rules.includes(5) ||
          c.glow && !rules.includes(9) || c.red && !rules.includes(7) ||
          c.pay && !rules.includes(8) || age > 7 && !rules.includes('p2')) continue;
      if (dark && (c.noShadow || c.glow)) continue;
      c.tk.date = c.bk.date = Math.max(1, date - age);
      if (age > 7) c.why = 'Gửi ngày ' + c.tk.date + ', nay là ngày ' + date + '. Quá 7 đêm.';
      c.extra = true;
      return c;
    }
    // Nguồn ngẫu nhiên bất thường cũng không thể giữ quầy trong vòng lặp.
    const c = Story.gen(0, () => .25);
    c.tk.date = c.bk.date = date;
    c.extra = true;
    return c;
  }
  return { start, resume, power, patience, tick, bonus, record, pay, brief, report, hud, queue, enter, visitor, prompt, currency, firstOffer };
})();
