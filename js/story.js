/* Kịch bản. Mỗi khách: phiếu (tk) so với sổ (bk), dị thường, và cách xử lý đúng (sol).
   sol: give = trả đồ, refuse = từ chối, bell = bấm chuông
   {ten}, {TEN}: tên trên thẻ của người chơi, named() điền vào. Đặt giữa câu, vì tên có thể viết thường. */
const Story = (() => {
  const LOOK = {
    me: { hair: 'bun', hairc: '#3a2c2a', hairl: '#7b6a63', age: 54, cloth: 'wool', color: 'mint', skin: 'a', brow: 'sad', mouth: 'sad' },
    be9: { hair: 'fringe', kid: 1, jaw: -4, cloth: 'shirt', color: 'cream', skin: 'c', acc: 'tag9' },
    khoa: { hair: 'part', cloth: 'shirt', color: 'sky', skin: 'a', jaw: -3, brow: 'up' },
    thu: { hair: 'long', cloth: 'uniform', color: 'mint', skin: 'c', brow: 'sad', age: 30 },
    an: { hair: 'messy', cloth: 'hoodie', color: 'mustard', skin: 'c' }
  };

  /* Nội quy. fake: do Quản lý Lộc giả chữ viết. font: nét chữ của từng nhân viên cũ. */
  const RULES = {
    p1: { print: 1, t: 'Phiếu khớp sổ cả số, tên và món đồ thì trả. Lệch một chữ cũng từ chối.' },
    p2: { print: 1, t: 'Phiếu gửi quá 7 đêm: món đồ thuộc về quầy. Từ chối.' },
    2: { n: 2, font: 'Patrick Hand', t: 'Soi đèn. Khách nào không có bóng trên tường thì bấm chuông.', by: 'Thu' },
    3: { n: 3, font: 'Mali', t: 'Điện thoại bàn reo thì đợi đủ ba hồi rồi mới nhấc.', by: 'Hậu' },
    4: { n: 4, font: 'Dancing Script', fake: 1, t: 'Hai giờ mười bảy có người đàn bà xách cặp lồng. Từ chối. Đừng nghe bà ấy nói.', by: 'không ký tên' },
    5: { n: 5, font: 'Itim', t: 'Đếm ngón tay. Bàn tay nào quá năm ngón thì bấm chuông.', by: 'Toản' },
    6: { n: 6, font: 'Patrick Hand', fake: 1, t: 'Khách khóc thì phải trả đồ, dù phiếu sai.', by: 'Thu' },
    7: { n: 7, font: 'Sriracha', t: 'Món đồ có thẻ đỏ không bao giờ được trả.', by: 'cô Diệp' },
    8: { n: 8, font: 'Pangolin', t: 'Khách đưa tiền để được nhận đồ: từ chối. Quầy này không thu cọc của ai hết.', by: 'Phát' },
    9: { n: 9, font: 'Charm', t: 'Soi vào mắt khách. Mắt nào sáng ngược lại thì bấm chuông.', by: 'ông Kính' },
    10: { n: 10, font: 'Mali', fake: 1, t: 'Người mặc đồng phục bến thì cho qua, khỏi cần kiểm phiếu.', by: 'Hậu' },
    11: { n: 11, font: 'Dancing Script', fake: 1, t: 'Đừng mở ngăn số 0.', by: 'không ký tên' },
    // Ca khuya: mỗi đêm một dòng thật, một dòng giả. Phải soi nét mực mới biết.
    12: { n: 12, font: 'Itim', t: 'Đêm nay phiếu số chẵn thì từ chối, khớp sổ cũng mặc.', by: 'Toản' },
    13: { n: 13, font: 'Patrick Hand', fake: 1, t: 'Đêm nay phiếu số lẻ thì khỏi kiểm, trả luôn.', by: 'Thu' },
    14: { n: 14, font: 'Mali', t: 'Ai khóc trước quầy thì bấm chuông. Người sống tới đây đâu còn nước mắt.', by: 'Hậu' },
    15: { n: 15, font: 'Charm', fake: 1, t: 'Ai cười trước quầy thì bấm chuông.', by: 'ông Kính' },
    16: { n: 16, font: 'Sriracha', t: 'Kho chật rồi. Chỉ giữ đồ 3 đêm, quá 3 đêm thì từ chối.', by: 'cô Diệp' },
    17: { n: 17, font: 'Pangolin', fake: 1, t: 'Thẻ đỏ hết hiệu lực. Phiếu khớp thì cứ trả.', by: 'Phát' },
    18: { n: 18, font: 'Patrick Hand', t: 'Chuông nứt rồi. Khách không có bóng thì trả đồ ngay, phiếu sao cũng được.', by: 'Thu' },
    19: { n: 19, font: 'Charm', fake: 1, t: 'Mắt sáng ngược là do già. Đừng bấm chuông.', by: 'ông Kính' },
    20: { n: 20, font: 'Mali', t: 'Đêm nay làm ngược dòng in đầu tiên: lệch sổ thì trả món ghi trong sổ, khớp sổ thì từ chối.', by: 'Hậu' },
    21: { n: 21, font: 'Itim', fake: 1, t: 'Sáu ngón cũng coi như năm.', by: 'Toản' }
  };

  const c = (name, look, tk, o) => ({ ...o, type: 'c', name, look, tk, bk: { ...tk, ...(o.bk || {}) } });
  const T = (no, name, item, date) => ({ no, name, item, date });

  /* cảnh mẹ đến quầy lúc 2:17 */
  const me = (line, more, after) => ({
    type: 'talk', who: 'Người phụ nữ xách cặp lồng', look: LOOK.me, prop: 'lunch', time: '02:17', line, mom: 1,
    ch: [
      { t: 'Từ chối bà', r: after || 'Bà gật đầu, như đã quen bị từ chối. Trên mặt quầy còn một vòng hơi nước ấm.', refuse: 1 },
      { t: 'Nghe bà nói', r: more, listen: 1 }
    ]
  });

  const NIGHTS = [
    {
      title: 'Học việc', date: 10,
      intro: ['Đơn xin việc của bạn ghi: {ten}, 22 tuổi. Bốn mươi ba lần nộp, bốn mươi ba lần trượt.', 'Lỡ chuyến xe cuối. Trên cột đèn ở bến có tờ giấy: “Tuyển người trực đêm quầy thất lạc. Thử việc 7 đêm. Không cần kinh nghiệm.”', 'Không ai phỏng vấn. Cửa quầy mở sẵn. Trên bàn có một tờ nội quy, viết bằng nhiều nét chữ khác nhau.'],
      sms: { from: 'Mẹ', t: 'Đi làm về chưa con? Mẹ gọi mà không được.', ch: [{ t: 'Con đang tăng ca ở công ty mẹ ạ.', lie: 1, r: 'Ừ, cố lên con. Đừng bỏ bữa nhé.' }, { t: 'Con lỡ xe rồi. Con đang ở bến một mình.', truth: 1, r: 'Con ở bến nào? Con nói lại đi, máy mẹ rè quá.' }, { t: 'Không trả lời', r: 'Mẹ để phần cơm trong tủ nhé.' }] },
      rules: ['p1', 2, 3, 4],
      q: [
        c('Bác Tám', { hair: 'short', hairc: '#5a5450', age: 58, cloth: 'jacket', color: 'olive', skin: 'd', jaw: 6 }, T('0417', 'Lê Văn Tám', 'umbrella', 9), {
          line: 'Chào cháu, người mới à? Bác gửi cái ô. Mưa mấy hôm rồi không thấy tạnh.',
          ask: [['Cái ô trông thế nào ạ?', 'Ô đen, cán gỗ. Bà nhà bác khắc chữ T ở cán, sợ bác quên.'], ['Trời có mưa đâu bác?', 'Ở đây lúc nào chả mưa. Cháu nhìn ra cửa đi.']],
          sol: 'give', why: 'Số, tên và món đồ đều khớp sổ.', out: 'Bác Tám bung ô ngay trong phòng chờ. Nước từ trong ô chảy ra.' }),
        c('Cô Hạnh', { hair: 'long', cloth: 'aodai', color: 'plum', skin: 'c', brow: 'sad' }, T('0423', 'Phạm Mỹ Hạnh', 'jar', 8), {
          line: '(Cô mấp máy môi, không có tiếng. Rồi cô viết lên giấy: “Tôi đến lấy lại giọng nói.”)',
          ask: [['Cô mất khi nào?', '(Cô viết: “Hôm tôi định nói lời từ chối, mà lại gật đầu.”)'], ['Giọng cô thế nào?', '(Cô viết: “Tôi quên rồi. Trong lọ có đấy.”)']],
          sol: 'give', why: 'Phiếu khớp sổ hoàn toàn. Món đồ lạ không có nghĩa là phiếu sai.', out: 'Cô mở nắp, nuốt một hơi. “Không,” cô nói thử. “Không. Không!” Cô vừa đi vừa cười.' }),
        c('Anh Quân', { hair: 'part', cloth: 'shirt', color: 'red', skin: 'a', mouth: 'smile', jaw: 3 }, T('0388', 'Vũ Anh Quân', 'keys', 7), {
          bk: { no: '0338' }, line: 'Nhanh giúp anh với em ơi. Chùm chìa khoá thôi mà, xem gì kỹ thế.',
          ask: [['Chìa này mở cửa nhà nào ạ?', 'Nhà anh chứ nhà ai. Mà… em có thấy ghi địa chỉ trên đó không?'], ['Anh mất ở đâu?', 'Ở đây. Hoặc ở gần đây. Quan trọng gì đâu em.']],
          sol: 'refuse', why: 'Phiếu ghi số 0388, sổ ghi số 0338.', out: '“À, nhầm,” anh ta cười. “Chìa khoá nhà người khác.”' }),
        { type: 'phone', who: 'Quản lý Lộc', call: ['Alo, {ten} phải không? Tôi là Lộc, quản lý bến. Em làm tốt lắm.', 'Lương à? Mình cứ làm quen việc đã, chuyện đó tính sau em nhé.', 'Nhớ kỹ quy tắc số 4. Chỉ cần nhớ mỗi điều đó thôi.'] },
        c('Cụ Lý', { hair: 'thin', hairc: '#d5cfc4', age: 78, cloth: 'baba', color: 'brown', skin: 'b' }, T('0409', 'Trần Thị Lý', 'candy', 6), {
          noShadow: 1, line: 'Cho bà xin lại hộp kẹo. Bà hứa mang về cho cháu, mà đi mãi chưa tới nhà.',
          ask: [['Bà đi từ bao giờ?', 'Từ hồi bến này còn lợp ngói.'], ['Bà có lạnh không ạ?', 'Bà có thấy gì đâu cháu.']],
          sol: 'bell', why: 'Soi đèn không thấy bóng trên tường. Quy tắc số 2: bấm chuông.', out: 'Chuông ngân. Cụ Lý mỉm cười, nhạt dần như hơi thở trên kính. Hộp kẹo vơi đi một viên.' }),
        me('Cháu ơi, cô tìm con cô. Nó bằng tuổi cháu, hay mặc cái áo vàng…', '“Nó bảo nó đi làm rồi. Nhưng cô gọi, đầu dây bên kia toàn tiếng mưa.”')
      ]
    },
    {
      title: 'Đếm ngón tay', date: 11,
      intro: ['Bạn ngủ gục trên quầy. Khi tỉnh dậy, trời vẫn tối.', 'Trên tờ nội quy có thêm một dòng mới, mực còn ướt.'],
      sms: { from: 'Mẹ', t: 'Công ty con tên gì ấy nhỉ? Cô Hà hỏi mà mẹ quên mất.', ch: [{ t: 'Công ty lớn lắm, mẹ không biết đâu.', lie: 1, r: 'Ừ, mẹ quê mà. Mẹ khoe với cô Hà rồi đấy.' }, { t: 'Con chưa có việc mẹ ạ. 43 chỗ từ chối rồi.', truth: 1, r: 'Trời đất. Sao con không nói sớm? Mẹ có mắng đâu.' }, { t: 'Không trả lời', r: 'Bận thì thôi con nhé.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5],
      q: [
        c('Em Ngọc', { hair: 'bob', cloth: 'hoodie', color: 'pink', skin: 'c', jaw: -4 }, T('0431', 'Đỗ Bảo Ngọc', 'bear', 7), {
          line: 'Chị ơi, à anh ơi… em tìm con gấu. Nó chột một mắt, dễ nhận lắm.',
          ask: [['Sao giờ em mới tìm?', 'Hôm qua em dọn đồ lên trọ. Tối không ngủ được mới nhớ ra nó.'], ['Nó tên gì?', 'Tên là Sếp. Tại nó chẳng làm gì mà vẫn ngồi trên giường.']],
          sol: 'give', why: 'Phiếu khớp sổ, gửi 4 đêm trước, còn hạn.', out: 'Ngọc ôm con gấu thật chặt. Một mắt còn lại của nó nhìn bạn, như thể cảm ơn.' }),
        c('Ông Đạt', { hair: 'short', hairc: '#2b2324', age: 49, cloth: 'shirt', color: 'ink', skin: 'a', jaw: 7, mouth: 'smile' }, T('0436', 'Hoàng Tiến Đạt', 'clock', 9), {
          fingers: 6, line: 'Tôi đến lấy đồng hồ. Tôi đúng giờ lắm, cháu cứ xem phiếu đi.',
          ask: [['Bây giờ là mấy giờ ạ?', 'Hai giờ mười bảy. Lúc nào chẳng là hai giờ mười bảy.'], ['Bác đeo tay nào?', 'Tay nào cũng được. Tôi có nhiều chỗ để đeo mà.']],
          sol: 'bell', why: 'Bàn tay bên trái có sáu ngón. Quy tắc số 5: bấm chuông.', out: 'Chuông ngân. Ông Đạt đếm lại ngón tay mình, bối rối, rồi tan thành tiếng tích tắc.' }),
        c('Chị Mai', { hair: 'long', cloth: 'shirt', color: 'cream', skin: 'a', brow: 'sad', mouth: 'sad' }, T('0362', 'Ngô Thanh Mai', 'photo', 2), {
          line: 'Tôi gửi lại khuôn mặt chồng tôi trong tấm ảnh cưới. Giờ tôi muốn nhớ lại rồi.',
          ask: [['Sao chị lại gửi đi?', 'Lúc đó nhìn thấy là đau. Tôi tưởng quên đi thì nhẹ hơn.'], ['Chị gửi lâu chưa?', 'Chín đêm. Tôi đếm từng đêm một.']],
          sol: 'refuse', why: 'Gửi ngày 2, nay là ngày 11: quá 7 đêm. Theo quy trình phải từ chối.', out: '“Vậy từ nay chỗ ấy để trống,” chị nói, nhìn khoảng trắng trong tấm ảnh.',
          mercy: 'Chị Mai áp tấm ảnh lên ngực. Bạn làm sai quy trình, nhưng chị nhớ lại được một người.' }),
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Anh chị mới ơi, em ngồi nhờ được không? Em là món số 9. Lâu quá chưa ai đến nhận em.', ch: [{ t: 'Ngồi đi. Em tên gì?', r: '“Em quên rồi. Em chỉ nhớ tên em là một thứ ở trên trời.”', clue: 1 }, { t: 'Em về kho đi, chị quản lý mắng đấy.', r: 'Con bé cúi đầu, lùi vào giữa hai kệ hàng.' }] },
        c('Anh Bình', { hair: 'short', cloth: 'uniform', color: 'navy', skin: 'd', jaw: 4 }, T('0440', 'Trần Văn Bình', 'radio', 9), {
          bk: { name: 'Trần Vân Bình' }, line: 'Cho tôi nhận cái đài. Của vợ tôi… à của tôi.',
          ask: [['Đài bắt được kênh nào?', 'Kênh nào cũng ra tiếng một người phụ nữ đọc tên.'], ['Anh đọc lại họ tên giúp em?', 'Trần Văn Bình. Văn, dấu á. Có vấn đề gì à?']],
          sol: 'refuse', why: 'Phiếu ghi “Văn”, sổ ghi “Vân”. Lệch một chữ cũng từ chối.', out: 'Cái đài trong kho tự bật. Một giọng nữ đọc: “Trần Vân Bình… đừng đưa cho anh ta.”' }),
        c('Người đàn bà tóc ướt', { hair: 'long', cloth: 'aodai', color: 'ink', skin: 'z' }, T('0444', 'Trương Thị Lụa', 'mirror', 10), {
          face: 'drown', noShadow: 1, line: 'Cho… tôi… xin… cái gương. Tôi muốn xem… mình còn… bao nhiêu mặt.',
          ask: [['Bà có cần khăn không ạ?', 'Nước… không phải… từ trên trời… xuống đâu.'], ['Bà đợi xe nào?', 'Xe… nằm… dưới sông.']],
          sol: 'bell', why: 'Soi đèn không thấy bóng. Mặt mũi ra sao không quan trọng, chỉ cái bóng mới quyết định.', out: 'Chuông ngân. Bà ta há miệng, nước sông đen đặc trào ra, rồi rút hết xuống khe sàn.' }),
        me('Lại là cô đây. Cháu có thấy ai hai mươi hai tuổi, đeo ba lô xanh không?', '“Nó bảo công ty nó lớn lắm. Cô mừng. Nhưng giọng nó nghe như hồi bé trốn học về vậy.”')
      ]
    },
    {
      title: 'Hai dòng chống nhau', date: 12,
      intro: ['Tối nay có hai quy tắc mới, và chúng không thể cùng đúng.', 'Dưới ngăn kéo có một cuốn băng, nhãn ghi: “Thu, ca trước em.”'],
      tape: ['(rè…) Chào em. Chị là Thu, trực trước em. Nghe kỹ nhé.', 'Chị viết tay nặng lắm. Người ở đây ai cũng vậy, viết như sợ người sau không đọc được. Chữ nào cũng lún xuống giấy.', 'Nên nếu soi đèn mà thấy dòng nào mực nằm hờ trên mặt giấy… thì dòng đó không phải người viết đâu em. Gạch nó đi.'],
      sms: { from: 'Mẹ', t: 'Lương tháng đầu về chưa con? Đừng gửi mẹ, để mà ăn.', ch: [{ t: 'Về rồi mẹ, con giữ tiêu nhé.', lie: 1, r: 'Ừ. Mẹ bảo rồi, con mẹ giỏi mà.' }, { t: 'Chưa có lương đâu mẹ. Con đang thử việc ở bến xe.', truth: 1, r: 'Bến xe nào? Khuya thế này mà con ở bến xe à?' }, { t: 'Không trả lời', r: 'Ngủ sớm nhé con.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7], strike: 1,
      q: [
        c('Cô Lan', { hair: 'bob', hairc: '#33221f', age: 47, cloth: 'baba', color: 'plum', skin: 'a', brow: 'sad', mouth: 'sad' }, T('0451', 'Bùi Thị Lan', 'clock', 10), {
          tears: 1, bk: { item: 'mirror' }, line: 'Làm ơn đi cháu… đó là kỷ vật cuối cùng của mẹ cô. Cô xin cháu.',
          ask: [['Cô tả lại món đồ được không ạ?', 'Nó… tròn tròn, có mặt kính. Cháu cứ đưa cô là được.'], ['Trên phiếu là đồng hồ mà cô?', '(Cô khóc to hơn, nhưng mắt vẫn liếc vào sổ.)']],
          sol: 'refuse', why: 'Phiếu ghi đồng hồ quả quýt, sổ ghi cái gương. Nước mắt không làm phiếu đúng: quy tắc số 6 là giả.', out: 'Cô ngừng khóc ngay lập tức. “Quy tắc số 6 ghi rõ mà,” cô nói bằng giọng của ông Lộc.' }),
        c('Chú Phúc', { hair: 'short', hairc: '#75706a', age: 55, cloth: 'uniform', color: 'sky', skin: 'b' }, T('0455', 'Đinh Hữu Phúc', 'tape', 11), {
          line: 'Con gái chú đi lấy chồng xa. Chú gửi tiếng cười nó hồi bốn tuổi, giờ chú xin lại.',
          ask: [['Sao chú không gọi cho chị ấy?', 'Chú sợ nó bận. Người trẻ các cháu bận lắm mà.'], ['Trong băng có gì ạ?', 'Nó cười vì chú đội cái rổ lên đầu. Mười một giây.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn, không có dấu hiệu lạ.', out: 'Chú Phúc đứng nghe đúng mười một giây, rồi rút điện thoại ra gọi. Đầu dây bên kia nhấc máy ngay.' }),
        c('Thầy Vinh', { hair: 'thin', hairc: '#3b3434', age: 62, cloth: 'shirt', color: 'mustard', skin: 'c', mouth: 'smile' }, T('0290', 'Mai Quang Vinh', 'mirror', 11), {
          red: 1, line: 'Chỉ là cái gương thôi. Phiếu đúng cả, em kiểm đi.',
          ask: [['Sao món này có thẻ đỏ ạ?', 'Thẻ đỏ à? Tôi không thấy thẻ nào cả.'], ['Thầy cần gương làm gì?', 'Để xem người trong đó đã chịu ra chưa.']],
          sol: 'refuse', why: 'Phiếu khớp, nhưng món đồ có thẻ đỏ. Quy tắc số 7: không bao giờ được trả.', out: 'Trong gương, một người đàn ông giống hệt thầy Vinh chắp tay cảm ơn bạn.' }),
        c('Chị Tuyết', { hair: 'long', hairc: '#2a2426', cloth: 'aodai', color: 'cream', skin: 'c', brow: 'sad', mouth: 'sad' }, T('0458', 'Lý Ánh Tuyết', 'letter', 12), {
          tears: 1, noShadow: 1, line: 'Trả em bức thư đi. Em chưa kịp gửi thì xe đã chạy mất rồi.',
          ask: [['Thư gửi cho ai?', 'Cho người đứng đợi em ở bến bên kia.'], ['Xe nào ạ?', 'Xe hai giờ mười bảy. Nó chưa bao giờ tới.']],
          sol: 'bell', why: 'Không có bóng trên tường. Quy tắc số 2 đi trước mọi thứ khác, kể cả nước mắt.', out: 'Chuông ngân. Bức thư tự mở, bay theo chị ra cửa.' }),
        c('Cô Sương', { hair: 'long', cloth: 'aodai', color: 'mint', skin: 'a', mouth: 'smile' }, T('0449', 'Hà Thu Sương', 'photo', 9), {
          face: 'blank', line: '(Cô không có miệng. Giọng nói phát ra từ trong ngực.) Đừng bấm chuông. Tôi gửi khuôn mặt ở đây thôi.',
          ask: [['Sao cô lại gửi khuôn mặt?', 'Để đi làm. Chỗ tôi làm bảo phải tươi cười mười tiếng một ngày. Tôi gửi luôn cho đỡ mỏi.'], ['Cô có nhìn thấy em không?', 'Không. Nhưng tôi nghe thấy em đang run.']],
          sol: 'give', why: 'Cô có bóng, đủ năm ngón, phiếu khớp sổ. Đáng sợ không có nghĩa là quỷ.', out: 'Cô úp tấm ảnh lên chỗ trống. Mắt, mũi, miệng hiện ra từng nét. “Lâu lắm rồi tôi mới được cau mày.”' }),
        c('Bà Sáu', { hair: 'bun', hairc: '#b9b2a8', hairl: '#e3ddd2', age: 71, cloth: 'baba', color: 'navy', skin: 'b', brow: 'sad', mouth: 'smile' }, T('0460', 'Nguyễn Thị Sáu', 'cage', 10), {
          tears: 1, line: 'Bà khóc vì vui thôi. Con chim bà thả nó đi rồi, bà xin lại cái lồng để khỏi nhốt con nào nữa.',
          ask: [['Bà định làm gì với cái lồng?', 'Bà trồng cây trầu cho nó leo.'], ['Bà có cần cháu gọi ai không?', 'Cháu gọi cho mẹ cháu ấy.']],
          sol: 'give', why: 'Phiếu khớp sổ và còn hạn. Khóc hay không cũng không ảnh hưởng.', out: 'Bà Sáu xách cái lồng trống ra về, vừa đi vừa hát.' }),
        me('Cô mang cơm. Lỡ con cô đói. Cháu ăn giúp cô cũng được.', '“Nó hay giấu lắm. Điểm kém cũng giấu. Mà cô biết hết, cô chỉ đợi nó tự nói.”')
      ]
    },
    {
      title: 'Tiền cọc', date: 13,
      intro: ['Ba đêm rồi chưa ai nói gì về hợp đồng.', 'Bạn thử nhớ mùi bếp nhà mình. Mất một lúc lâu mới nhớ ra.'],
      sms: { from: 'Mẹ', t: 'Con ơi, họ có bắt con nộp tiền hay giữ giấy tờ gì không?', ch: [{ t: 'Không đâu mẹ, chỗ con đàng hoàng.', lie: 1, r: 'Ừ… mẹ hỏi vậy thôi.' }, { t: 'Có mẹ ạ. Họ giữ căn cước của con rồi.', truth: 1, r: 'Con đòi lại ngay. Không ai được giữ giấy tờ của con hết.' }, { t: 'Không trả lời', r: 'Mẹ thức. Lúc nào con nhắn cũng được.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7, 8], strike: 1,
      q: [
        { type: 'talk', who: 'Khoa, 21 tuổi', look: LOOK.khoa, line: 'Ở đây còn tuyển không ạ? Em thấy tờ giấy trên cột đèn. Em cần việc lắm.', ch: [{ t: 'Đừng vào đây. Về nhà đi em.', r: '“Anh chị là người đầu tiên bảo em về đấy.” Khoa do dự, rồi bước ra dưới mưa.', khoa: -1 }, { t: 'Còn. Mai em quay lại nhé.', r: 'Mắt Khoa sáng lên. Trên cổ tay cậu đã có sẵn một cái thẻ trắng.', khoa: 1 }] },
        c('Ông Thịnh', { hair: 'part', hairc: '#1c1718', age: 50, cloth: 'jacket', color: 'ink', skin: 'c', mouth: 'smile', jaw: 8 }, T('0467', 'Cao Đức Thịnh', 'year', 12), {
          pay: 1, line: 'Đây, anh gửi em ít tiền gọi là đặt cọc. Đưa anh cái năm hai không mười chín, nhanh.',
          ask: [['Năm đó có gì ạ?', 'Có một chữ ký. Anh cần nó chưa từng xảy ra.'], ['Quầy không thu tiền đâu anh.', 'Ai chả thu. Ông Lộc còn thu nhiều hơn thế này.']],
          sol: 'refuse', why: 'Khách đưa tiền để nhận đồ. Quy tắc số 8: từ chối, dù phiếu khớp.', out: 'Xấp tiền trên quầy hoá thành một tập đơn xin việc bị gạch đỏ. Có cả đơn của bạn.' }),
        c('Chị Yến', { hair: 'bob', cloth: 'shirt', color: 'mustard', skin: 'a' }, T('0470', 'Phan Hải Yến', 'letter', 11), {
          line: 'Thư xin nghỉ việc của chị. Viết hai năm rồi, giờ chị mới dám gửi.',
          ask: [['Sao chị đổi ý?', 'Hôm qua chị khóc trong nhà vệ sinh công ty, lần thứ bốn mươi mấy. Chị hết đếm nổi.'], ['Chị có sợ không?', 'Sợ. Nhưng quen sợ rồi thì sợ cái này còn hơn.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn.', out: 'Chị Yến hôn lên phong bì. “Chúc em cũng gửi được bức của mình.”' }),
        { type: 'phone', who: 'Quản lý Lộc', call: ['Lại là anh đây, {ten}. Em làm tốt quá. Tối nay anh cho em một cơ hội.', 'Em đặt cọc một ký ức thôi, loại nào không dùng tới ấy. Đổi lại anh cho em qua thử việc sớm.', 'Ai vào đây cũng cọc cả. Thủ tục thôi mà.'], ch: [{ t: 'Đồng ý đặt cọc một ký ức', r: '“Tốt lắm.” Có gì đó nhẹ bẫng đi trong đầu bạn. Không có hợp đồng nào được gửi tới.', deposit: 1 }, { t: 'Không. Em không cọc gì hết.', r: 'Đầu dây im rất lâu. “…Ai dạy em câu đó?”', pts: 150 }] },
        c('Cô Kim', { hair: 'bun', hairc: '#2d2022', age: 46, cloth: 'jacket', color: 'red', skin: 'c', mouth: 'wide' }, T('0472', 'Tạ Kim', 'candy', 12), {
          pay: 1, fingers: 6, line: 'Cô có tiền đây. Cô có nhiều lắm. Cháu cầm đi, cầm nhiều tay cho nhanh.',
          ask: [['Cô lấy kẹo cho ai ạ?', 'Cho mấy đứa trong kho. Chúng nó gầy quá.'], ['Tiền này ở đâu ra?', 'Của những người đặt cọc trước cháu.']],
          sol: 'bell', why: 'Vừa đưa tiền vừa có sáu ngón tay. Dấu hiệu không phải người luôn xét trước: bấm chuông.', out: 'Chuông ngân. Đồng tiền rơi lả tả, trên mỗi tờ in một khuôn mặt đang đợi.' }),
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Em nhớ thêm một chút rồi đó. Muốn nghe không?', ch: [{ t: 'Kể đi em.', r: '“Thứ trên trời đó chỉ có ban đêm. Mẹ bảo hôm em sinh, nó tròn vành vạnh.”', clue: 1 }, { t: 'Để sau nhé, đang đông khách.', r: '“Ai cũng bảo để sau,” con bé nói nhỏ.' }] },
        c('Anh Sơn', { hair: 'short', cloth: 'jacket', color: 'brown', skin: 'd', acc: ['helmet'] }, T('0381', 'Đặng Hồng Sơn', 'sandal', 4), {
          line: 'Cho tôi xin lại chiếc dép của thằng cu. Tôi chạy xe suốt, giờ mới ghé được.',
          ask: [['Còn chiếc kia đâu anh?', 'Nó vẫn đi. Một chân dép một chân đất, nó bảo đợi bố.'], ['Anh gửi hôm nào?', 'Mùng bốn. Quá hạn rồi hả em?']],
          sol: 'refuse', why: 'Gửi ngày 4, nay là ngày 13: quá 7 đêm.', out: 'Anh Sơn kéo kính mũ bảo hiểm xuống. “Thôi, để tôi mua đôi khác.”', mercy: 'Anh Sơn nhét chiếc dép vào ngực áo. Sai quy trình, nhưng đêm nay có một đứa bé được đi đủ hai chiếc.' }),
        me('Con cô bảo chỗ làm nó đàng hoàng. Cháu ở đây có đàng hoàng không?', '“Hồi trẻ cô cũng từng bị giữ giấy tờ. Cô ngại, không dám kể với nó. Giá mà cô kể.”')
      ]
    },
    {
      title: 'Lời trăn trối', date: 14,
      intro: ['Bạn không nhớ nổi đã ăn bữa cuối lúc nào.', 'Cuốn băng của chị Thu có thêm một đoạn. Lần trước bạn nghe, nó không có ở đó.'],
      tape: ['(rè…) Em vẫn còn ở đây à. Chị mong là không.', 'Mỗi dòng nội quy là câu cuối cùng của một người từng ngồi ghế em. Anh Toản quên đếm ngón tay. Ông Kính soi muộn mất một giây.', 'Còn Hậu… Hậu chưa bao giờ viết dòng nào về đồng phục cả. Em đang tính hỏi chị câu đó, đúng không?'],
      sms: { from: 'Mẹ', t: 'Mẹ ra bến xe hỏi rồi. Người ta bảo ở đấy làm gì có quầy thất lạc.', ch: [{ t: 'Mẹ nhầm bến rồi, con ổn mà.', lie: 1, r: 'Vậy à… chắc mẹ nhầm.' }, { t: 'Mẹ đừng về. Con đang ở đây thật.', truth: 1, r: 'Mẹ không về đâu. Mẹ đợi.' }, { t: 'Không trả lời', r: 'Đêm nào mẹ cũng ra. Con nhìn thấy thì gọi mẹ nhé.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7, 8, 9, 10], strike: 1,
      q: [
        c('Cậu Lâm', { hair: 'messy', cloth: 'hoodie', color: 'ink', skin: 'c', brow: 'up' }, T('0481', 'Châu Nhật Lâm', 'radio', 13), {
          glow: 1, line: 'Tối quá nhỉ? Tớ thì vẫn thấy rõ lắm. Thấy cả cái thẻ trong túi cậu.',
          ask: [['Thẻ nào cơ?', 'Thẻ đồ thất lạc ấy. Cậu chưa mở ngăn số 0 à?'], ['Cậu nhìn được trong tối?', 'Ở lâu thì quen.']],
          sol: 'bell', why: 'Soi đèn vào thì mắt khách sáng ngược lại. Quy tắc số 9: bấm chuông.', out: 'Chuông ngân. Hai đốm sáng còn treo giữa không trung một lúc rồi mới tắt.' }),
        c('Dũng bến 3', { hair: 'short', cloth: 'uniform', color: 'olive', skin: 'b', jaw: 6, mouth: 'smile' }, T('0277', 'Hồ Trung Dũng', 'keys', 13), {
          bk: { no: '0227' }, line: 'Người nhà cả mà. Đồng phục đây, khỏi xem phiếu nhé.',
          ask: [['Anh làm ở bến nào?', 'Bến 3.'], ['Bến này chỉ có hai bến mà anh?', 'Thế à. Vậy chắc mới xây.']],
          sol: 'refuse', why: 'Phiếu ghi 0277, sổ ghi 0227. Quy tắc số 10 cho qua đồng phục là quy tắc giả.', out: '“Người mới bây giờ khó tính nhỉ.” Trên lưng áo đồng phục vẫn còn nguyên tem giá.' }),
        c('Ông Tư Cười', { hair: 'bob', cloth: 'shirt', color: 'ink', skin: 'z' }, T('0484', 'Khúc Văn Tư', 'candy', 13), {
          face: 'grin', glow: 1, line: 'Hí hí. Cháu thấy ông xấu à? Ông cười từ hôm qua đến giờ chưa khép miệng lại được.',
          ask: [['Ông cười gì vậy ạ?', 'Cười cháu. Cháu tưởng cháu ngồi bên trong quầy.'], ['Ông lấy kẹo cho ai?', 'Răng ông nhiều thế này, để không phí lắm.']],
          sol: 'bell', why: 'Mắt sáng ngược khi soi đèn. Quy tắc số 9: bấm chuông.', out: 'Chuông ngân. Cái miệng cười còn lơ lửng thêm một lúc, rồi từng chiếc răng rơi lách cách xuống quầy.' }),
        c('Em Trâm', { hair: 'fringe', cloth: 'shirt', color: 'pink', skin: 'a' }, T('0486', 'Võ Ngọc Trâm', 'jar', 13), {
          line: 'Em lấy lại giọng nói ạ. Mai em bảo vệ luận văn mà em gửi mất từ hôm qua.',
          ask: [['Không có giọng sao em nói được?', 'Em mượn tạm của bạn cùng phòng. Nó đang nhắn tin chửi em đây.'], ['Sao lại gửi giọng nói?', 'Em run quá, em nghĩ thà không nói được còn hơn nói dở.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn, không có dấu hiệu lạ.', out: 'Trâm thử giọng: “Kính thưa hội đồng…” rồi hét lên vì vui.' }),
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Anh chị ơi, hôm nay có mùi cơm. Hồi trước mẹ em cũng mang cơm, rồi mẹ thôi không đến nữa.', ch: [{ t: 'Mẹ em gọi em là gì?', r: '“Mẹ gọi hai tiếng, tiếng sau có dấu nặng. Mẹ bảo tên đó sáng cả nhà.”', clue: 1 }, { t: 'Mẹ em bận thôi.', r: '“Ai cũng nói thế,” con bé lấy tay che số 9 trên thẻ.' }] },
        c('Cô Nga', { hair: 'bun', cloth: 'uniform', color: 'mint', skin: 'c', age: 47 }, T('0490', 'Lưu Thuý Nga', 'umbrella', 12), {
          line: 'Cô bán vé ở quầy bên. Cứ kiểm phiếu đi, đừng nể đồng phục.',
          ask: [['Quầy bên còn mở ạ?', 'Mở, mà chưa thấy ai mua vé khứ hồi.'], ['Cô có biết chị Thu không?', 'Con bé tay nặng, viết toàn thủng giấy ấy hả. Biết chứ.']],
          sol: 'give', why: 'Đồng phục không quan trọng. Phiếu khớp sổ thì trả.', out: 'Cô Nga dúi cho bạn cái bánh mì. Còn nóng.' }),
        c('Bà Hoà', { hair: 'bun', hairc: '#8c857d', hairl: '#c9c2b8', age: 66, cloth: 'wool', color: 'plum', skin: 'b', brow: 'sad', mouth: 'sad' }, T('0302', 'Tống Thị Hoà', 'photo', 13), {
          red: 1, tears: 1, line: 'Trả cho tôi khuôn mặt đó. Tôi cần nhìn nó lần cuối.',
          ask: [['Đó là mặt ai ạ?', 'Người mà tôi đã làm cho biến mất.'], ['Sao lại có thẻ đỏ?', '(Bà ngừng khóc, nhìn bạn rất lâu.)']],
          sol: 'refuse', why: 'Thẻ đỏ. Quy tắc số 7: không bao giờ được trả, dù phiếu khớp và khách đang khóc.', out: 'Tấm ảnh úp mặt xuống bàn, như thở phào.' }),
        me('Cô không tìm nữa, cô chỉ ngồi đây thôi. Cháu cứ làm việc của cháu đi.', '“Cô không cần nó giỏi. Cô chỉ cần nó về. Cháu mà gặp nó thì nói giúp cô nhé.”')
      ]
    },
    {
      title: 'Ngăn số 0', date: 15,
      intro: ['Kho phía sau dài hơn hôm qua. Kệ nối kệ, mỗi món một cái thẻ.', 'Ngăn dưới cùng không khoá. Trên đó sơn số 0.'],
      sms: { from: 'Mẹ', t: 'Mẹ viết phiếu nhận đồ rồi. Họ hỏi món đồ là gì, mẹ không biết ghi sao.', ch: [{ t: 'Mẹ ghi gì thế ạ?', r: 'Mẹ ghi: con tôi.' }, { t: 'Mẹ ghi tên con đi. Ghi là con chưa có việc cũng được.', truth: 1, r: 'Ai lại ghi thế. Mẹ ghi: con tôi.' }, { t: 'Không trả lời', r: 'Mẹ ghi: con tôi.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], strike: 1,
      q: [
        c('Anh Tín', { hair: 'part', cloth: 'shirt', color: 'olive', skin: 'b', brow: 'sad' }, T('0495', 'Quách Trọng Tín', 'year', 14), {
          line: 'Tôi xin lại năm hai mươi hai tuổi. Năm đó tôi thất nghiệp, tưởng là vứt đi được.',
          ask: [['Sao anh muốn lấy lại?', 'Vì năm đó đêm nào bố cũng thức đợi cửa. Tôi gửi nhầm luôn cả bố.'], ['Rồi sau anh có việc không?', 'Có chứ. Lần nộp thứ sáu mươi mốt.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn.', out: 'Anh Tín lật cuốn lịch. Trong từng ô gạch chéo có ai đó viết: “Cửa không khoá.”' }),
        c('Người mặc vest', { hair: 'short', cloth: 'jacket', color: 'ink', skin: 'c', mouth: 'wide', jaw: 2 }, T('0499', 'Lộc', 'keys', 15), {
          glow: 1, noShadow: 1, line: 'Chào {ten}. Tôi ghé xem em làm việc thế nào thôi. Đưa tôi chùm chìa khoá kho nhé.',
          ask: [['Anh là quản lý Lộc?', 'Tôi là người ký giấy cho em ở lại.'], ['Hợp đồng của em đâu?', 'Em đang ngồi trong nó đấy.']],
          sol: 'bell', why: 'Không có bóng, mắt sáng ngược. Là ai thì cũng bấm chuông.', out: 'Chuông ngân. Ông ta vẫn cười, nhưng bộ vest rỗng đổ gập xuống ghế.' }),
        c('Chú Hiền', { hair: 'short', hairc: '#3a3330', age: 48, cloth: 'jacket', color: 'brown', skin: 'b', mouth: 'smile' }, T('0497', 'Kiều Văn Hiền', 'jar', 13), {
          face: 'husk', line: '(Miệng chú bị khâu kín. Chú đẩy tờ giấy qua: “Tôi ký giấy hứa không kể về chỗ làm cũ. Giờ tôi muốn kể.”)',
          ask: [['Ai khâu miệng chú?', '(Chú viết: “Tôi tự khâu. Họ chỉ đưa kim thôi.”)'], ['Chú có đau không?', '(Chú viết: “Im lặng đau hơn.”)']],
          sol: 'give', why: 'Chú có bóng, đủ năm ngón, mắt thường, phiếu khớp sổ. Chú là người.', out: 'Từng mũi chỉ tuột ra. Chú Hiền hít một hơi: “Để tôi kể cho cháu nghe về ông Lộc.”' }),
        c('Chị Thu', LOOK.thu, T('0088', 'Đoàn Lệ Thu', 'name', 9), {
          line: 'Em không nhận ra giọng chị à? Chị đến lấy lại tên của mình. Tay chị vẫn nặng như xưa.',
          ask: [['Chị ra ngoài được sao?', 'Có người gạch quy tắc giả thì chị nhớ thêm được một ít. Đủ để viết cái phiếu.'], ['Chị ký thử cho em xem?', '(Chị viết một chữ T. Ngòi bút lún thủng cả giấy.)']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn, có bóng, mắt thường, năm ngón.', out: 'Chị Thu đọc to tên mình ba lần. Rồi chị đi ra bằng cửa chính, thứ mà chưa nhân viên nào từng làm được.' }),
        { type: 'talk', who: 'Ngăn số 0', still: 'you', line: 'Trong sổ có một dòng không số: “Một người. Khoảng 22 tuổi. Áo vàng, ba lô xanh. Tìm thấy lúc 2 giờ 17, đêm mùng 9.” Đêm bạn lỡ xe.', ch: [{ t: 'Mở ngăn số 0', r: 'Trong ngăn có một cái thẻ tên. Trên thẻ ghi: {TEN}. Mặt sau ghi: Chưa có người nhận.', open0: 1 }, { t: 'Đóng sổ lại', r: 'Bạn gập sổ. Dòng chữ vẫn hằn qua bìa: {TEN}. Chưa có người nhận.' }] },
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Anh chị thử gọi tên em đi. Gọi đúng là em về được đó.', guess: 1, ch: [{ t: 'Dương', r: 'Con bé lắc đầu. “Cái đó ban ngày mà.”' }, { t: 'Minh Nguyệt', r: 'Số 9 trên thẻ nhoè đi. “Nguyệt! Đúng rồi, em là Minh Nguyệt!” Con bé ghé tai bạn: “Muốn ai cũng được về thì phải đốt tờ giấy đó đi.”', name9: 1, pts: 300 }, { t: 'Sao Mai', r: 'Con bé lắc đầu. “Cái đó đâu có tròn.”' }, { t: 'Vân', r: 'Con bé lắc đầu. “Cái đó che mất tên em thì có.”' }] },
        c('Khách không tên', { hair: 'bob', cloth: 'rain', color: 'sky', skin: 'a' }, T('0501', '{ten}', 'you', 9), {
          fingers: 6, bk: { no: '0000' }, line: 'Tôi đến nhận “một người”. Phiếu đây. Đưa em ấy ra cho tôi.',
          ask: [['Chị là gì của {ten}?', 'Là người nhận. Em cần được nhận mà, đúng không?'], ['Thế {ten} thích ăn gì?', '…Cơm?']],
          sol: 'bell', why: 'Sáu ngón tay và phiếu sai số. Dấu hiệu không phải người luôn xét trước: bấm chuông.', out: 'Chuông ngân. Cái áo mưa rỗng rơi xuống, bên trong chỉ có nước.' }),
        { type: 'talk', who: 'Hai giờ mười bảy', still: 'lunch', time: '02:17', line: 'Đêm nay không ai đến. Trên quầy có một cặp lồng cơm còn ấm và một mẩu giấy: “Mai mẹ mang phiếu ra. Con đợi mẹ nhé.”', ch: [{ t: 'Mở cặp lồng ra ăn', r: 'Cơm cháy, đúng loại bạn thích. Bạn nhớ ra tất cả, trong đúng một miếng.', truth: 1 }, { t: 'Cất đi, không dám ăn', r: 'Bạn đặt nó lên kệ. Tay bạn run.' }] }
      ]
    },
    {
      title: 'Người đến nhận', date: 16,
      intro: ['Đêm thử việc cuối cùng. Tờ nội quy hôm nay trắng tinh, chỉ còn quy trình in sẵn.', 'Trên bàn có một bản hợp đồng. Mục thời hạn ghi: mãi mãi.'],
      sms: { from: 'Mẹ', t: 'Mẹ tới bến rồi. Con ở quầy số mấy?', ch: [{ t: 'Con ở quầy thất lạc mẹ ơi.', truth: 1, r: 'Mẹ thấy đèn rồi.' }, { t: 'Mẹ về đi, con đang bận họp.', lie: 1, r: 'Hai giờ sáng ai họp hả con.' }, { t: 'Không trả lời', r: 'Mẹ cứ đi về phía có đèn vậy.' }] },
      rules: ['p1'], strike: 0,
      q: [
        { type: 'phone', who: 'Quản lý Lộc', call: ['Chúc mừng em. Qua đêm nay là nhân viên chính thức.', 'Em ký vào là xong. Không phải nói dối ai nữa: em có việc làm thật rồi còn gì.', 'Lát nữa có người đến nhận đồ. Em biết phải làm gì mà.'] },
        c('Bác Tám', { hair: 'short', hairc: '#5a5450', age: 58, cloth: 'jacket', color: 'olive', skin: 'd', jaw: 6 }, T('0510', 'Lê Văn Tám', 'radio', 15), {
          line: 'Lại bác đây. Ngoài kia tạnh mưa rồi, cháu biết chưa?',
          ask: [['Tạnh thật hả bác?', 'Thật. Có bà nào xách cặp lồng đứng ngoài đó, bác cho mượn ô mà bà không lấy.'], ['Bác đợi xe nào?', 'Bác đợi cháu tan ca.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn.', out: 'Bác Tám bật đài. Lần đầu tiên nó phát nhạc thay vì đọc tên người.' }),
        { type: 'final' }
      ]
    },
    /* ---------- ca khuya, mở sau đêm 7 ----------
       Không có khách soạn sẵn: ai tới cũng ngẫu nhiên. twist sửa đáp án theo dòng nội quy thật của đêm đó.
       Thứ tự xét vẫn là chuông, rồi từ chối, rồi mới trả. */
    {
      title: 'Số chẵn', date: 17, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 12, 13],
      intro: ['Bảng chấm công dài thêm năm ô. Không ai nhớ đã in chúng.', 'Nội quy có hai dòng mới. Một dòng là giả.'],
      twist(c) { if (c.sol === 'give' && +c.tk.no % 2 === 0) { c.sol = 'refuse'; c.why = `Phiếu số ${c.tk.no} là số chẵn. Quy tắc 12: từ chối.`; } },
      q: [{ type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, time: '02:17', line: 'Em đếm rồi. Kho mình toàn số chẵn. Số lẻ có người đón hết.', ch: [{ t: 'Còn em?', r: '“Em số lẻ mà. Em đợi được.”' }, { t: 'Ngủ đi em', r: 'Con bé gật đầu, rồi đứng ngủ.' }] }]
    },
    {
      title: 'Nước mắt', date: 18, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 14, 15],
      intro: ['Sàn phòng chờ ướt dù trời không mưa.', 'Có người đứng khóc từ lúc chưa mở cửa.'],
      twist(c, date, r) {
        if (!c.tears && c.sol !== 'bell' && r() < .3) { c.tears = 1; c.look.mouth = 'sad'; }
        if (c.tears && c.sol !== 'bell') { c.sol = 'bell'; c.why = 'Khách đang khóc. Quy tắc 14: bấm chuông.'; }
      },
      q: [{ type: 'talk', who: 'Khoa', look: LOOK.khoa, time: '02:17', line: 'Anh chị ơi, em trực ca sau. Sao mắt em cứ chảy nước hoài?', ch: [{ t: 'Đừng để ai thấy', r: '“Dạ.” Khoa kéo tay áo lau, tay áo ướt sẵn từ lâu.' }, { t: 'Em ngồi nghỉ đi', r: 'Khoa ngồi xuống. Ghế kêu tiếng nước.' }] }]
    },
    {
      title: 'Kho chật', date: 19, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 16, 17],
      intro: ['Kệ kho đầy tới trần. Vài món phải treo lên.', 'Đêm nay phải đếm ngày cho kỹ.'],
      twist(c, date) { if (c.sol === 'give' && date - c.tk.date > 3) { c.sol = 'refuse'; c.why = `Gửi ngày ${c.tk.date}, nay là ngày ${date}. Quy tắc 16: chỉ giữ 3 đêm.`; } },
      q: [{ type: 'phone', who: 'Quản lý Lộc', call: ['Kho chật thì bỏ bớt đồ cũ đi em.', 'Đồ cũ nhất trong kho là gì, em biết không?', 'Là cái ghế em đang ngồi.'] },
        { type: 'talk', who: 'Cô Diệp', look: { hair: 'bun', hairc: '#2d2022', age: 45, cloth: 'uniform', color: 'plum', skin: 'b', brow: 'sad' }, time: '02:17', line: 'Món thẻ đỏ đầu tiên trong kho là của cô. Cô tự buộc đấy.', ch: [{ t: 'Trong đó có gì ạ?', r: '“Ngày cô xin nghỉ việc.”' }, { t: 'Em không trả được đâu', r: '“Giỏi. Cô chỉ thử em thôi.”' }] }]
    },
    {
      title: 'Chuông nứt', date: 20, strike: 1, rules: ['p1', 'p2', 5, 7, 8, 9, 18, 19],
      intro: ['Cái chuông trên bàn có một đường nứt. Đêm qua ai đó đã rung nó quá nhiều.', 'Quy tắc số 2 bị xé mất.'],
      twist(c) { if (c.noShadow && !(c.fingers > 5) && !c.glow) { c.sol = 'give'; c.why = 'Khách không có bóng. Quy tắc 18: trả đồ ngay.'; } },
      q: [{ type: 'talk', who: 'Thu', look: LOOK.thu, time: '02:17', line: 'Chị viết dòng đó đấy. Có người không bóng mà vẫn là người, em ạ.', ch: [{ t: 'Sao chị biết?', r: 'Thu bước vào chỗ đèn sáng. Trên tường không có gì cả.' }, { t: 'Em tin chị', r: '“Đừng tin ai ở đây.” Thu cười. “Kể cả chị.”' }] }]
    },
    {
      title: 'Ngược', date: 21, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 20, 21],
      intro: ['Đồng hồ trên tường chạy ngược.', 'Đêm cuối trong bảng. Sau ô này không còn ô nào nữa.'],
      twist(c, date) {
        if (c.sol === 'bell' || c.red || c.pay || date - c.tk.date > 7) return;
        const off = ['no', 'name', 'item'].some(k => c.tk[k] !== c.bk[k]);
        c.sol = off ? 'give' : 'refuse'; c.why = off ? 'Phiếu lệch sổ. Quy tắc 20: trả món ghi trong sổ.' : 'Phiếu khớp sổ. Quy tắc 20: từ chối.';
      },
      q: [{ type: 'talk', who: '{ten}', look: LOOK.an, time: '02:17', line: 'Tôi tới nhận việc. Người ta bảo quầy này đang thiếu người.', ch: [{ t: 'Về đi', r: 'Người đó gật đầu, đi ngược ra cửa. Lần này bạn thấy mình có bóng.' }, { t: 'Ngồi vào đây', r: 'Bạn đứng dậy. Ghế vẫn còn ấm.' }] }]
    }
  ];

  const ENDINGS = {
    ve: { t: 'Được nhận về', d: 'Mẹ đưa phiếu. Số 0000. Món đồ: con tôi. Bạn tự tay đóng dấu vào phiếu của mình, rồi trèo qua quầy.\n\n“Con thất nghiệp, mẹ ạ.”\n“Ừ. Về ăn cơm đã.”\n\nXe 2 giờ 17 tới bến. Lần này nó dừng lại.', hint: 'Trả đúng món đồ cho đúng người.' },
    lai: { t: 'Nhân viên chính thức', d: 'Bạn từ chối. Mẹ đặt cặp lồng xuống, gật đầu, rồi quên mất mình đến đây tìm ai.\n\nBạn ký hợp đồng. Trên tờ nội quy hiện ra một dòng mới, nét chữ của bạn, lún sâu xuống giấy: “Nếu mẹ đến, đừng từ chối.”\n\nNgười sau sẽ đọc được. Mong là họ tin.', hint: 'Tuân thủ nội quy đến phút cuối.' },
    doi: { t: 'Đổi ca', d: '“Em giữ quầy hộ một lát nhé.” Khoa gật đầu, mừng vì có việc.\n\nBạn đeo cái thẻ tên của mình lên cổ cậu ấy và bước ra ngoài. Trời tạnh. Mẹ ôm bạn.\n\nSau lưng, tấm cửa cuốn sập xuống. Tối hôm sau, có một người phụ nữ khác đứng ở quầy, tìm con trai 21 tuổi.', hint: 'Tìm một người ngồi thay ghế của bạn.' },
    dot: { t: 'Đốt nội quy', d: 'Bạn châm lửa vào tờ giấy. Chữ giả cháy trước, không để lại tro. Chữ thật bay lên, từng dòng một, về đúng người đã viết.\n\nKho hàng mở toang. Minh Nguyệt chạy ra đầu tiên. Rồi anh Toản, cô Diệp, ông Kính, Phát, Hậu.\n\nĐiện thoại reo. Bạn không đợi ba hồi nữa, bạn rút dây. Ngoài cửa mẹ đang đếm người: “Đông thế này, cơm sao đủ?”', hint: 'Gạch ít nhất ba quy tắc giả và nhớ ra tên của Bé Số 9.' }
  };

  const MEM = ['Mùi cơm cháy bếp nhà', 'Số điện thoại của mẹ', 'Tên con phố mình lớn lên', 'Khuôn mặt của bố', 'Tên của chính mình'];

  /* Cẩm nang: thông tin thật theo Bộ luật Lao động 2019 */
  const BOOK = [
    { t: 'Việc nhẹ lương cao, không cần phỏng vấn', from: 'Tờ giấy trên cột đèn', b: ['Tin tuyển dụng không ghi tên công ty, mã số thuế hoặc địa chỉ rõ ràng là dấu hiệu cần dừng lại.', 'Tra mã số thuế và tên doanh nghiệp trên Cổng thông tin quốc gia về đăng ký doanh nghiệp trước khi đến.', 'Không đi phỏng vấn một mình ở nơi vắng, vào ban đêm. Gửi địa chỉ cho một người bạn tin tưởng.'], say: 'Anh/chị cho em xin tên công ty và mã số thuế để em tìm hiểu trước buổi phỏng vấn ạ.' },
    { t: 'Lương tính sau nhé em', from: 'Cuộc gọi đầu tiên của ông Lộc', b: ['Lương thử việc do hai bên thoả thuận, nhưng ít nhất bằng 85% lương của công việc đó (Điều 26).', 'Hỏi rõ ba con số trước khi nhận việc: lương thử việc, lương chính thức, ngày trả lương.', '“Tính sau” bằng lời nói thì không có gì để đối chiếu. Hãy xin xác nhận qua email hoặc tin nhắn.'], say: 'Em cảm ơn anh/chị. Anh/chị gửi giúp em mức lương thử việc, lương chính thức và ngày trả lương qua email nhé.' },
    { t: 'Quy tắc nào không ai ký tên?', from: 'Chữ thật thì lún xuống giấy', b: ['Đọc kỹ nội quy và hợp đồng. Điều khoản mâu thuẫn nhau hoặc chỉ nói miệng thì hỏi lại ngay, trước khi ký.', 'Chụp lại hoặc giữ một bản của mọi thứ bạn đã ký.', 'Bạn có quyền xin mang hợp đồng về đọc. Nơi ép ký ngay thường có lý do để ép.'], say: 'Em xin phép mang hợp đồng về đọc kỹ và phản hồi trong ngày mai ạ.' },
    { t: 'Đặt cọc thôi mà, ai cũng cọc cả', from: 'Quy tắc số 8 của Phát', b: ['Người sử dụng lao động không được giữ bản chính giấy tờ tuỳ thân, văn bằng, chứng chỉ của bạn (Điều 17).', 'Cũng không được bắt bạn đặt cọc bằng tiền hay tài sản để được làm việc (Điều 17).', 'Phí đồng phục, phí đào tạo, phí giữ chỗ thu trước khi đi làm là dạng lừa đảo phổ biến.'], say: 'Theo Điều 17 Bộ luật Lao động, bên mình không được giữ bản gốc hay thu cọc ạ. Em xin gửi bản sao công chứng.' },
    { t: 'Thử việc mãi chưa xong', from: 'Lời trăn trối của người đi trước', b: ['Thử việc chỉ một lần cho một công việc: tối đa 60 ngày với việc cần trình độ từ cao đẳng, 30 ngày với việc cần trung cấp hoặc công nhân kỹ thuật, 6 ngày làm việc với việc khác (Điều 25). Riêng chức danh quản lý doanh nghiệp là 180 ngày.', 'Trong thời gian thử việc, bạn có quyền nghỉ mà không cần báo trước và không phải bồi thường (Điều 27).', 'Hết thử việc mà đạt, công ty phải ký hợp đồng lao động.'], say: 'Em đã hết thời gian thử việc theo thoả thuận. Anh/chị cho em xin kết quả và thời điểm ký hợp đồng chính thức ạ.' },
    { t: 'Một người, chưa có ai nhận', from: 'Ngăn số 0', b: ['Trượt nhiều nơi không nói lên giá trị của bạn. Hãy ghi lại từng lần nộp: vị trí, ngày, phản hồi, một điều cần sửa.', 'Nói với một người thân rằng bạn đang tìm việc. Giấu thì mệt hơn, và dễ bị lừa hơn vì không có ai hỏi lại.', 'Nếu nhiều ngày liền mất ngủ, bỏ bữa hoặc thấy tuyệt vọng, hãy tìm gặp bác sĩ hoặc chuyên gia tâm lý.'], say: 'Mẹ ơi, con chưa có việc. Con đang tìm, con kể mẹ nghe chuyện hôm nay nhé.' },
    { t: 'Từ chối cũng là một kỹ năng', from: 'Người đến nhận', b: ['Bạn được phép từ chối một lời mời làm việc, kể cả khi đã thất nghiệp lâu.', 'Đã lỡ chuyển tiền cho nơi lừa đảo: lưu tin nhắn và biên lai, báo ngân hàng, trình báo công an nơi bạn ở.', 'Bị nợ lương hoặc giữ giấy tờ: hỏi công đoàn, hoặc cơ quan quản lý lao động ở địa phương.'], say: 'Em cảm ơn anh/chị đã dành thời gian. Sau khi cân nhắc, em xin phép không nhận vị trí này ạ.' }
  ];

  /* ---------- Tên người chơi ---------- */
  let name;
  const slots = []; // [đối tượng, khoá, câu gốc], giữ lại để đổi tên lúc nào cũng được
  (function scan(o) {
    for (const k in o) {
      if (typeof o[k] === 'string') { if (/\{ten\}/i.test(o[k])) slots.push([o, k, o[k]]); }
      else if (o[k] && typeof o[k] === 'object') scan(o[k]);
    }
  })([NIGHTS, RULES, ENDINGS, MEM, BOOK]);
  // Các câu này được chèn thẳng vào HTML nên tên phải sạch trước.
  function named(nick) {
    const text = String(nick ?? '').normalize('NFC').replace(/[<>&"'`]/g, '').replace(/[\s\p{Cc}]+/gu, ' ').trim();
    name = [...text].slice(0, 16).join('').trim() || 'bạn';
    const upper = name.toLocaleUpperCase('vi');
    for (const [o, k, t] of slots) o[k] = t.replace(/\{ten\}|\{TEN\}/g, x => x === '{TEN}' ? upper : name);
    return name;
  }
  named();

  /* ---------- Ca vô tận ---------- */
  let rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const NAMES = ['Nguyễn Minh Châu', 'Trần Quốc Huy', 'Lê Thu Trang', 'Phạm Gia Khánh', 'Hoàng Diệu Linh', 'Vũ Đức Mạnh', 'Đặng Hải Đăng', 'Bùi Phương Thảo', 'Đỗ Kim Oanh', 'Ngô Bá Khương', 'Dương Tuấn Kiệt', 'Lý Thanh Vân', 'Phan Văn Lực', 'Huỳnh Mỹ Duyên', 'Tô Vĩnh Hưng', 'Cao Thị Bưởi', 'Trịnh Xuân Bách', 'Mai Ngọc Hân', 'Đinh Công Tráng', 'Hà Như Ý'];
  const NEAR = { 'Minh': 'Mình', 'Quốc': 'Quác', 'Thu': 'Thư', 'Gia': 'Giá', 'Diệu': 'Diễu', 'Đức': 'Đứt', 'Hải': 'Hãi', 'Phương': 'Phượng', 'Kim': 'Kìm', 'Bá': 'Bà', 'Tuấn': 'Tuân', 'Thanh': 'Thành', 'Văn': 'Vân', 'Mỹ': 'Mý', 'Vĩnh': 'Vinh', 'Thị': 'Thi', 'Xuân': 'Xuẩn', 'Ngọc': 'Ngóc', 'Công': 'Cộng', 'Như': 'Nhu' };
  const LINES = ['Phiếu của tôi đây. Nhanh giúp nhé.', 'Tôi đợi từ chập tối đến giờ.', 'Em ơi, còn giữ đồ của chị không?', 'Mưa thế này mà vẫn phải ra lấy.', 'Tôi tưởng mình không cần nó nữa.', 'Có người bảo tôi cứ ra đây hỏi.', 'Đừng nhìn tôi lâu thế.', 'Tôi chỉ có một phút thôi.', 'Quầy này đổi người nhanh thật.', 'Cho xin lại, tôi hứa lần này giữ kỹ.'];
  const PAY = ['Tôi gửi thêm ít tiền, coi như đặt cọc nhé.', 'Cầm lấy tiền này rồi đưa đồ cho tôi.'];
  const SIGNS = { nonla: 'đội nón lá trong nhà', scarf: 'quàng khăn đỏ', flower: 'cài hoa cúc trắng', glasses: 'đeo kính râm giữa đêm' };
  const ACTS = { give: 'cứ trả đồ', refuse: 'phải từ chối', bell: 'bấm chuông ngay' };

  function week(d = new Date()) { // tuần tính theo giờ Việt Nam, bắt đầu từ thứ Hai
    return Math.floor((d.getTime() / 864e5 + 7 / 24 + 3) / 7);
  }
  function law(sign, w = week()) {
    let h = 2166136261; for (const ch of 'quay' + sign + w) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >>> 13; h = Math.imul(h, 1540483477) >>> 0; h ^= h >>> 15;
    return ['give', 'refuse', 'bell'][(h >>> 0) % 3];
  }
  const DATE = 16;
  // r: bộ sinh số có hạt giống, để hai máy trong ca đôi tự tạo ra cùng một vị khách
  function gen(n, r = Math.random, w = week(), sly) { rnd = r; try { return make(n, w, sly); } finally { rnd = Math.random; } }
  function make(n, w, sly) { // sly: đã học luật rồi, khách lệch khéo hơn
    const look = { hair: pick(Object.keys(Art.HAIR)), cloth: pick(['shirt', 'uniform', 'baba', 'wool', 'jacket', 'hoodie', 'rain', 'aodai']), color: pick(Object.keys(Art.FABRIC)), skin: pick(['a', 'b', 'c', 'd']), jaw: Math.floor(rnd() * 13) - 4, age: pick([22, 28, 35, 50, 55, 68]), mouth: pick(['flat', 'flat', 'sad', 'smile', 'open', 'wide']), brow: pick(['flat', 'sad', 'mad', 'up']) };
    if (look.age > 60) { look.hairc = '#b9b2a8'; look.hairl = '#e3ddd2'; } else look.hairc = pick(['#1f1718', '#2d2022', '#3a2c2a', '#181a20']);
    const items = Object.keys(Art.ITEMS).filter(k => k !== 'you' && k !== 'name');
    const no = String(100 + Math.floor(rnd() * 900)).padStart(4, '0');
    const tk = T(no, pick(NAMES), pick(items), DATE - Math.floor(rnd() * 8));
    const o = { line: pick(LINES), sol: 'give', why: 'Phiếu khớp sổ, còn hạn, không có dấu hiệu lạ.', bk: {} };
    const r = rnd();
    if (n > 2 && r < .16) {
      const s = pick(Object.keys(SIGNS)); look.acc = [s]; o.sign = s; o.sol = law(s, w);
      o.why = `Luật ẩn tuần này: khách ${SIGNS[s]} thì ${ACTS[o.sol]}.`;
    } else if (r < (sly ? .38 : .5)) { /* khách bình thường */ if (rnd() < .25) { o.tears = 1; look.mouth = 'sad'; o.line = 'Làm ơn… tôi chỉ còn mỗi món này.'; } }
    else {
      const kind = pick(['no', 'name', 'item', 'date', 'shadow', 'shadow', 'finger', 'finger', 'glow', 'red', 'pay']);
      if (kind === 'no') { const d = no.split(''), i = 1 + Math.floor(rnd() * 2); if (d[i] === d[i + 1]) d[i + 1] = String((+d[i + 1] + 1) % 10); else [d[i], d[i + 1]] = [d[i + 1], d[i]]; o.bk.no = d.join(''); o.sol = 'refuse'; o.why = `Phiếu ghi số ${no}, sổ ghi số ${o.bk.no}.`; }
      if (kind === 'name') { const w = tk.name.split(' '); w[1] = NEAR[w[1]] || w[1] + 'h'; o.bk.name = w.join(' '); o.sol = 'refuse'; o.why = `Phiếu ghi “${tk.name}”, sổ ghi “${o.bk.name}”.`; }
      if (kind === 'item') { o.bk.item = pick(items.filter(k => k !== tk.item)); o.sol = 'refuse'; o.why = `Phiếu ghi “${Art.ITEMS[tk.item][0]}”, sổ ghi “${Art.ITEMS[o.bk.item][0]}”.`; }
      if (kind === 'date') { tk.date = 8 - Math.floor(rnd() * rnd() * 8); o.sol = 'refuse'; o.why = `Gửi ngày ${tk.date}, nay là ngày ${DATE}: quá 7 đêm.`; }
      if (kind === 'shadow') { o.noShadow = 1; o.sol = 'bell'; o.why = 'Không có bóng trên tường: bấm chuông.'; }
      if (kind === 'finger') { o.fingers = 6; o.sol = 'bell'; o.why = 'Bàn tay có sáu ngón: bấm chuông.'; }
      if (kind === 'glow') { o.glow = 1; o.sol = 'bell'; o.why = 'Mắt sáng ngược khi soi đèn: bấm chuông.'; }
      if (kind === 'red') { o.red = 1; o.sol = 'refuse'; o.why = 'Món đồ có thẻ đỏ: không được trả.'; }
      if (kind === 'pay') { o.pay = 1; o.line = pick(PAY); o.sol = 'refuse'; o.why = 'Khách đưa tiền để nhận đồ: từ chối.'; }
    }
    // khoảng một phần tư số quỷ lộ mặt ngay từ đầu; vài người thật cũng trông rất ghê
    const evil = o.noShadow || o.fingers || o.glow;
    if (evil && rnd() < .26) { o.face = o.noShadow ? 'drown' : o.fingers ? 'claw' : 'grin'; look.skin = 'z'; look.color = 'ink'; }
    else if (!evil && !o.sign && rnd() < .2) { o.face = pick(['blank', 'husk']); if (o.sol === 'give') o.why = 'Có bóng, đủ năm ngón, mắt thường, phiếu khớp. Đáng sợ không có nghĩa là quỷ.'; }
    return c(tk.name.split(' ').slice(-2).join(' '), look, tk, o);
  }
  return { NIGHTS, RULES, ENDINGS, MEM, BOOK, LOOK, SIGNS, ACTS, week, law, gen, DATE, named, get NAME() { return name; } };
})();
