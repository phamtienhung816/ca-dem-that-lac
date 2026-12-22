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
  const blank = () => ({ v: 1, nick: '', face: 0, nights: {}, endless: 0, eStreak: 0, eRuns: 0, duo: 0, duoWith: '', endings: [], book: [], struck: [], nf: {}, history: [], at: 0 });

  let mode = 'guest', user = null, save = blank(), db, uid, canWrite = false, fresh = false, timer, chain = Promise.resolve(), onState = () => { };

  // Gộp hai bản lưu: giữ điểm cao nhất, không làm mất tiến độ của bên nào.
  function merge(a, b) {
    if (!a) return b || blank(); if (!b) return a;
    const [n, o] = (a.at || 0) >= (b.at || 0) ? [a, b] : [b, a], r = { ...blank(), ...o, ...n };
    r.nights = { ...o.nights }; for (const k in n.nights) if (!r.nights[k] || n.nights[k].pts >= r.nights[k].pts) r.nights[k] = n.nights[k];
    for (const k of ['endless', 'eStreak', 'eRuns']) r[k] = Math.max(a[k] || 0, b[k] || 0);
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
  async function rpc(fn, args) {
    const h = { 'Content-Type': 'application/json', apikey: Q.key }; if (!Q.key.startsWith('sb_')) h.Authorization = 'Bearer ' + Q.key;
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
  async function viaCloud(path, b) {
    const token = LS.get('sid'), [p, qs] = path.split('?'), arg = new URLSearchParams(qs);
    if (p === 'register' || p === 'login') {
      if (p === 'register' && (b.pass.length < 8 || b.pass.length > 100)) throw new Error('Mật khẩu cần từ 8 đến 100 ký tự.');
      const r = await rpc(p, { name: b.name, pass: await seal(b.name, b.pass) }); LS.set('sid', r.token); return r;
    }
    if (p === 'me') { const r = await rpc('me', { token: token || '' }); if (!r.user) LS.del('sid'); return r; }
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
      try { const me = await api('GET', 'me'); mode = 'server'; if (me.user) { user = me.user; canWrite = true; save = merge(save, me.save); LS.set('save', save); } } catch { mode = 'guest'; }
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

  async function auth(kind, name, pass) {
    const local = save, r = await api('POST', kind, { name, pass });
    user = r.user; canWrite = true;
    save = merge(local.owner && local.owner !== user.id ? null : local, r.save);
    if (!save.nick) save.nick = user.name; save.owner = user.id; commit();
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

  return { cloud, init, commit, auth, logout, top, notes, leave, vote, story, LS, error: '', get mode() { return mode; }, get user() { return user; }, get save() { return save; }, get online() { return canWrite; } };
})();
