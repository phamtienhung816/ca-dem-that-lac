// Máy chủ Ca đêm thất lạc. Không cần cài gói nào: chỉ dùng Node 22.5 trở lên (có sẵn node:sqlite).
// Chạy: node server.js    Biến môi trường: PORT, DB_FILE, SECURE_COOKIE=1 khi chạy sau HTTPS, TRUST_PROXY=1 khi đứng sau proxy của nhà cung cấp.
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { promisify } = require('node:util');
const { DatabaseSync } = require('node:sqlite');
const scrypt = promisify(crypto.scrypt);

const PORT = process.env.PORT || 3000, ROOT = path.join(__dirname, 'public');
const FILE = process.env.DB_FILE || path.join(__dirname, 'data', 'game.db');
fs.mkdirSync(path.dirname(FILE), { recursive: true });
const db = new DatabaseSync(FILE);
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE NOT NULL, salt BLOB NOT NULL, hash BLOB NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS saves(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS players(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, nick TEXT NOT NULL, face INTEGER, story INTEGER, endless INTEGER, streak INTEGER, nights INTEGER, endings INTEGER, duo INTEGER DEFAULT 0, mate TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, week INTEGER NOT NULL, sign TEXT NOT NULL, act TEXT NOT NULL, UNIQUE(user_id,week,sign));
CREATE TABLE IF NOT EXISTS votes(note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, v INTEGER NOT NULL, PRIMARY KEY(note_id,user_id));
CREATE INDEX IF NOT EXISTS p_story ON players(story DESC); CREATE INDEX IF NOT EXISTS p_endless ON players(endless DESC); CREATE INDEX IF NOT EXISTS n_week ON notes(week);`);
for (const c of ['duo INTEGER DEFAULT 0', "mate TEXT DEFAULT ''"]) try { db.exec('ALTER TABLE players ADD COLUMN ' + c); } catch { /* đã có cột */ }
const q = s => db.prepare(s);
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const DAY = 864e5, SIGNS = ['nonla', 'scarf', 'flower', 'glasses'], ACTS = ['give', 'refuse', 'bell'];
const week = () => Math.floor((Date.now() / DAY + 7 / 24 + 3) / 7);
class Bad extends Error { constructor(code, msg) { super(msg); this.code = code; } }

// Giới hạn mỗi địa chỉ trong 10 phút: 10 lần đăng nhập/đăng ký, 40 lần mở phòng, 20 lần nhập sai mã phòng.
const ipOf = req => (process.env.TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;
const hits = new Map();
setInterval(() => { const n = Date.now(); for (const [k, v] of hits) if (v.until < n) hits.delete(k); q('DELETE FROM sessions WHERE expires<?').run(n); }, 6e5).unref();
const tired = (ip, max) => { const h = hits.get(ip); if (h && h.until > Date.now() && h.c >= max) throw new Bad(429, 'Thử quá nhiều lần. Đợi 10 phút nhé.'); };
function limit(ip, max = 10) { const n = Date.now(), h = hits.get(ip); if (!h || h.until < n) return void hits.set(ip, { c: 1, until: n + 6e5 }); if (++h.c > max) throw new Bad(429, 'Thử quá nhiều lần. Đợi 10 phút nhé.'); }

const cookie = (t, age) => `sid=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${process.env.SECURE_COOKIE ? '; Secure' : ''}`;
function whoIs(req) {
  const t = /(?:^|;\s*)sid=([\w-]+)/.exec(req.headers.cookie || '')?.[1]; if (!t) return null;
  return q('SELECT u.id,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?').get(sha(t), Date.now()) || null;
}
function open(res, u) {
  const t = crypto.randomBytes(32).toString('base64url');
  q('INSERT INTO sessions VALUES(?,?,?)').run(sha(t), u.id, Date.now() + 30 * DAY); res.setHeader('Set-Cookie', cookie(t, 30 * 86400));
  return { user: { id: u.id, name: u.name }, save: readSave(u.id) };
}
const readSave = id => { const r = q('SELECT data FROM saves WHERE user_id=?').get(id); return r ? JSON.parse(r.data) : null; };
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));

/* Ca đôi. Mỗi phòng có hai ghế; mỗi ghế gửi trạng thái của mình, máy chủ chuyển nguyên văn sang ghế kia qua SSE.
   Phòng chỉ nằm trong bộ nhớ: khởi động lại máy chủ thì phòng đóng, còn điểm đã lưu thì không mất. */
const rooms = new Map(), ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const pack = s => { const t = JSON.stringify(s ?? null); if (!s || typeof s !== 'object' || Array.isArray(s) || t.length > 6000) throw new Bad(400, 'Dữ liệu phòng không hợp lệ.'); return t; };
const tell = (r, n) => { const b = r.seats[1 - n]; r.seats[n]?.res?.write(`data: {"on":${!!b?.res},"state":${b?.state || 'null'}}\n\n`); };
function find(b) {
  const r = rooms.get(String(b.code || '').toUpperCase()); if (!r) throw new Bad(404, 'Phòng này không còn mở.');
  const n = r.seats.findIndex(s => s && s.key === b.key); if (n < 0) throw new Bad(403, 'Bạn không còn ghế trong phòng này.');
  return [r, n];
}
function seat(b) { const s = find(b); s[0].at = Date.now(); return s; }
const sit = b => ({ key: crypto.randomBytes(16).toString('hex'), state: pack(b.state), res: null, gone: Date.now(), seen: Date.now() });
// Vị trí trong quầy: chỉ giữ bản mới nhất trong bộ nhớ, chuyển tối đa 5 lần mỗi giây, bản cuối luôn tới. Không tính là dấu hiệu còn sống.
const lim = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100;
function spot(p) {
  if (!p || ![p.x, p.z, p.a].every(Number.isFinite)) throw new Bad(400, 'Vị trí không hợp lệ.'); const [n, k] = Array.isArray(p.e) ? p.e : [];
  return JSON.stringify({
    x: lim(p.x, -1.6, 1.6), z: lim(p.z, 1.2, 3.7), a: lim(p.a, -3.14, 3.14), h: typeof p.h === 'string' && /^[\w-]{1,24}$/.test(p.h) ? p.h : '',
    e: [Number.isFinite(n) ? Math.floor(Math.max(0, Math.min(1e9, n))) : 0, typeof k === 'string' && /^[a-z]{2,10}$/.test(k) ? k : ''], m: p.m ? 1 : 0
  });
}
const point = (r, n) => { const p = r.seats[1 - n]?.pose; if (p) r.seats[n]?.res?.write(`event: pose\ndata: ${p}\n\n`); };
function move(r, n, p) {
  const s = r.seats[n], now = Date.now(); if (now - (s.from || 0) >= 1000) { s.from = now; s.count = 0; } if (++s.count > 12) throw new Bad(429, 'Gửi quá nhanh.');
  s.pose = spot(p); s.plan ||= setTimeout(() => { s.plan = null; s.last = Date.now(); if (r.seats[n] === s) point(r, 1 - n); }, Math.max(0, 200 - now + (s.last || 0)));
}
// Cứ 6 giây hỏi thăm một lần, máy nào im quá 20 giây (mất sóng, khoá màn hình) thì coi như rớt.
setInterval(() => {
  const n = Date.now();
  for (const [c, r] of rooms) {
    for (const s of r.seats) if (s?.res) { if (n - s.seen > 2e4) s.res.destroy(); else s.res.write('data: {"tick":1}\n\n'); }
    if (r.seats.every(s => !s?.res) && n - r.at > 6e5) rooms.delete(c);
  }
}, 6e3).unref();
function events(req, res, url) {
  const [r, n] = seat({ code: url.searchParams.get('code'), key: url.searchParams.get('key') }), s = r.seats[n];
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); res.write('retry: 1500\n\n');
  s.res?.end(); s.res = res; s.seen = Date.now(); tell(r, n); point(r, n); tell(r, 1 - n);
  res.on('close', () => { if (s.res !== res) return; s.res = null; s.gone = Date.now(); r.at = Date.now(); tell(r, 1 - n); });
}

const routes = {
  'POST duo/open'(b) {
    if (rooms.size >= 500) throw new Bad(503, 'Đang có quá nhiều phòng mở. Thử lại sau ít phút.');
    let code; do code = Array.from(crypto.randomBytes(5), x => ABC[x % ABC.length]).join(''); while (rooms.has(code));
    const s = sit(b); rooms.set(code, { at: Date.now(), seats: [s, null] }); return { code, key: s.key };
  },
  'POST duo/join'(b, u, res, req) {
    const r = rooms.get(String(b.code || '').toUpperCase()); if (!r) { limit('mã ' + ipOf(req), 1e9); throw new Bad(404, 'Không có phòng nào mang mã này. Kiểm tra lại từng chữ nhé.'); }
    const o = r.seats[1]; if (o && (o.res || Date.now() - o.gone < 3e4)) throw new Bad(409, 'Phòng này đã đủ hai người.');
    const s = r.seats[1] = sit(b); r.at = Date.now(); tell(r, 0); return { key: s.key };
  },
  'POST duo/ping'(b) { const [r, n] = seat(b); r.seats[n].seen = Date.now(); return {}; },
  'POST duo/state'(b) { const [r, n] = seat(b); r.seats[n].state = pack(b.state); r.seats[n].seen = Date.now(); tell(r, 1 - n); return {}; },
  'POST duo/pose'(b) { const [r, n] = find(b); move(r, n, b.pose); return {}; },
  'POST duo/leave'(b) { const [r, n] = seat(b), s = r.seats[n]; r.seats[n] = null; s.res?.end(); if (n === 0 || !r.seats[0]) { r.seats[1]?.res?.end(); rooms.delete(String(b.code).toUpperCase()); } else tell(r, 1 - n); return {}; },
  'GET me': (_, u) => ({ user: u, save: u && readSave(u.id) }),
  async 'POST register'(b, _, res) {
    const name = String(b.name || ''), pass = String(b.pass || '');
    if (!/^\w{3,20}$/.test(name)) throw new Bad(400, 'Tên đăng nhập: 3-20 ký tự, không dấu.');
    if (pass.length < 8 || pass.length > 100) throw new Bad(400, 'Mật khẩu cần từ 8 đến 100 ký tự.');
    const salt = crypto.randomBytes(16), hash = await scrypt(pass, salt, 64);
    try { q('INSERT INTO users(name,salt,hash,created) VALUES(?,?,?,?)').run(name, salt, hash, Date.now()); } catch (e) { if (/UNIQUE/.test(e.message)) throw new Bad(409, 'Tên này đã có người dùng.'); throw e; }
    return open(res, q('SELECT id,name FROM users WHERE name=?').get(name));
  },
  async 'POST login'(b, _, res) {
    const u = q('SELECT * FROM users WHERE name=?').get(String(b.name || ''));
    const h = await scrypt(String(b.pass || '').slice(0, 100), u ? u.salt : Buffer.alloc(16), 64); // luôn băm để thời gian trả lời không lộ tên có tồn tại hay không
    if (!u || !crypto.timingSafeEqual(h, u.hash)) throw new Bad(401, 'Sai tên đăng nhập hoặc mật khẩu.');
    return open(res, u);
  },
  'POST logout'(_, u, res, req) { const t = /sid=([\w-]+)/.exec(req.headers.cookie || '')?.[1]; if (t) q('DELETE FROM sessions WHERE token=?').run(sha(t)); res.setHeader('Set-Cookie', cookie('', 0)); return {}; },
  'PUT save'(b, u) {
    if (!b.save || typeof b.save !== 'object' || Array.isArray(b.save)) throw new Bad(400, 'Bản lưu không hợp lệ.');
    q('INSERT INTO saves VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET data=excluded.data,updated=excluded.updated').run(u.id, JSON.stringify(b.save), Date.now());
    const c = b.card || {}, nick = String(c.nick || u.name).trim().slice(0, 16);
    q(`INSERT INTO players(user_id,nick,face,story,endless,streak,nights,endings,duo,mate) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET nick=excluded.nick,face=excluded.face,story=excluded.story,endless=max(endless,excluded.endless),streak=max(streak,excluded.streak),nights=excluded.nights,endings=excluded.endings,mate=CASE WHEN excluded.duo>=duo THEN excluded.mate ELSE mate END,duo=max(duo,excluded.duo)`)
      .run(u.id, nick, int(c.face, 20), int(c.story, 60000), int(c.endless, 1e6), int(c.streak, 9999), int(c.nights, 20), int(c.endings, 4), int(c.duo, 1e6), String(c.mate || '').slice(0, 16));
    return {};
  },
  'GET top'(_, u, res, req, url) {
    const by = ['endless', 'duo'].includes(url.searchParams.get('by')) ? url.searchParams.get('by') : 'story';
    return { rows: q(`SELECT user_id id,nick,face,story,endless,streak,nights,endings,duo,mate FROM players WHERE ${by}>0 ORDER BY ${by} DESC LIMIT 50`).all().map(r => ({ ...r, me: r.id === u?.id })) };
  },
  'GET notes'(_, u, res, req, url) {
    return { rows: q(`SELECT n.id,n.sign,n.act,n.user_id,COALESCE(p.nick,us.name) nick,COALESCE(SUM(v.v>0),0) saved,COALESCE(SUM(v.v<0),0) hurt FROM notes n JOIN users us ON us.id=n.user_id LEFT JOIN players p ON p.user_id=n.user_id LEFT JOIN votes v ON v.note_id=n.id WHERE n.week=? GROUP BY n.id ORDER BY RANDOM() LIMIT 200`).all(int(url.searchParams.get('week'), 1e6)).map(({ user_id, ...r }) => ({ ...r, me: user_id === u?.id })) };
  },
  'POST notes'(b, u) {
    if (!SIGNS.includes(b.sign) || !ACTS.includes(b.act) || Math.abs(int(b.week, 1e6) - week()) > 1) throw new Bad(400, 'Lời để lại không hợp lệ.');
    q('DELETE FROM notes WHERE user_id=? AND week=? AND sign=? AND act<>?').run(u.id, int(b.week, 1e6), b.sign, b.act); // đổi lời thì bỏ luôn lượt cứu/hại cũ
    q('INSERT OR IGNORE INTO notes(user_id,week,sign,act) VALUES(?,?,?,?)').run(u.id, int(b.week, 1e6), b.sign, b.act); return {};
  },
  'POST votes'(b, u) {
    for (const x of (Array.isArray(b.list) ? b.list : []).slice(0, 10)) if (q('SELECT 1 FROM notes WHERE id=? AND user_id<>?').get(int(x.id, 2 ** 50), u.id)) q('INSERT INTO votes VALUES(?,?,?) ON CONFLICT(note_id,user_id) DO UPDATE SET v=excluded.v').run(int(x.id, 2 ** 50), u.id, x.v > 0 ? 1 : -1);
    return {};
  }
};
const FREE = new Set(['GET me', 'POST register', 'POST login', 'GET top', 'GET notes', 'POST logout', 'POST duo/open', 'POST duo/join', 'POST duo/state', 'POST duo/ping', 'POST duo/pose', 'POST duo/leave']);
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

function body(req) {
  return new Promise((ok, no) => {
    const parts = []; let n = 0;
    req.on('data', d => { n += d.length; if (n > 2e5) { no(new Bad(413, 'Dữ liệu gửi lên quá lớn.')); req.destroy(); } else parts.push(d); });
    req.on('end', () => { try { const j = parts.length ? JSON.parse(Buffer.concat(parts)) : {}; ok(j && typeof j === 'object' ? j : {}); } catch { no(new Bad(400, 'Dữ liệu gửi lên không hợp lệ.')); } }); req.on('error', no);
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  if (url.pathname.startsWith('/api/')) {
    const send = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
    try {
      if (req.method === 'GET' && url.pathname === '/api/duo/events') return events(req, res, url);
      const key = req.method + ' ' + url.pathname.slice(5), f = routes[key]; if (!Object.hasOwn(routes, key)) throw new Bad(404, 'Không có đường dẫn này.');
      if (req.method !== 'GET' && req.headers['content-type'] !== 'application/json' && key !== 'POST logout') throw new Bad(415, 'Cần gửi JSON.');
      if (key === 'POST login' || key === 'POST register') limit(ipOf(req));
      if (key === 'POST duo/open') limit('mở ' + ipOf(req), 40); if (key === 'POST duo/join') tired('mã ' + ipOf(req), 20); // chỉ đếm lần nhập sai mã
      const u = whoIs(req); if (!u && !FREE.has(key)) throw new Bad(401, 'Bạn cần đăng nhập.');
      send(200, await f(req.method === 'GET' ? {} : await body(req), u, res, req, url));
    } catch (e) { if (!(e instanceof Bad)) console.error(e); send(e instanceof Bad ? e.code : 500, { error: e instanceof Bad ? e.message : 'Máy chủ gặp lỗi. Thử lại sau nhé.' }); }
    return;
  }
  let p; try { p = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname))); } catch { res.writeHead(400).end(); return; }
  if (p !== ROOT && !p.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; }
  if (url.pathname === '/') p = path.join(ROOT, 'index.html');
  fs.readFile(p, (e, d) => { if (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Không tìm thấy'); return; } res.writeHead(200, { 'Content-Type': TYPE[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(d); });
});
server.listen(PORT, () => console.log(`Ca đêm thất lạc mở cửa tại http://localhost:${PORT}`));
