// Kiểm tra mọi khách trong kịch bản và 5000 khách ngẫu nhiên đều có đáp án khớp nội quy.
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'public/js', f), 'utf8');
const { S, A } = new Function(src('art.js') + src('story.js') + ';return {S:Story,A:Art}')();
let bad = 0;
const expect = (c, day) => {
  if (c.sign) return c.sol;
  if (c.noShadow || c.fingers > 5 || c.glow) return 'bell';
  const off = ['no', 'name', 'item'].some(k => c.tk[k] !== c.bk[k]);
  return off || day - c.tk.date > 7 || c.red || c.pay ? 'refuse' : 'give';
};
S.NIGHTS.forEach((n, i) => n.q.filter(x => x.type === 'c').forEach(c => {
  if (expect(c, n.date) !== c.sol) { bad++; console.log('Sai đáp án: đêm', i + 1, c.name); }
  if (c.look.skin && !A.SKIN[c.look.skin]) { bad++; console.log('Thiếu màu da:', c.name); }
  if (!A.ITEMS[c.tk.item] || !A.HAIR[c.look.hair] || !A.FABRIC[c.look.color]) { bad++; console.log('Thiếu hình:', c.name); }
}));
const cnt = {};
for (let i = 0; i < 5000; i++) { const c = S.gen(9); cnt[c.sol] = (cnt[c.sol] || 0) + 1; if (expect(c, S.DATE) !== c.sol) { bad++; console.log('Sai đáp án ngẫu nhiên', c.why); } }
console.log('Phân bố ca vô tận:', cnt, '| Lỗi:', bad);
process.exit(bad ? 1 : 0);
