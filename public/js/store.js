/* Lưu trữ. Bốn nơi, cùng một giao diện:
   claude : trang chạy trên claude.ai, dùng database của trang và tài khoản Claude của người chơi
   server : chạy với server.js, có đăng ký / đăng nhập và SQLite
            cùng chế độ này khi js/config.js có địa chỉ Supabase: các lệnh gọi đi thẳng tới hàm q_... trong supabase/schema.sql
   guest  : chỉ lưu trong trình duyệt */
const Store = (() => {
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem('qtl:' + k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('qtl:' + k, JSON.stringify(v)); } catch { } },
    del(k) { try { localStorage.removeItem('qtl:' + k); } catch { } }
  };
  const blank = () => ({ v: 1, nick: '', face: 0, nights: {}, endless: 0, eStreak: 0, eRuns: 0, duo: 0, duoWith: '', endings: [], book: [], struck: [], nf: {}, history: [], wallet: 0, earned: 0, shop: {}, at: 0 });
  // Ví = tổng đã kiếm trừ tổng đã tiêu. shop[món] = [đã mua, tiền đã trả, đã dùng]; mọi số chỉ tăng nên gộp hai bản không hoàn lại tiền.
  const income = s => Math.max(Number(s.earned) || 0, Number(s.wallet) || 0); // bản lưu cũ chỉ có ví
  const purse = s => Math.max(0, income(s) - Object.values(s.shop || {}).reduce((t, x) => t + (x[1] || 0), 0));

  let mode = 'guest', user = null, save = blank(), db, uid, canWrite = false, fresh = false, timer, chain = Promise.resolve(), onState = () => { };

  // Gộp hai bản lưu: giữ điểm cao nhất, không làm mất tiến độ của bên nào.
  function merge(a, b) {
    if (!a) return { ...blank(), ...b }; if (!b) return a;
    const [n, o] = (a.at || 0) >= (b.at || 0) ? [a, b] : [b, a], r = { ...blank(), ...o, ...n };
    r.nights = { ...o.nights }; for (const k in n.nights) if (!r.nights[k] || n.nights[k].pts >= r.nights[k].pts) r.nights[k] = n.nights[k];
    // Tiền đã kiếm lấy số lớn hơn: hai bản cùng gốc, cộng lại là tính thưởng hai lần.
    for (const k of ['endless', 'eStreak', 'eRuns']) r[k] = Math.max(a[k] || 0, b[k] || 0);
    r.earned = Math.max(income(a), income(b)); r.shop = {};
    for (const s of [a, b]) for (const k in s.shop || {}) r.shop[k] = [0, 1, 2].map(i => Math.max(r.shop[k]?.[i] || 0, s.shop[k][i] || 0));
    r.wallet = purse(r);
    [r.duo, r.duoWith] = (a.duo || 0) >= (b.duo || 0) ? [a.duo || 0, a.duoWith || ''] : [b.duo, b.duoWith || ''];
    for (const k of ['endings', 'book', 'struck']) r[k] = [...new Set([...(a[k] || []), ...(b[k] || [])])];
    r.nf = { ...o.nf, ...n.nf };
    r.history = [...(a.history || []), ...(b.history || [])].filter((x, i, l) => l.findIndex(y => y.at === x.at) === i).sort((x, y) => y.at - x.at).slice(0, 20);
    r.nick = n.nick || o.nick; return r;
  }
  const story = s => Object.values(s.nights).reduce((t, n) => t + n.pts, 0) + s.endings.length * 500;
  const card = () => ({ nick: save.nick || 'Không tên', face: save.face, story: story(save), endless: save.endless, streak: save.eStreak, duo: save.duo || 0, mate: save.duoWith || '', nights: Object.keys(save.nights).length, endings: save.endings.length, at: Date.now() });

  /* ---------- Supabase ---------- */
  const Q = window.QTL || {}, cloud = !window.claude?.use && /^https?:\/\//.test(Q.url || '') && !!Q.key;
  async function rpc(fn, args, jwt) {
    const h = { 'Content-Type': 'application/json', apikey: Q.key }; if (jwt) h.Authorization = 'Bearer ' + jwt; else if (!Q.key.startsWith('sb_')) h.Authorization = 'Bearer ' + Q.key;
    const r = await fetch(`${Q.url.replace(/\/+$/, '')}/rest/v1/rpc/q_${fn}`, { method: 'POST', headers: h, body: JSON.stringify(args), signal: AbortSignal.timeout(12000) });
    const j = r.status === 204 ? {} : await r.json().catch(() => null);
    if (!r.ok) throw new Error('Database không phản hồi. Thử lại sau nhé.');
    if (j?.error) { if (j.out) LS.del('sid'); throw new Error(j.error); } return j;
  }
  // Mật khẩu không rời khỏi máy: trình duyệt băm trước rồi mới gửi, database băm thêm lần nữa.
  async function seal(name, pass) {
    const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass), 'PBKDF2', false, ['deriveBits']);
    const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: e.encode('quay-that-lac:' + name.toLowerCase()), iterations: 300000 }, k, 256);
    return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
  }
  /* Đăng nhập Google: đi qua Supabase Auth rồi quay lại đúng trang này với ?code=..., đổi lấy phiên của game và bỏ phiên Google đi.
     Nút chỉ hiện khi project đã bật Google. Mã phòng trong link mời được giữ lại qua lượt đi về. */
  const SS = { get: k => { try { return sessionStorage.getItem('qtl:' + k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('qtl:' + k, v); } catch { } }, del: k => { try { sessionStorage.removeItem('qtl:' + k); } catch { } } };
  let google = false, back = null, lib = null;
  if (cloud && SS.get('go') !== null) {
    const u = new URL(location.href), code = u.searchParams.get('code'), bad = u.searchParams.get('error') || /[#&]error=/.test(u.hash);
    if (code || bad) { back = { code, bad }; history.replaceState(null, '', u.pathname + SS.get('go')); } SS.del('go');
  }
  const sdk = () => lib ||= new Promise((ok, no) => {
    if (window.supabase) return ok(); const s = document.createElement('script'); s.src = 'js/vendor/supabase.js'; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('Mất kết nối. Kiểm tra mạng nhé.')); }; document.head.append(s);
  });
  const authc = async () => { await sdk(); return window.supabase.createClient(Q.url, Q.key, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'qtl-g', storage: { getItem: SS.get, setItem: SS.set, removeItem: SS.del } } }).auth; };
  const askGoogle = () => fetch(`${Q.url.replace(/\/+$/, '')}/auth/v1/settings`, { headers: { apikey: Q.key }, signal: AbortSignal.timeout(8000) }).then(r => r.json()).then(j => { google = !!j.external?.google; }).catch(() => { });
  async function goGoogle() {
    const a = await authc(); SS.set('go', /^#ca-/i.test(location.hash) ? location.hash : '');
    const { error } = await a.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } } });
    if (error) { SS.del('go'); throw new Error('Chưa mở được Google. Thử lại nhé.'); }
  }
  async function fromGoogle() {
    const fail = 'Đăng nhập Google chưa được. Thử lại nhé.'; if (!back.code) throw new Error(fail);
    const a = await authc(), { data, error } = await a.exchangeCodeForSession(back.code); if (error || !data?.session) throw new Error(fail);
    try { return await trade(a, data.session); } catch (e) { SS.del('qtl-g'); throw e; }
  }
  async function trade(a, s, fn = 'auth', args = {}) { const r = await rpc(fn, args, s.access_token); mail = !!r.mail; LS.set('sid', r.token); a.signOut({ scope: 'local' }).catch(() => { }).then(() => SS.del('qtl-g')); return r; }
  /* Tạo tài khoản khi database bắt xác nhận email: hỏi tên còn trống không, gửi mã, đúng mã mới tạo.
     Mã đã đúng mà tên vừa bị người khác lấy thì đổi tên rồi tạo tiếp, không phải xin mã lại. */
  let mail = false, otp = null, proof = null;
  async function askCode(email, name, pass) {
    if (pass.length < 8 || pass.length > 100) throw new Error('Mật khẩu từ 8 ký tự.');
    await rpc('free', { name }); if (proof?.email === email && proof.s.expires_at * 1000 > Date.now() + 60000) return false;
    proof = null; await sdk(); otp ||= window.supabase.createClient(Q.url, Q.key, { auth: { flowType: 'implicit', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'qtl-m' } }).auth;
    const { error: e } = await otp.signInWithOtp({ email, options: { shouldCreateUser: true } }); if (!e) return true;
    throw new Error(/after \d+ sec/.test(e.message) ? 'Đợi một phút rồi gửi lại.' : e.status === 429 || /rate_limit/.test(e.code) ? 'Chưa gửi được mã. Thử lại sau.' : /invalid|validation/.test(e.code) ? 'Email không đúng.' : 'Chưa gửi được mã. Thử lại sau.');
  }
  async function proveCode(email, token) {
    const { data, error } = await otp.verifyOtp({ email, token, type: 'email' }); if (error || !data?.session) throw new Error(error?.status === 429 ? 'Thử quá nhiều lần. Đợi vài phút nhé.' : 'Mã sai hoặc đã hết hạn.');
    proof = { email, s: data.session };
  }
  async function signup(name, pass) { const r = await trade(otp, proof.s, 'signup', { name, pass: await seal(name, pass) }); proof = null; join(r); }
  async function viaCloud(path, b) {
    const token = LS.get('sid'), [p, qs] = path.split('?'), arg = new URLSearchParams(qs);
    if (p === 'register' || p === 'login') {
      if (p === 'register' && (b.pass.length < 8 || b.pass.length > 100)) throw new Error('Mật khẩu từ 8 ký tự.');
      const r = await rpc(p, { name: b.name, pass: await seal(b.name, b.pass) }); mail = !!r.mail; LS.set('sid', r.token); return r;
    }
    if (p === 'me') { const r = await rpc('me', { token: token || '' }); mail = !!r.mail; if (!r.user) LS.del('sid'); return r; }
    if (p === 'logout') { await rpc('logout', { token: token || '' }); LS.del('sid'); return {}; }
    if (p === 'save') return rpc('save', { token, save: b.save, card: b.card });
    if (p === 'top') return { rows: await rpc('top', { kind: arg.get('by'), token }) };
    if (p === 'notes') return b ? rpc('note', { token, ...b }) : { rows: await rpc('notes', { week: +arg.get('week'), token }) };
    if (p === 'votes') return rpc('vote', { token, list: b.list });
  }

  async function api(method, path, body) {
    if (cloud) return viaCloud(path, body);
    const r = await fetch('api/' + path, { method, credentials: 'same-origin', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Máy chủ không phản hồi. Thử lại sau nhé.');
    return j;
  }

  async function init(cb) {
    onState = cb; save = merge(blank(), LS.get('save'));
    if (window.claude?.use) {
      mode = 'claude-wait'; cb();
      try {
        const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        uid = u && await u.id(); db = d;
        if (db && uid) {
          const w = await u.can('data.write'); canWrite = w !== false;
          const s = await db.doc(`data/users/${uid}/save`).get();
          fresh = !s.metadata?.fromCache; mode = 'claude'; user = { id: uid };
          save = merge(save, s.exists ? structuredClone(s.data()) : null); LS.set('save', save);
        } else mode = 'guest';
      } catch { mode = 'guest'; }
    } else if (location.protocol.startsWith('http')) {
      if (cloud) Store.ready = askGoogle();
      let g = null; if (back) try { g = await fromGoogle(); } catch (e) { Store.gFail = e.message; }
      if (g) { mode = 'server'; join(g); Store.justIn = true; } else try { const me = await api('GET', 'me'); mode = 'server'; if (me.user) { user = me.user; canWrite = true; save = merge(save, me.save); LS.set('save', save); } } catch { mode = 'guest'; }
    }
    cb();
  }

  async function push() {
    if (!canWrite) return;
    try {
      if (mode === 'claude' && !fresh) { // lần đọc đầu là bản đệm: đọc lại bản thật rồi mới được ghi đè
        const s = await db.doc(`data/users/${uid}/save`).get(); if (s.metadata?.fromCache) throw new Error('cache');
        save = merge(save, s.exists ? structuredClone(s.data()) : null); LS.set('save', save); fresh = true;
      }
      if (mode === 'claude') { await db.doc(`data/users/${uid}/save`).set(save); if (save.nick) await db.doc('players/' + uid).set(card()); }
      if (mode === 'server') await api('PUT', 'save', { save, card: card() });
      Store.error = '';
    } catch (e) {
      if (e.code === 'invalid_argument') canWrite = false;
      Store.error = canWrite ? 'Chưa lưu được lên máy chủ. Tiến độ vẫn còn trong trình duyệt này.' : 'Tài khoản này chỉ được xem, nên điểm chỉ lưu trong trình duyệt.';
    }
    onState();
  }
  function commit(fn) { // đổi bản lưu, ghi máy ngay, ghi máy chủ sau một nhịp
    fn?.(save); save.at = Date.now(); LS.set('save', save);
    clearTimeout(timer); timer = setTimeout(() => { chain = chain.then(push); }, 400); onState();
  }

  const auth = async (kind, name, pass) => join(await api('POST', kind, { name, pass }));
  function join(r) { // gộp tiến độ đang chơi thử vào tài khoản vừa vào
    const local = save; user = r.user; canWrite = true;
    save = merge(local.owner && local.owner !== user.id ? null : local, r.save);
    if (!save.nick) save.nick = user.name || ''; save.owner = user.id; commit();
  }
  async function logout() { clearTimeout(timer); await chain; await push(); await api('POST', 'logout'); user = null; canWrite = false; save = blank(); LS.del('save'); LS.del('run'); onState(); }

  async function top(kind) {
    if (mode === 'claude') { const q = await db.collection('players').orderBy(kind, 'desc').limit(50).get(); return q.docs.map(d => ({ id: d.id, me: d.id === uid, ...d.data() })).filter(p => p[kind] > 0); }
    if (mode === 'server') return (await api('GET', 'top?by=' + kind)).rows;
    const c = card(); return save.nick && c[kind] > 0 ? [{ me: true, ...c }] : [];
  }
  /* Lời để lại: mỗi người một tài liệu, tối đa 4 lời mỗi tuần (mỗi dấu hiệu một lời) */
  async function notes(week) {
    if (mode === 'claude') {
      const [n, v] = await Promise.all([db.collection('notes').limit(500).get(), db.collection('votes').limit(1000).get()]);
      const tally = {}; v.docs.forEach(d => { const m = d.data().m || {}; for (const k in m) { tally[k] = tally[k] || [0, 0]; tally[k][m[k] > 0 ? 0 : 1]++; } });
      return n.docs.flatMap(d => { const x = d.data(); return Object.entries(x.w === week && x.items || {}).map(([sign, act]) => { const id = `${d.id}_${week}_${sign}_${act}`; return { id, sign, act, nick: x.nick, me: d.id === uid, saved: tally[id]?.[0] || 0, hurt: tally[id]?.[1] || 0 }; }); }).filter(x => Story.SIGNS[x.sign] && Story.ACTS[x.act]);
    }
    if (mode === 'server') return (await api('GET', 'notes?week=' + week)).rows;
    return [];
  }
  async function leave(week, sign, act) {
    if (mode === 'claude') { const ref = db.doc('notes/' + uid), s = await ref.get(), old = s.exists && s.data().w === week ? s.data().items : {}; await ref.set({ nick: save.nick || 'Không tên', w: week, items: { ...old, [sign]: act } }); }
    else if (mode === 'server') await api('POST', 'notes', { week, sign, act });
  }
  async function vote(list) { // list: [{id, v:1|-1}]
    if (!list.length || !canWrite) return;
    if (mode === 'claude') { const ref = db.doc('votes/' + uid), s = await ref.get(), m = { ...(s.exists ? s.data().m : {}) }; list.forEach(x => { m[x.id] = x.v; }); const keep = Object.entries(m).slice(-200); await ref.set({ m: Object.fromEntries(keep) }); }
    else if (mode === 'server') await api('POST', 'votes', { list });
  }

  return { cloud, init, commit, auth, goGoogle, get mail() { return mail; }, askCode, proveCode, signup, justIn: false, gFail: '', ready: null, get google() { return google; }, logout, top, notes, leave, vote, story, purse, LS, error: '', get mode() { return mode; }, get user() { return user; }, get save() { return save; }, get online() { return canWrite; } };
})();
