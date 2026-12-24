/* Việc trong quầy cho ca đôi. Mỗi việc chia làm hai nửa: bên A thấy thông tin, bên B làm. Không ai làm xong một mình được.
   make(r)            tạo đề từ bộ sinh số chung, nên hai máy có cùng một đề
   ui(el, đề, bên, x) vẽ nửa của mình; x.send(v) gửi thao tác, x.say(t) đổi dòng hướng dẫn; trả về hàm nhận trạng thái mới
   done(đề, a, b, m, dt)  chỉ máy của người mở phòng gọi; m.p là tiến độ 0..1 hiện ở cả hai bên */
const Tasks = (() => {
  const pick = (r, a) => a[Math.floor(r() * a.length)], mix = (r, a) => a.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const num = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
  /* Ký hiệu lạ, cố tình khó gọi tên */
  const G = [
    'M24 25c0-4 6-4 6 1s-9 7-12 1 2-15 11-14 14 10 10 19-14 12-22 9', 'M4 26q20-18 40 0-20 18-40 0ZM24 20v12M18 23l12 6M30 23l-12 6M14 10l3 5M24 7v6M34 10l-3 5', 'M24 5v38M9 41V25h30v16M16 12l8-7 8 7', 'M24 8 42 38H6ZM24 22v8M24 38q-2 6 5 6',
    'M31 7A18 18 0 1 0 41 33 14 14 0 0 1 31 7ZM8 6l8 8M16 6l-8 8', 'M16 24a9 9 0 1 1-1-1M32 24a9 9 0 1 0 1 1M16 24h16M24 14v20', 'M5 24q15-17 29 0-14 17-29 0M34 24l9-9v18ZM15 21v5', 'M8 42V20L24 7l16 13v22M4 34 44 16', 'M6 12h36M11 12v26M20 12v14M28 12v26M37 12v14', 'M10 6h28L10 42h28ZM5 24h38',
    'M24 6v36M24 12q-14 0-14 9M24 12q14 0 14 9M24 26q-9 0-9 9M24 26q9 0 9 9', 'M12 8h24v32H12ZM12 8l24 32M20 40v5M28 40v5'];
  const glyph = (i, w = 4) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${G[i]}"/></svg>`;
  /* Thẻ hành lý: màu, hình, số lỗ */
  const COL = ['#d8432f', '#f0b93a', '#3f8fc4', '#efe6cc'], SHP = ['M24 4a20 20 0 1 1-.1 0Z', 'M6 6h36v36H6Z', 'M24 3 45 42H3Z', 'M24 3C44 14 44 34 24 45 4 34 4 14 24 3Z'];
  const HOLES = [[[24, 27]], [[17, 27], [31, 27]], [[24, 18], [17, 32], [31, 32]]];
  const tag = ([c, s, h]) => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${SHP[s]}" fill="${COL[c]}" stroke="#1d1210" stroke-width="2"/>${HOLES[h].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#1d1210"/>`).join('')}</svg>`;

  const LIST = {
    fuse: {
      t: 'Mất điện', sec: 55, a: 'Đọc lần lượt bốn ký hiệu trên sơ đồ, từ trái sang phải.', b: 'Nghe đồng nghiệp đọc ký hiệu nào, gạt cầu dao mang ký hiệu đó.',
      make(r) { const g = mix(r, G.map((_, i) => i)).slice(0, 8); return { box: g, order: mix(r, g).slice(0, 4) }; },
      ui(el, d, p, x) {
        if (p === 'a') { el.innerHTML = `<div class="tPaper"><b>Sơ đồ tủ điện</b><div class="gl">${d.order.map((g, i) => `<span data-g="${i}">${glyph(g)}</span>`).join('')}</div></div>`; return o => el.querySelectorAll('[data-g]').forEach((e, i) => e.classList.toggle('ok', i < (o?.q || []).length)); }
        let q = []; el.innerHTML = `<div class="tFuse">${d.box.map((g, i) => `<button data-b="${i}" aria-label="Cầu dao ${i + 1}">${glyph(g)}<i></i></button>`).join('')}</div>`;
        el.onclick = e => {
          const b = e.target.closest('[data-b]'); if (!b || q.length >= 4 || b.classList.contains('up') || el.classList.contains('zap')) return; const g = d.box[b.dataset.b];
          if (g === d.order[q.length]) { q = [...q, g]; b.classList.add('up'); Sound.play('click'); } else { q = []; Sound.play('spark'); el.classList.add('zap'); setTimeout(() => el.classList.remove('zap'), 1200); el.querySelectorAll('.up').forEach(u => u.classList.remove('up')); x.say('Cả dãy cầu dao vừa sập xuống. Làm lại từ ký hiệu đầu tiên.'); }
          x.send({ q });
        };
      },
      done: (d, a, b) => Array.isArray(b?.q) && b.q.length === 4 && b.q.every((g, i) => g === d.order[i])
    },
    door: {
      t: 'Có thứ đang đẩy cửa', sec: 26, a: 'Cả hai cùng nhấn giữ nút bên dưới. Đừng buông tay cho đến khi cửa khép hẳn.', b: 'Cả hai cùng nhấn giữ nút bên dưới. Đừng buông tay cho đến khi cửa khép hẳn.', make: () => ({}),
      ui(el, d, p, x) {
        el.innerHTML = `<div class="tDoor"><div class="gap"><img alt=""></div><div class="leaf"></div></div><button class="btn red hold">Giữ chặt cửa</button><p class="who2"><span>Bạn</span><span>${x.mate}</span></p>`;
        Ghost.load('claw').then(u => { const i = el.querySelector('img'); if (i && u) i.src = u; });
        const b = el.querySelector('.hold'), [m, h] = el.querySelectorAll('.who2 span'); let v = false; const put = n => { if (n === v) return; v = n; b.classList.toggle('on', n); m.classList.toggle('on', n); if (n) Sound.play('thud'); x.send({ h: n }); };
        b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } put(true); }; b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => put(false); b.oncontextmenu = e => e.preventDefault();
        b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); put(true); } }; b.onkeyup = b.onblur = () => put(false);
        return (o, pr) => { h.classList.toggle('on', !!o?.h); el.querySelector('.tDoor').style.setProperty('--g', 1 - pr); };
      },
      done(d, a, b, m, dt) { m.p = num(m.p + (a?.h && b?.h ? dt / 4500 : -dt / 5000), 0, 1); return m.p >= 1; }
    },
    tune: {
      t: 'Đài bị nhiễu', sec: 45, a: 'Kim càng lệch sang phải, tín hiệu càng rõ. Báo cho đồng nghiệp khi nào cần đổi chiều hoặc dừng lại.', b: 'Kéo núm để dò đài. Khi gần đúng, chỉnh từng nấc theo lời đồng nghiệp rồi giữ yên.',
      make: r => { const f = 89 + Math.round(r() * 170) / 10; return { f, s: (f > 98 ? 88 : 103) + Math.round(r() * 50) / 10 }; }, // núm luôn bắt đầu ở nửa bên kia
      ui(el, d, p, x) {
        if (p === 'a') { el.innerHTML = '<div class="tMeter"><svg viewBox="0 0 220 130" aria-hidden="true"><path d="M20,116 A92,92 0 0 1 200,116" fill="none" stroke="#1d1210" stroke-width="5"/><path d="M174,52 A92,92 0 0 1 200,116" fill="none" stroke="#d8432f" stroke-width="11"/><g id="ndl"><path d="M110,116 V34" stroke="#1d1210" stroke-width="5" stroke-linecap="round"/></g><circle cx="110" cy="116" r="10" fill="#1d1210"/></svg><b>Độ mạnh tín hiệu</b></div>'; const n = el.querySelector('#ndl'); return o => { const g = Math.max(0, 1 - Math.abs(num(o?.f ?? d.s, 88, 108) - d.f) / 7); n.style.transform = `rotate(${-76 + g * g * 152}deg)`; }; }
        el.innerHTML = `<div class="tRadio"><output>${d.s.toFixed(1)}</output><input type="range" min="88" max="108" step="0.1" value="${d.s}" aria-label="Núm dò đài"><div class="row"><button class="btn green" data-s="-0.1" aria-label="Xuống một nấc">Xuống</button><button class="btn green" data-s="0.1" aria-label="Lên một nấc">Lên</button></div></div>`;
        const i = el.querySelector('input'), o = el.querySelector('output'), go = () => { o.textContent = (+i.value).toFixed(1); x.send({ f: +i.value }); };
        i.oninput = go; el.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { i.value = +i.value + +b.dataset.s; Sound.play('type'); go(); } };
      },
      done(d, a, b, m, dt) { m.p = Math.abs(num(b?.f ?? d.s, 88, 108) - d.f) < .35 ? num(m.p + dt / 1300, 0, 1) : 0; return m.p >= 1; }
    },
    shelf: {
      t: 'Tìm hai hộp trong kho', sec: 50, a: 'Lần lượt mô tả hai thẻ. Nhớ đọc đủ màu, hình vẽ và số lỗ trên mỗi thẻ.', b: 'Chọn hộp có thẻ khớp với mô tả. Lấy đúng hộp đầu rồi mới tìm hộp thứ hai.',
      make(r) {
        const all = []; for (let c = 0; c < 4; c++) for (let s = 0; s < 4; s++) for (let h = 0; h < 3; h++) all.push([c, s, h]);
        const t = mix(r, all).slice(0, 2), near = mix(r, all.filter(x => !t.includes(x) && t.some(y => x.filter((v, i) => v === y[i]).length === 2)));
        return { t, box: mix(r, [...t, ...near.slice(0, 10)]) };
      },
      ui(el, d, p, x) {
        if (p === 'a') { el.innerHTML = '<div class="tTag"></div>'; let k = -1; return o => { const n = Math.min(1, num(o?.k, 0, 2)); if (n !== k) { k = n; el.firstChild.innerHTML = tag(d.t[n]) + `<b>Hộp ${n + 1}/2</b>`; } }; }
        let k = 0; el.innerHTML = `<div class="tShelf">${d.box.map((t, i) => `<button data-b="${i}" aria-label="Hộp ${i + 1}">${tag(t)}</button>`).join('')}</div>`;
        el.onclick = e => { const b = e.target.closest('[data-b]'); if (!b || k > 1 || el.classList.contains('zap')) return; if (d.box[b.dataset.b] === d.t[k]) { k++; b.classList.add('got'); Sound.play('good'); if (k < 2) x.say('Đúng rồi. Giờ tìm hộp thứ hai.'); x.send({ k }); } else { el.classList.add('zap'); Sound.play('thud'); x.say('Có tiếng cào từ trong hộp. Đặt xuống, tìm hộp khác.'); setTimeout(() => el.classList.remove('zap'), 1500); } };
      },
      done: (d, a, b) => num(b?.k, 0, 2) >= 2
    },
    wipe: {
      t: 'Chữ trên kính', sec: 55, a: 'Kéo để lau lớp hơi nước. Đọc bốn chữ số cho người mở két. Coi chừng chữ viết ngược.', b: 'Đợi người bên kia lau kính rồi nhập bốn chữ số họ đọc.',
      make: r => ({ c: Array.from({ length: 4 }, () => pick(r, '2345679')).join('') }),
      ui(el, d, p, x) {
        if (p === 'a') {
          el.innerHTML = `<div class="tGlass"><img alt=""><b>${d.c}</b><canvas width="600" height="380" aria-label="Kính mờ hơi nước, kéo để lau"></canvas></div>`; const c = el.querySelector('canvas'), g = c.getContext('2d'), im = el.querySelector('img');
          Ghost.load('blank').then(u => { if (u) im.src = u; }); g.fillStyle = '#a9c4bd'; g.fillRect(0, 0, 600, 380); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '90,125,120'},.12)`; g.beginPath(); g.arc(Math.random() * 600, Math.random() * 380, 4 + Math.random() * 26, 0, 7); g.fill(); }
          g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 58; let last = null, len = 0;
          const at = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 600, (e.clientY - b.top) / b.height * 380]; };
          c.onpointerdown = e => { last = at(e); try { c.setPointerCapture(e.pointerId); } catch { } }; c.onpointerup = () => { last = null; };
          c.onpointermove = e => { if (!last) return; const n = at(e); g.beginPath(); g.moveTo(...last); g.lineTo(...n); g.stroke(); len += Math.hypot(n[0] - last[0], n[1] - last[1]); last = n; if (len > 2600 && !im.classList.contains('see')) { im.classList.add('see'); Sound.play('breath'); } };
          return;
        }
        let q = ''; el.innerHTML = `<div class="tSafe"><output>····</output>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'Xoá', 0].map(n => `<button data-k="${n}">${n}</button>`).join('')}</div>`; const out = el.querySelector('output');
        el.onclick = e => { const b = e.target.closest('[data-k]'); if (!b || el.classList.contains('zap')) return; Sound.play('type'); q = b.dataset.k === 'Xoá' ? '' : (q + b.dataset.k).slice(0, 4); out.textContent = q.padEnd(4, '·'); if (q.length === 4) { x.send({ c: q }); if (q !== d.c) { el.classList.add('zap'); Sound.play('spark'); x.say('Két vẫn khoá. Nhờ đồng nghiệp kiểm tra xem có số nào bị đọc ngược.'); q = ''; setTimeout(() => { el.classList.remove('zap'); out.textContent = '····'; }, 1100); } } };
      },
      done: (d, a, b) => b?.c === d.c
    }
  };
  return { LIST, mix, kinds: Object.keys(LIST) };
})();
