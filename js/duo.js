/* Kênh nối hai người trong một ca. Mỗi bên giữ một "trạng thái" của riêng mình và gửi nguyên trạng thái đó sang bên kia,
   nên mất gói hay tải lại trang thì lần gửi sau vẫn đúng. Người mở phòng (host) là bên chốt kết quả.
   server : SSE + POST tới server.js        claude : phòng trực tiếp của trang trên claude.ai
   cloud  : kênh Realtime của Supabase */
const Duo = (() => {
  const { LS } = Store, ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', wait = ms => new Promise(r => setTimeout(r, ms));
  let T = null, me = null, mate = null, on = false, link = true, fn = () => { };
  const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const id = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, '0')).join('');
  const obj = s => s && typeof s === 'object' && !Array.isArray(s) ? s : null;
  const got = (s, o) => { const was = on; mate = obj(s) || mate; on = !!o; if (on && !was) again(); fn(); };
  const setLink = v => { if (link !== v) { link = v; if (v) again(); fn(); } };
  const keep = () => T && LS.set('duo', { code: T.code, key: T.key, me, at: Date.now() });
  function set(p) { if (!T) return; Object.assign(me, p); keep(); T.send(); }
  function drop(why) { const t = T; T = null; mate = null; on = false; LS.del('duo'); t?.close(); fn(why); }

  /* ---------- vị trí trong quầy ----------
     Luồng riêng, không nằm trong trạng thái: không lưu, không đánh số, mất gói thì gói sau bù. Xoay đầu hay nhích chân chút ít thì gửi thưa hơn. */
  const GAP = 200, LAZY = 650;
  let spot = null, sent = null, sentAt = 0, wake = 0, due = 0, posed = () => { };
  const lim = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function clean(p) { // dùng cho cả hai chiều: tin từ máy kia không đáng tin
    if (!obj(p) || ![p.x, p.z, p.a].every(Number.isFinite)) return null; const [n, k] = Array.isArray(p.e) ? p.e : [];
    return {
      x: lim(p.x, -1.6, 1.6), z: lim(p.z, 1.2, 3.7), a: lim(wrap(p.a), -3.14, 3.14), h: typeof p.h === 'string' && /^[\w-]{1,24}$/.test(p.h) ? p.h : '',
      e: [Number.isFinite(n) ? Math.floor(Math.max(0, Math.min(1e9, n))) : 0, typeof k === 'string' && /^[a-z]{2,10}$/.test(k) ? k : ''], m: p.m ? 1 : 0
    };
  }
  function pose(p) {
    p = clean(p); if (!T || !p) return; spot = p;
    if (sent && JSON.stringify(p) === JSON.stringify(sent)) { clearTimeout(wake); wake = 0; return; }
    const small = sent && p.h === sent.h && p.m === sent.m && p.e.join() === sent.e.join() && Math.hypot(p.x - sent.x, p.z - sent.z) < .04 && Math.abs(wrap(p.a - sent.a)) < .08;
    const t = sentAt + (small ? LAZY : GAP); if (wake && due <= t) return; // đã hẹn gửi, tới giờ sẽ lấy bản mới nhất
    clearTimeout(wake); due = t; wake = setTimeout(tell, Math.max(0, t - performance.now()));
  }
  function tell() { wake = 0; if (!T || !spot || !on || !link) return; sent = spot; sentAt = performance.now(); T.pose(spot); }
  // người kia vừa vào hoặc vừa nối lại: báo chỗ mình đang đứng, chậm một nhịp để trạng thái tới trước
  function again() { sent = null; sentAt = performance.now(); clearTimeout(wake); wake = 0; if (spot) pose(spot); }
  const heardPose = p => { p = clean(p); if (p && T) posed(p); };

  /* ---------- máy chủ riêng ---------- */
  async function post(path, b) {
    let r; try { r = await fetch('api/duo/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b), signal: AbortSignal.timeout(8000) }); } catch { throw new Error('Mất kết nối. Kiểm tra mạng nhé.'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Máy chủ không phản hồi. Thử lại sau nhé.'), { status: r.status }); return j;
  }
  function web(code, key) {
    let es, fly = false, dirty = false, dead = false, heard = Date.now(), busy = false, next = null;
    const listen = () => {
      es = new EventSource(`api/duo/events?code=${code}&key=${key}`);
      es.onmessage = e => { const m = JSON.parse(e.data); heard = Date.now(); if (m.tick) return void post('ping', { code, key }).catch(() => { }); setLink(true); got(m.state, m.on); };
      es.addEventListener('pose', e => { try { heardPose(JSON.parse(e.data)); } catch { } }); // sự kiện có tên riêng, trang cũ bỏ qua
      es.onerror = async () => { if (dead) return; setLink(false); if (es.readyState !== 2) return; await wait(1500); if (!dead) { t.send(); listen(); } };
    };
    // mất sóng thì trình duyệt không báo lỗi: im 18 giây là tự nối lại
    const eye = setInterval(() => { if (dead || Date.now() - heard < 18000) return; heard = Date.now(); setLink(false); es.close(); listen(); t.send(); }, 3000);
    const t = {
      code, key, close() { dead = true; clearInterval(eye); es.close(); }, bye: () => post('leave', { code, key }).catch(() => { }),
      async send() {
        if (fly) { dirty = true; return; } fly = true;
        do { dirty = false; try { await post('state', { code, key, state: me }); setLink(true); } catch (e) { if (dead || T !== t) break; if (e.status === 403 || e.status === 404) { drop('closed'); break; } setLink(false); dirty = true; await wait(1200); } } while (dirty && !dead);
        fly = false;
      },
      async pose(p) {
        next = p; if (busy) return; busy = true;
        while (next && !dead) { p = next; next = null; try { await post('pose', { code, key, pose: p }); } catch (e) { if (e.status === 403 || e.status === 404) return; if (e.status === 400) continue; next ||= p; await wait(1200); } }
        busy = false;
      }
    };
    listen(); return t;
  }

  /* ---------- claude.ai ---------- */
  async function live(code) {
    const lobby = await Promise.race([window.claude.use('room'), wait(15000)]);
    if (!lobby) throw new Error('Tài khoản này chưa được mời vào trang.');
    let r; try { r = await lobby.join('ca-' + code.toLowerCase()); } catch { throw new Error('Chưa mở được phòng. Thử lại nhé.'); }
    let was = '', spotOf = null;
    const scan = () => {
      const c = r.peers().filter(p => !p.sameTab && p.kind === 'viewer' && obj(p.presence?.s)).filter(p => { const s = p.presence.s; return me.role === 'host' ? s.role === 'guest' && (me.mate ? me.mate === s.pid : !s.bye) : s.role === 'host'; }).sort((a, b) => (b.presence.s.n || 0) - (a.presence.s.n || 0))[0];
      if (c && me.role === 'host' && !me.mate) { me.mate = c.presence.s.pid; t.send(); }
      // presence gộp theo trường: đổi mỗi vị trí thì không coi là trạng thái mới
      const sign = [me.n, c?.peer, c?.presence.s.pid, c?.presence.s.n].join(); if (sign !== was) { was = sign; got(c?.presence.s, !!c); }
      const p = c ? JSON.stringify(c.presence.p) : null; if (p && p !== spotOf) heardPose(c.presence.p); spotOf = p;
    };
    const t = { code, pose(p) { r.presence({ p }).catch(() => { }); }, send() { me.n = (me.n || 0) + 1; r.presence({ s: JSON.parse(JSON.stringify(me)) }).catch(() => { }); }, close() { r.leave().catch(() => { }); }, bye: () => wait(400) };
    r.onPeers(scan, () => drop('closed')); r.onConnection(v => setLink(v)); T = t; t.send(); return t;
  }

  /* ---------- Supabase Realtime ----------
     Kênh "ca-<mã>" chỉ chuyển tin, không lưu gì. Mỗi tin là toàn bộ trạng thái của người gửi, nên lỡ mất một tin cũng không sao.
     Cứ 6 giây hỏi thăm một lần; im quá 18 giây thì coi như mất tín hiệu. */
  let lib = null;
  const load = () => lib ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'js/vendor/supabase.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('Mất kết nối. Kiểm tra mạng nhé.')); }; document.head.append(s);
  }).then(() => window.supabase.createClient(window.QTL.url, window.QTL.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }));
  async function cast(code) {
    const c = await load(), ch = c.channel('ca-' + code.toLowerCase(), { config: { broadcast: { self: false, ack: false }, presence: { key: me.pid } } });
    let up = false, plan = 0, heard = 0, told = 0, dead = false; const last = {};
    const out = (event, payload) => { if (up) { told = Date.now(); ch.send({ type: 'broadcast', event, payload }).catch(() => { }); } };
    const flush = () => { clearTimeout(plan); plan = 0; me.n = (me.n || 0) + 1; out('s', me); };
    const mine = p => me.role === 'host' ? p === me.mate : !mate || p === mate.pid;
    ch.on('broadcast', { event: 's' }, ({ payload: s }) => {
      if (dead || !obj(s) || typeof s.pid !== 'string' || s.role === me.role || s.n < last[s.pid]) return; last[s.pid] = s.n;
      if (me.role === 'host') { if (!me.mate && !s.bye) { me.mate = s.pid; keep(); flush(); } else if (me.mate !== s.pid) { if (!s.bye) flush(); return; } } // người thứ ba: cho biết phòng đã đủ
      else if (!mine(s.pid)) return;
      heard = Date.now(); got(s, true);
    });
    ch.on('broadcast', { event: 'b' }, ({ payload: p }) => { if (dead || !mine(p?.p)) return; heard = Date.now(); if (Date.now() - told > 2500) out('b', { p: me.pid }); if (mate && !on) got(null, true); });
    ch.on('broadcast', { event: 'p' }, ({ payload: p }) => { if (!dead && mate && p?.i === mate.pid && mine(p.i)) heardPose(p); });
    ch.on('presence', { event: 'join' }, ({ key }) => { if (key !== me.pid) t.send(); if (mate && key === mate.pid) again(); });
    ch.on('presence', { event: 'leave' }, ({ key }) => { if (!dead && mine(key) && mate && !ch.presenceState()[key]) got(null, false); });
    const eye = setInterval(() => { out('b', { p: me.pid }); if (on && Date.now() - heard > 18000) got(null, false); }, 6000);
    const t = {
      code, send() { plan ||= setTimeout(flush, 70); },
      pose(p) { if (up) ch.send({ type: 'broadcast', event: 'p', payload: { i: me.pid, ...p } }).catch(() => { }); }, // không ghi vào told: vị trí không thay cho tin hỏi thăm
      async bye() { flush(); await wait(350); }, close() { dead = true; clearInterval(eye); clearTimeout(plan); c.removeChannel(ch); }
    };
    T = t;
    await new Promise((ok, no) => {
      const late = setTimeout(() => no(new Error('Chưa mở được phòng. Thử lại nhé.')), 12000);
      ch.subscribe(st => { if (dead) return; up = st === 'SUBSCRIBED'; if (up) { clearTimeout(late); ch.track({ r: me.role }).catch(() => { }); flush(); ok(); } setLink(up); });
    }).catch(e => { t.close(); T = null; throw e; });
    return t;
  }
  const open = code => Store.cloud ? cast(code) : live(code);
  // người kia đóng trang mà không bấm rời phòng: sau 15 giây ghế trống lại (chỉ khi đang ở phòng chờ)
  let offAt = 0; setInterval(() => { if (!T || me.role !== 'host' || !me.mate || on || !me.lob || !link) offAt = 0; else if (!offAt) offAt = Date.now(); else if (Date.now() - offAt > 15000 && !T.key) { offAt = 0; free(); fn(); } }, 3000);

  const can = () => Store.mode === 'server' || !!window.claude?.use;
  const fresh = (role, p) => { me = { pid: id(), role, ...p }; mate = null; on = false; link = true; spot = sent = null; };
  async function host(p) {
    fresh('host', p);
    if (Store.mode === 'server' && !Store.cloud) { const r = await post('open', { state: me }); T = web(r.code, r.key); }
    else await open(Array.from(crypto.getRandomValues(new Uint8Array(5)), x => ABC[x % ABC.length]).join(''));
    keep(); fn(); return T.code;
  }
  async function join(code, p) {
    fresh('guest', p); code = code.toUpperCase();
    if (Store.mode === 'server' && !Store.cloud) { const r = await post('join', { code, state: me }); T = web(code, r.key); }
    else {
      await open(code); for (let i = 0; i < (Store.cloud ? 25 : 40) && !mate; i++) await wait(200);
      const full = mate?.mate && mate.mate !== me.pid; if (!mate || full) { drop(); throw new Error(full ? 'Phòng đã đủ người.' : 'Không tìm thấy phòng.'); }
    }
    keep(); fn();
  }
  // vào lại sau khi tải lại trang
  async function back() {
    const s = LS.get('duo'); if (!s?.me || Date.now() - s.at > 72e5) return false;
    me = s.me; mate = null; on = false; link = true;
    try { if (Store.mode === 'server' && !Store.cloud) { await post('state', { code: s.code, key: s.key, state: me }); T = web(s.code, s.key); } else await open(s.code); } catch { LS.del('duo'); return false; }
    for (let i = 0; i < 25 && !mate && T; i++) await wait(200); return !!T;
  }
  async function leave() { if (!T) return; const t = T; me.bye = 1; const s = t.send(); T = null; mate = null; on = false; LS.del('duo'); await Promise.race([s, wait(700)]); await t.bye(); t.close(); }
  function free() { if (me?.role === 'host') me.mate = null; mate = null; on = false; T?.send(); } // người kia rời phòng: mở lại ghế

  return { can, host, join, back, leave, free, set, rng, pose, onpose: f => { posed = f; }, onchange: f => { fn = f; }, get me() { return me; }, get mate() { return mate; }, get on() { return on && link; }, get link() { return link; }, get code() { return T?.code || ''; }, get live() { return !!T; }, get host1() { return me?.role === 'host'; } };
})();
