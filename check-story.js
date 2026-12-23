// Kiểm tra mọi khách trong kịch bản và 5000 khách ngẫu nhiên đều có đáp án khớp nội quy,
// và tên trên thẻ của người chơi được điền đúng vào mọi câu.
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'public/js', f), 'utf8');
const { S, A } = new Function(src('art.js') + src('story.js') + ';return {S:Story,A:Art}')();
let bad = 0;
const check = (ok, ...msg) => { if (!ok) { bad++; console.log(...msg); } };
const expect = (c, day) => {
  if (c.sign) return c.sol;
  if (c.noShadow || c.fingers > 5 || c.glow) return 'bell';
  const off = ['no', 'name', 'item'].some(k => c.tk[k] !== c.bk[k]);
  return off || day - c.tk.date > 7 || c.red || c.pay ? 'refuse' : 'give';
};
const answers = () => S.NIGHTS.forEach((n, i) => n.q.filter(x => x.type === 'c').forEach(c => {
  check(expect(c, n.date) === c.sol, 'Sai đáp án: đêm', i + 1, c.name);
  check(!c.look.skin || A.SKIN[c.look.skin], 'Thiếu màu da:', c.name);
  check(A.ITEMS[c.tk.item] && A.HAIR[c.look.hair] && A.FABRIC[c.look.color], 'Thiếu hình:', c.name);
}));
answers();

/* ---------- tên người chơi ---------- */
const parts = { NIGHTS: S.NIGHTS, RULES: S.RULES, ENDINGS: S.ENDINGS, MEM: S.MEM, BOOK: S.BOOK, SIGNS: S.SIGNS, ACTS: S.ACTS };
const texts = (o = parts, at = '', out = {}) => {
  for (const k in o) if (typeof o[k] === 'string') out[at + k] = o[k]; else if (o[k] && typeof o[k] === 'object') texts(o[k], at + k + '.', out);
  return out;
};
const first = texts();
check(S.NAME === 'bạn', 'Chưa có tên thì phải gọi là bạn:', S.NAME);
for (const [k, t] of Object.entries(first)) {
  check(!/\{/.test(t), 'Sót chỗ điền tên:', k, t);
  check(!/(?<!\p{L})(An|AN)(?!\p{L})/u.test(t), 'Còn gọi người chơi là An:', k, t);
  check(!/[—–→←]/.test(t), 'Có gạch ngang dài hoặc mũi tên:', k, t);
}
// Giữ sẵn vài tham chiếu như game.js đang làm, đổi tên xong phải thấy ngay.
const { NIGHTS } = S, intro = NIGHTS[0].intro, stranger = NIGHTS[5].q.find(e => e.tk?.item === 'you');
const drawer = NIGHTS[5].q.find(e => e.still === 'you');
check(S.named('Mốc A') === 'Mốc A', 'named() phải trả lại tên đã làm sạch');
const mark = texts(), places = Object.keys(mark).filter(k => mark[k] !== first[k]);
check(places.length === 10, 'Số chỗ gọi tên đã đổi:', places.length, places);

const NICKS = [
  ['Hưng'], ['Minh Anh'], ['Bé Na'], ['An'], ['đêm'], ['  Lê   Thị  Bưởi ', 'Lê Thị Bưởi'], ['O\'Brien & "Co"', 'OBrien Co'],
  ['<img src=x onerror=1>', 'img src=x onerro'], ['<script>`alert`</script>', 'scriptalert/scri'], ['$& $1 $$', '$ $1 $$'], ['{TEN}'], ['__proto__'],
  ['Nguyễn Thị Minh Khai', 'Nguyễn Thị Minh'], ['Hu\u031Bng'.normalize('NFD'), 'Hưng'], ['a\nb\tc', 'a b c'], ['👻'.repeat(20), '👻'.repeat(16)],
  ['', 'bạn'], ['   ', 'bạn'], ['<<>>', 'bạn'], [null, 'bạn'], [undefined, 'bạn'], [12345, '12345']
];
for (const [nick, want = nick] of NICKS) {
  S.named(nick);
  check(S.NAME === want, 'Tên sai:', nick, S.NAME);
  const now = texts();
  S.named(S.NAME);
  check(JSON.stringify(texts()) === JSON.stringify(now), 'Gọi lại phải ra y như cũ:', nick);
  for (const k in now) {
    const t = mark[k].replaceAll('MỐC A', () => want.toLocaleUpperCase('vi')).replaceAll('Mốc A', () => want);
    check(now[k] === t, 'Điền tên sai chỗ:', k, now[k]);
    if (places.includes(k)) check(!/[<>&"'`]/.test(now[k]), 'Tên chưa sạch:', now[k]);
  }
  check(intro === S.NIGHTS[0].intro && intro[0].includes(want), 'Lời mở đầu chưa theo tên mới');
  check(stranger.tk.name === want && stranger.bk.name === want, 'Phiếu và sổ của người chơi chưa theo tên mới');
  check(drawer.ch.every(c => c.r.includes(want.toLocaleUpperCase('vi'))), 'Ngăn số 0 chưa theo tên mới');
}
answers();
S.named('');
check(JSON.stringify(texts()) === JSON.stringify(first), 'Đổi tên làm hỏng câu gốc');

/* ---------- ca vô tận ---------- */
const cnt = {};
for (let i = 0; i < 5000; i++) { const c = S.gen(9); cnt[c.sol] = (cnt[c.sol] || 0) + 1; check(expect(c, S.DATE) === c.sol, 'Sai đáp án ngẫu nhiên', c.why); }
console.log(`Tên người chơi: ${places.length} chỗ, ${NICKS.length} tên thử.`);
console.log('Phân bố ca vô tận:', cnt, '| Lỗi:', bad);
process.exit(bad ? 1 : 0);
