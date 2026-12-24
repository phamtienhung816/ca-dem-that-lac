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
    p1: { print: 1, t: 'Chỉ trả đồ khi số phiếu, họ tên và món đồ đều khớp sổ. Lệch một chữ cũng từ chối.' },
    p2: { print: 1, t: 'Quầy giữ đồ 7 đêm. Quá 7 đêm, đồ thuộc về quầy. Từ chối trả.' },
    2: { n: 2, font: 'Patrick Hand', t: 'Soi đèn rồi nhìn lên tường. Nếu khách không có bóng, bấm chuông.', by: 'Thu' },
    3: { n: 3, font: 'Mali', t: 'Điện thoại reo, cứ để nó reo. Đủ ba hồi mới được nhấc máy.', by: 'Hậu' },
    4: { n: 4, font: 'Dancing Script', fake: 1, t: 'Đúng 02:17 sẽ có người đàn bà xách cặp lồng tới. Từ chối ngay. Đừng nghe bà ấy nói.', by: 'không ký tên' },
    5: { n: 5, font: 'Itim', t: 'Đếm từng bàn tay một. Thấy bàn tay nào có hơn năm ngón thì bấm chuông.', by: 'Toản' },
    6: { n: 6, font: 'Patrick Hand', fake: 1, t: 'Khách khóc thì phải trả đồ. Phiếu sai cũng trả.', by: 'Thu' },
    7: { n: 7, font: 'Sriracha', t: 'Đã buộc thẻ đỏ thì giữ lại. Dù ai đến nhận cũng không được trả.', by: 'cô Diệp' },
    8: { n: 8, font: 'Pangolin', t: 'Khách đưa tiền để lấy đồ thì từ chối. Quầy mình không thu của ai một đồng tiền cọc.', by: 'Phát' },
    9: { n: 9, font: 'Charm', t: 'Soi đèn vào mắt khách. Nếu mắt họ sáng ngược lại, bấm chuông.', by: 'ông Kính' },
    10: { n: 10, font: 'Mali', fake: 1, t: 'Người mặc đồng phục bến thì trả đồ ngay. Khỏi kiểm phiếu.', by: 'Hậu' },
    11: { n: 11, font: 'Dancing Script', fake: 1, t: 'Đừng mở ngăn số 0.', by: 'không ký tên' },
    // Ca khuya: mỗi đêm một dòng thật, một dòng giả. Phải soi nét mực mới biết.
    12: { n: 12, font: 'Itim', t: 'Phiếu số chẵn, từ chối. Khớp sổ cũng đừng trả.', by: 'Toản' },
    13: { n: 13, font: 'Patrick Hand', fake: 1, t: 'Phiếu số lẻ đã được kiểm ở cửa bến. Cứ trả đồ, khỏi tra sổ.', by: 'Thu' },
    14: { n: 14, font: 'Mali', t: 'Khách khóc, bấm chuông. Người sống ở đây đã cạn nước mắt.', by: 'Hậu' },
    15: { n: 15, font: 'Charm', fake: 1, t: 'Khách cười, bấm chuông. Nhìn kỹ khoé miệng.', by: 'ông Kính' },
    16: { n: 16, font: 'Sriracha', t: 'Kho hết chỗ. Gửi quá 3 đêm thì từ chối.', by: 'cô Diệp' },
    17: { n: 17, font: 'Pangolin', fake: 1, t: 'Thẻ đỏ cũ bỏ hết rồi. Cứ khớp sổ là trả.', by: 'Phát' },
    18: { n: 18, font: 'Patrick Hand', t: 'Chuông nứt rồi. Nếu khách chỉ thiếu bóng, cứ trả đồ, kể cả khi phiếu sai.', by: 'Thu' },
    19: { n: 19, font: 'Charm', fake: 1, t: 'Mắt người già hay hắt sáng khi soi đèn. Đừng bấm chuông oan.', by: 'ông Kính' },
    20: { n: 20, font: 'Mali', t: 'Đảo dòng in đầu. Khớp sổ thì từ chối. Lệch thì trả món ghi trong sổ.', by: 'Hậu' },
    21: { n: 21, font: 'Itim', fake: 1, t: 'Sáu ngón à? Đếm lại sẽ còn năm. Cứ cho qua.', by: 'Toản' },
    22: { n: 22, font: 'Itim', t: 'Khách đội nón lá trong nhà, bấm chuông. Đừng nhìn dưới vành nón.', by: 'Toản' },
    23: { n: 23, font: 'Sriracha', fake: 1, t: 'Ai quàng khăn đỏ là người nhà cô. Trả đồ giúp cô, khỏi xét phiếu.', by: 'cô Diệp' },
    24: { n: 24, font: 'Mali', t: 'Mưa ở bến đêm nay chẳng ướt được ai. Thấy áo mưa vàng thì bấm chuông.', by: 'Hậu' },
    25: { n: 25, font: 'Charm', fake: 1, t: 'Gặp khách mặc áo dài, bấm chuông. Bến mình có ai cưới xin gì đâu.', by: 'ông Kính' },
    26: { n: 26, font: 'Pangolin', t: 'Cộng từng chữ số của số phiếu. Tổng lớn hơn 15 thì từ chối.', by: 'Phát' },
    27: { n: 27, font: 'Patrick Hand', fake: 1, t: 'Phiếu có số 7 là gặp may. Trả ngay, khỏi tra sổ.', by: 'Thu' },
    28: { n: 28, font: 'Charm', t: 'Đài, đồng hồ, cuộn băng, lọ giọng nói. Bốn thứ này biết kêu. Từ chối trả.', by: 'ông Kính' },
    29: { n: 29, font: 'Mali', fake: 1, t: 'Gấu bông, dép trẻ con, hộp kẹo. Phiếu sai cũng trả.', by: 'Hậu' },
    30: { n: 30, font: 'Sriracha', t: 'Hôm nay quầy không nhận gửi đồ. Phiếu nào ghi ngày gửi là hôm nay thì bấm chuông.', by: 'cô Diệp' },
    31: { n: 31, font: 'Pangolin', fake: 1, t: 'Đúng 7 đêm là hết hạn. Đừng chờ sang đêm thứ tám mới từ chối.', by: 'Phát' },
    32: { n: 32, font: 'Patrick Hand', t: 'Cứ ba lượt, từ chối lượt thứ ba. Đếm từ lúc mở cửa, 3, 6, 9, rồi đếm tiếp.', by: 'Thu' },
    33: { n: 33, font: 'Itim', fake: 1, t: 'Khách đầu tiên cứ trả đồ cho người ta. Mở hàng cho suôn sẻ.', by: 'Toản' },
    34: { n: 34, font: 'Dancing Script', fake: 1, t: 'Từ nay chỉ cần đọc hai dòng in sẵn. Chữ viết tay không còn hiệu lực.', by: 'không ký tên' },
    35: { n: 35, font: 'Patrick Hand', t: 'Đáng bấm chuông thì đóng dấu từ chối. Đáng từ chối thì bấm chuông. Trả đồ như cũ.', by: 'Thu' },
    36: { n: 36, font: 'Mali', fake: 1, t: 'Đêm cuối, kho ngừng xuất đồ. Phiếu khớp cũng từ chối.', by: 'Hậu' }
  };

  const c = (name, look, tk, o) => ({ ...o, type: 'c', name, look, tk, bk: { ...tk, ...(o.bk || {}) } });
  const T = (no, name, item, date) => ({ no, name, item, date });

  /* phụ kiện cho đêm có luật về cách ăn mặc */
  const LOUD = ['radio', 'clock', 'tape', 'jar'];
  const wear = (c, k) => { c.look.acc = [k]; };
  const nonla = c => { wear(c, 'nonla'); if (c.sol !== 'bell') { c.sol = 'bell'; c.why = 'Khách vẫn đội nón lá trong phòng chờ. Theo dòng 22, phải bấm chuông.'; } };

  /* cảnh mẹ đến quầy lúc 2:17 */
  const me = (line, more, after) => ({
    type: 'talk', who: 'Người phụ nữ xách cặp lồng', look: LOOK.me, prop: 'lunch', time: '02:17', line, mom: 1,
    ch: [
      { t: 'Mời bà về.', r: after || 'Bà nhấc cặp lồng lên. Trên mặt quầy còn một vòng hơi nước. Bạn đặt tay vào giữa. Vẫn ấm.', refuse: 1 },
      { t: 'Để bà nói tiếp.', r: more, listen: 1 }
    ]
  });

  const NIGHTS = [
    {
      title: 'Học việc', date: 10,
      intro: ['“Cảm ơn {ten} đã ứng tuyển.” Bạn tắt màn hình. Mới 22 tuổi, bạn đã thuộc lòng câu mở đầu của 43 lá thư từ chối.', 'Chuyến cuối đã rời bến. Trên cột đèn có mẩu giấy ướt mưa. “Tuyển người trực đêm quầy thất lạc. Thử việc 7 đêm. Không cần kinh nghiệm.”', 'Cửa quầy mở sẵn. Chẳng ai hỏi tên bạn. Trên bàn, mỗi dòng nội quy là một nét chữ khác nhau.'],
      sms: { from: 'Mẹ', t: 'Tan làm chưa con? Mẹ gọi mãi không được.', ch: [{ t: 'Con đang tăng ca, mẹ ngủ trước đi.', lie: 1, r: 'Ừ. Tí về nhớ ăn cơm nhé.' }, { t: 'Con lỡ chuyến cuối rồi. Ở bến còn mỗi mình con.', truth: 1, r: 'Bến nào đấy con? Gửi mẹ cái địa chỉ đi.' }, { t: 'Không trả lời', r: 'Mẹ đậy cơm trong nồi rồi đấy.' }] },
      rules: ['p1', 2, 3, 4],
      q: [
        c('Bác Tám', { hair: 'short', hairc: '#5a5450', age: 58, cloth: 'jacket', color: 'olive', skin: 'd', jaw: 6 }, T('0417', 'Lê Văn Tám', 'umbrella', 9), {
          line: 'Cháu mới vào làm đấy à? Bác đến lấy cái ô. Mưa thế này, đợi tạnh chắc đến sáng.',
          ask: [['Ô của bác có gì dễ nhận ra không ạ?', 'Cán gỗ, có chữ T. Bà nhà bác lấy mũi kéo khắc vào đấy.'], ['Bác vẫn ngồi đợi ở đây à?', 'Ừ. Ngồi ngay dưới mái mà ướt hết cả hai vai.']],
          sol: 'give', why: 'Số phiếu, họ tên và món đồ đều khớp.', out: 'Bác Tám mở ô ngay trong phòng chờ. Nước đổ ào xuống. Từ phía trong ô.' }),
        c('Cô Hạnh', { hair: 'long', cloth: 'aodai', color: 'plum', skin: 'c', brow: 'sad' }, T('0423', 'Phạm Mỹ Hạnh', 'jar', 8), {
          line: 'Cô mấp máy môi. Không có tiếng nào. Cô mượn bút của bạn, viết vội. “Cho cô xin lại giọng nói.”',
          ask: [['Cô mất giọng từ bao giờ ạ?', '“Hôm cô định nói không, rồi lại gật đầu.”'], ['Cháu nhận ra giọng cô bằng cách nào?', '“Cô cũng quên rồi. Cháu mở lọ thử xem.”']],
          sol: 'give', why: 'Cả ba mục đều khớp. Quầy nhận giữ cả những thứ như giọng nói.', out: 'Cô ngửa cổ uống cạn. “Không.” Cô đứng nghe một lúc. “Không. Không!” Ra đến cửa cô vẫn cười.' }),
        c('Anh Quân', { hair: 'part', cloth: 'shirt', color: 'red', skin: 'a', mouth: 'smile', jaw: 3 }, T('0388', 'Vũ Anh Quân', 'keys', 7), {
          bk: { no: '0338' }, line: 'Chìa khoá nhà anh đấy. Em đưa nhanh hộ anh, người ta đang đợi.',
          ask: [['Nhà anh ở phố nào ạ?', 'Ngay gần đây. Ủa, trên chùm chìa khoá có ghi địa chỉ hả em?'], ['Anh đánh rơi ở đâu?', 'Quanh đây thôi. Em cứ đưa, anh thử là biết ngay.']],
          sol: 'refuse', why: 'Phiếu ghi số 0388, sổ ghi số 0338.', out: '“À, nhầm thật.” Anh ta trả lại cây bút. “Chắc nhà người khác.”' }),
        { type: 'phone', who: 'Quản lý Lộc', call: ['A lô, {ten} đấy à? Tôi là Lộc, quản lý bến. Mới vào mà em thạo việc ghê.', 'Lương ấy à? Em cứ yên tâm làm. Qua mấy hôm nữa mình ngồi tính với nhau.', 'À, em đọc dòng số 4 chưa? Mấy dòng kia quên cũng được. Riêng dòng ấy thì nhớ giúp tôi.'] },
        c('Cụ Lý', { hair: 'thin', hairc: '#d5cfc4', age: 78, cloth: 'baba', color: 'brown', skin: 'b' }, T('0409', 'Trần Thị Lý', 'candy', 6), {
          noShadow: 1, line: 'Bà hứa với cháu là xuống xe sẽ có kẹo. Thế mà đi mãi chưa tới nhà. Cho bà xin lại hộp kẹo nhé.',
          ask: [['Bà đi từ bao giờ?', 'Từ hồi bến này còn lợp ngói.'], ['Bà có lạnh không ạ?', 'Bà có thấy gì đâu cháu.']],
          sol: 'bell', why: 'Ánh đèn rọi thẳng vào cụ Lý mà tường vẫn trống. Dòng 2 dặn bấm chuông.', out: 'Chuông ngân. Cụ Lý mỉm cười, nhạt dần như hơi thở trên kính. Hộp kẹo vơi đi một viên.' }),
        me('Cháu ơi, cô tìm con cô. Nó trạc tuổi cháu. Đi đâu cũng mặc cái áo vàng…', '“Nó bảo vào công ty làm rồi. Cô gọi mấy lần, bên ấy chỉ nghe tiếng mưa.”')
      ]
    },
    {
      title: 'Đếm ngón tay', date: 11,
      intro: ['Bạn choàng dậy. Trên má còn hằn đường chỉ gáy sổ. Ngoài sân vẫn tối.', 'Lúc gục xuống, bạn nhớ mình đã đếm hết các dòng nội quy. Bây giờ thừa một dòng.'],
      sms: { from: 'Mẹ', t: 'Nhắc mẹ tên công ty con với. Cô Hà hỏi, mẹ ú ớ mãi.', ch: [{ t: 'Tên tiếng Anh dài lắm. Để hôm khác con ghi cho.', lie: 1, r: 'Ừ. Mẹ trót khoe với cô là con có việc rồi.' }, { t: 'Mẹ ơi, con vẫn chưa có việc. Cả 43 chỗ đều trượt.', truth: 1, r: 'Sao con chịu một mình lâu thế? Tối nay gọi mẹ nhé.' }, { t: 'Không trả lời', r: 'Lúc nào rảnh nhắn mẹ cũng được.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5],
      q: [
        c('Em Ngọc', { hair: 'bob', cloth: 'hoodie', color: 'pink', skin: 'c', jaw: -4 }, T('0431', 'Đỗ Bảo Ngọc', 'bear', 7), {
          line: 'Cho em hỏi có ai nhặt được con gấu bông không ạ? Nó mất một mắt, em khâu tạm bằng cúc áo.',
          ask: [['Sao giờ em mới đi tìm?', 'Hôm qua dọn lên trọ. Đêm nằm mãi không ngủ được mới biết thiếu nó.'], ['Nó tên gì?', 'Sếp ạ. Cả ngày chẳng làm gì, thế mà được nằm giữa giường.']],
          sol: 'give', why: 'Phiếu khớp sổ. Mới gửi 4 đêm, vẫn còn hạn.', out: 'Ngọc ôm gấu vào lòng. Qua vai Ngọc, chiếc cúc áo khẽ chớp.' }),
        c('Ông Đạt', { hair: 'short', hairc: '#2b2324', age: 49, cloth: 'shirt', color: 'ink', skin: 'a', jaw: 7, mouth: 'smile' }, T('0436', 'Hoàng Tiến Đạt', 'clock', 9), {
          fingers: 6, line: 'Tôi đến lấy đồng hồ. Tôi đúng giờ lắm, cháu cứ xem phiếu đi.',
          ask: [['Bây giờ là mấy giờ ạ?', 'Hai giờ mười bảy. Lúc nào chẳng là hai giờ mười bảy.'], ['Bác còn giữ dây đồng hồ không?', 'Còn. Tôi hay quấn quanh ngón tay. Dây dài mấy cũng vừa.']],
          sol: 'bell', why: 'Một bàn tay có sáu ngón. Theo dòng 5, phải bấm chuông.', out: 'Chuông ngân. Ông Đạt đếm lại ngón tay mình, bối rối, rồi tan thành tiếng tích tắc.' }),
        c('Chị Mai', { hair: 'long', cloth: 'shirt', color: 'cream', skin: 'a', brow: 'sad', mouth: 'sad' }, T('0362', 'Ngô Thanh Mai', 'photo', 2), {
          line: 'Hồi ấy chị nhờ người ta cất mặt anh nhà đi, để còn dám mở album. Giờ chị muốn nhìn anh một lát.',
          ask: [['Sao chị lại gửi ở đây?', 'Chị cứ nghĩ để trống chỗ ấy thì đỡ nhớ hơn.'], ['Chị còn nhớ gửi hôm nào không?', 'Chín đêm rồi. Đêm nào chị cũng mở ra xem.']],
          sol: 'refuse', why: 'Từ mùng 2 đến ngày 11 là 9 đêm. Đã quá hạn 7 đêm.', out: '“Ừ, cứ để trống thế vậy.” Chị Mai khép album, ngón cái vẫn giữ ở trang ảnh cưới.',
          mercy: 'Chị Mai lấy tay áo lau mặt kính. “Anh ấy nhắm mắt. Hôm chụp lại đúng lúc anh ấy nhắm mắt.”' }),
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Cho em ngồi nhờ một tí nhé? Trên kệ của em có cái đinh, ngồi lâu đau lắm. Em ở ô số 9.', ch: [{ t: 'Ngồi đây này. Em tên gì?', r: '“Em quên mất rồi. Em chỉ nhớ là… ngước lên trời thì thấy.”', clue: 1 }, { t: 'Về kho đi em. Ông Lộc mà thấy thì…', r: 'Con bé lấy vạt áo lót lên đầu đinh rồi ngồi xuống.' }] },
        c('Anh Bình', { hair: 'short', cloth: 'uniform', color: 'navy', skin: 'd', jaw: 4 }, T('0440', 'Trần Văn Bình', 'radio', 9), {
          bk: { name: 'Trần Vân Bình' }, line: 'Cho tôi nhận cái đài. Của vợ tôi… à của tôi.',
          ask: [['Đài bắt được kênh nào?', 'Xoay đến đâu cũng nghe một cô đọc tên. Đọc đến tên tôi là rè.'], ['Anh đọc lại họ tên giúp em được không?', 'Trần Văn Bình. Văn trong văn chương ấy. Sao em hỏi mãi thế?']],
          sol: 'refuse', why: 'Phiếu ghi “Văn”, sổ ghi “Vân”. Lệch một chữ cũng từ chối.', out: 'Cái đài trong kho tự bật. Một giọng nữ đọc: “Trần Vân Bình… đừng đưa cho anh ta.”' }),
        c('Người đàn bà tóc ướt', { hair: 'long', cloth: 'aodai', color: 'ink', skin: 'z' }, T('0444', 'Trương Thị Lụa', 'mirror', 10), {
          face: 'drown', noShadow: 1, line: 'Cho… tôi… xin… cái gương. Tôi muốn xem… mình còn… bao nhiêu mặt.',
          ask: [['Bà có cần khăn không ạ?', 'Nước… không phải… từ trên trời… xuống đâu.'], ['Bà đợi xe nào?', 'Xe… nằm… dưới sông.']],
          sol: 'bell', why: 'Điều đáng ngại là bức tường không có bóng bà. Theo dòng 2, phải bấm chuông.', out: 'Chuông vừa dứt, một dòng nước đen rút qua khe gạch. Trên nền còn mấy nhánh rong.' }),
        me('Cô lại làm phiền cháu rồi. Hôm ấy nó đeo ba lô xanh. Một bên quai cô khâu bằng chỉ trắng.', '“Nó bảo công ty lớn lắm. Cô nghe giọng là biết. Y như hồi nó trốn học, về khoe được nghỉ.”')
      ]
    },
    {
      title: 'Hai nét chữ', date: 12,
      intro: ['Hai dòng mới nằm sát nhau. Làm theo dòng trên, có khi bạn sẽ phạm dòng dưới.', 'Dưới đáy ngăn kéo có một cuộn băng. Trên nhãn ghi “Gửi em trực ca sau”.'],
      tape: ['(Tiếng băng rè.) Chị Thu đây. Em lấy tay vuốt mặt sau tờ nội quy thử xem.', 'Tay chị nặng, viết có khi thủng giấy. Mấy người trước cũng thế. Sợ người sau đọc sót một chữ.', 'Em soi đèn nhé. Dòng nào mực chỉ nằm trên mặt giấy, bên dưới phẳng lì… thì gạch đi. Kể cả có chữ ký của chị.'],
      sms: { from: 'Mẹ', t: 'Có lương tháng đầu chưa con? Để dành mà ăn, đừng gửi về.', ch: [{ t: 'Có rồi ạ. Để con mua đôi giày mới.', lie: 1, r: 'Ừ, đôi cũ há mõm rồi còn gì.' }, { t: 'Chưa có lương đâu mẹ. Con đang thử việc ở bến xe.', truth: 1, r: 'Bến xe nào? Khuya thế này mà con ở bến xe à?' }, { t: 'Không trả lời', r: 'Mai mẹ gọi lại nhé.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7], strike: 1,
      q: [
        c('Cô Lan', { hair: 'bob', hairc: '#33221f', age: 47, cloth: 'baba', color: 'plum', skin: 'a', brow: 'sad', mouth: 'sad' }, T('0451', 'Bùi Thị Lan', 'clock', 10), {
          tears: 1, bk: { item: 'mirror' }, line: 'Làm ơn đi cháu… đó là kỷ vật cuối cùng của mẹ cô. Cô xin cháu.',
          ask: [['Cô tả lại món đồ được không ạ?', 'Nó… tròn tròn, có mặt kính. Cháu cứ đưa cô là được.'], ['Trên phiếu là đồng hồ mà cô?', '(Cô khóc to hơn, nhưng mắt vẫn liếc vào sổ.)']],
          sol: 'refuse', why: 'Phiếu ghi đồng hồ, sổ ghi gương. Dòng 6 bảo trả đồ cho khách khóc là giả.', out: 'Cô Lan nín bặt. “Thế em chưa đọc dòng số 6 à?” Giọng ông Lộc.' }),
        c('Chú Phúc', { hair: 'short', hairc: '#75706a', age: 55, cloth: 'uniform', color: 'sky', skin: 'b' }, T('0455', 'Đinh Hữu Phúc', 'tape', 11), {
          line: 'Chú đến xin lại cuộn băng con bé nhà chú cười hồi lên bốn. Nó lấy chồng xa rồi.',
          ask: [['Sao chú không gọi cho chị ấy?', 'Sợ nó bận. Lần nào gọi chú cũng hỏi có bận không, xong lại thôi.'], ['Trong băng có gì ạ?', 'Nó cười vì chú đội cái rổ lên đầu. Mười một giây.']],
          sol: 'give', why: 'Phiếu khớp sổ. Món đồ còn hạn, có thể trả.', out: 'Chú Phúc đứng nghe đúng mười một giây, rồi rút điện thoại ra gọi. Đầu dây bên kia nhấc máy ngay.' }),
        c('Thầy Vinh', { hair: 'thin', hairc: '#3b3434', age: 62, cloth: 'shirt', color: 'mustard', skin: 'c', mouth: 'smile' }, T('0290', 'Mai Quang Vinh', 'mirror', 11), {
          red: 1, line: 'Chỉ là cái gương thôi. Phiếu đúng cả, em kiểm đi.',
          ask: [['Sao món này có thẻ đỏ ạ?', 'Thẻ đỏ à? Tôi không thấy thẻ nào cả.'], ['Thầy cần gương làm gì?', 'Để xem người trong đó đã chịu ra chưa.']],
          sol: 'refuse', why: 'Gương buộc thẻ đỏ. Theo dòng 7, dù phiếu khớp cũng phải từ chối.', out: 'Trong gương, một người đàn ông giống hệt thầy Vinh chắp tay cảm ơn bạn.' }),
        c('Chị Tuyết', { hair: 'long', hairc: '#2a2426', cloth: 'aodai', color: 'cream', skin: 'c', brow: 'sad', mouth: 'sad' }, T('0458', 'Lý Ánh Tuyết', 'letter', 12), {
          tears: 1, noShadow: 1, line: 'Trả em bức thư đi. Em chưa kịp gửi thì xe đã chạy mất rồi.',
          ask: [['Thư gửi cho ai?', 'Cho người đứng đợi em ở bến bên kia.'], ['Xe nào ạ?', 'Xe hai giờ mười bảy. Nó chưa bao giờ tới.']],
          sol: 'bell', why: 'Không có bóng trên tường. Dù khách khóc, dòng 2 vẫn yêu cầu bấm chuông.', out: 'Chuông ngân. Bức thư tự mở, bay theo chị ra cửa.' }),
        c('Cô Sương', { hair: 'long', cloth: 'aodai', color: 'mint', skin: 'a', mouth: 'smile' }, T('0449', 'Hà Thu Sương', 'photo', 9), {
          face: 'blank', line: 'Chỗ đáng lẽ là miệng chỉ có một khoảng da nhẵn. Từ lồng ngực cô vọng ra tiếng nói. “Khoan đã, cho cô tìm cái phiếu.”',
          ask: [['Sao cô lại gửi khuôn mặt?', 'Để đi làm. Người ta bắt cô cười suốt mười tiếng một ngày. Cô gửi luôn cho đỡ mỏi.'], ['Cô có nhìn thấy cháu không?', 'Không. Nhưng cô nghe thấy cháu đang run.']],
          sol: 'give', why: 'Cô có bóng, tay đủ năm ngón, phiếu khớp sổ. Khuôn mặt ấy không phải dấu hiệu để bấm chuông.', out: 'Cô úp tấm ảnh lên chỗ trống. Mắt, mũi, miệng hiện ra từng nét. “Lâu lắm rồi cô mới được cau mày.”' }),
        c('Bà Sáu', { hair: 'bun', hairc: '#b9b2a8', hairl: '#e3ddd2', age: 71, cloth: 'baba', color: 'navy', skin: 'b', brow: 'sad', mouth: 'smile' }, T('0460', 'Nguyễn Thị Sáu', 'cage', 10), {
          tears: 1, line: 'Chim bay rồi cháu ạ. Bà đến lấy cái lồng. Để đây, nhỡ có người nhốt con khác vào.',
          ask: [['Bà định làm gì với cái lồng?', 'Bà trồng cây trầu cho nó leo.'], ['Bà có cần cháu gọi ai không?', 'Cháu gọi cho mẹ cháu ấy.']],
          sol: 'give', why: 'Phiếu khớp và còn hạn. Nước mắt không làm thay đổi kết quả đêm nay.', out: 'Bà Sáu xách cái lồng trống ra về, vừa đi vừa hát.' }),
        me('Cô mang cơm cho nó. Cháu ăn hộ cô một ít đi, chứ để nguội nó lại chê.', '“Hồi bé nó giấu bài kiểm tra dưới đệm. Cô thay ga giường mỗi tuần, có lần nào không biết đâu.”')
      ]
    },
    {
      title: 'Tiền cọc', date: 13,
      intro: ['Sang đêm thứ tư, chỗ dành cho chữ ký của quản lý vẫn bỏ trống.', 'Bạn nhớ cái nồi cơm ở nhà bị móp bên nào. Còn mùi cơm cháy thì phải ngồi nghĩ mãi.'],
      sms: { from: 'Mẹ', t: 'Hôm nhận việc, người ta có giữ giấy tờ hay bắt con nộp gì không?', ch: [{ t: 'Mẹ cứ lo. Chỗ con làm đàng hoàng mà.', lie: 1, r: 'Ừ. Tự dưng mẹ nhớ chuyện hồi trước.' }, { t: 'Họ vẫn giữ căn cước của con, mẹ ạ.', truth: 1, r: 'Mai mẹ ra với con. Hai mẹ con mình đi lấy lại.' }, { t: 'Không trả lời', r: 'Mẹ vẫn thức đây.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7, 8], strike: 1,
      q: [
        { type: 'talk', who: 'Khoa, 21 tuổi', look: LOOK.khoa, line: 'Cho em hỏi quầy mình còn tuyển không ạ? Em thấy tờ giấy trên cột đèn. Em đi làm ngay tối nay cũng được.', ch: [{ t: 'Chuyến cuối còn kịp đấy. Em có xe về không?', r: '“Mấy chỗ kia cũng bảo em về. Mà chẳng ai hỏi em còn xe không.” Khoa ôm cặp chạy ra sân.', khoa: -1 }, { t: 'Còn chỗ. Mai em quay lại nhé.', r: 'Khoa mừng quýnh, đưa tay đỡ tờ đơn. Trên cổ tay đã buộc sẵn một cái thẻ trắng.', khoa: 1 }] },
        c('Ông Thịnh', { hair: 'part', hairc: '#1c1718', age: 50, cloth: 'jacket', color: 'ink', skin: 'c', mouth: 'smile', jaw: 8 }, T('0467', 'Cao Đức Thịnh', 'year', 12), {
          pay: 1, line: 'Đây, em cầm tạm ít tiền cọc. Cho anh lấy lại năm 2019. Anh đang cần gấp.',
          ask: [['Năm đó có gì ạ?', 'Một chữ ký. Anh muốn rút tay lại trước khi ngòi bút chạm giấy.'], ['Quầy không thu tiền đâu anh.', 'Em mới vào à? Hỏi anh Lộc xem hồi vào đây anh cọc bao nhiêu.']],
          sol: 'refuse', why: 'Quầy không thu tiền cọc. Theo dòng 8, phải từ chối dù phiếu khớp.', out: 'Xấp tiền trên quầy hoá thành một tập đơn xin việc bị gạch đỏ. Có cả đơn của bạn.' }),
        c('Chị Yến', { hair: 'bob', cloth: 'shirt', color: 'mustard', skin: 'a' }, T('0470', 'Phan Hải Yến', 'letter', 11), {
          line: 'Đơn xin nghỉ của chị đấy. Viết được hai năm rồi. Hôm nay chị mới dám đề ngày.',
          ask: [['Sao lại là hôm nay ạ?', 'Sáng nay chị vào nhà vệ sinh khóc. Cô lao công chẳng hỏi nữa, cứ thế đưa khăn giấy.'], ['Chị có sợ không?', 'Sợ chứ. Nhưng nghĩ đến sáng mai lại vào đấy, chị còn sợ hơn.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn.', out: 'Chị Yến mượn bút, điền ngày rồi dán kín phong bì. “Chữ chị hôm nay đẹp nhỉ.”' }),
        { type: 'phone', who: 'Quản lý Lộc', call: ['Anh Lộc đây, {ten}. Khách khen em nhanh nhẹn lắm. Anh tính cho em qua thử việc sớm.', 'Chỉ cần cọc một ký ức. Em chọn cái nào lâu rồi không dùng ấy.', 'Ai ngồi ghế đó cũng cọc cả. Anh giữ hộ thôi mà.'], ch: [{ t: 'Để anh giữ hộ một ký ức.', r: '“Thế mới ngoan.” Bạn quên mất mình vừa định hỏi anh ta điều gì.', deposit: 1 }, { t: 'Em không đặt cọc đâu anh. Kể cả một ký ức.', r: 'Đầu dây bên kia im rất lâu. “Ai dạy em câu đấy?”', pts: 150 }] },
        c('Cô Kim', { hair: 'bun', hairc: '#2d2022', age: 46, cloth: 'jacket', color: 'red', skin: 'c', mouth: 'wide' }, T('0472', 'Tạ Kim', 'candy', 12), {
          pay: 1, fingers: 6, line: 'Cô có tiền đây. Cháu xoè tay ra. Một tay cầm không hết thì xoè thêm tay nữa.',
          ask: [['Cô lấy kẹo cho ai ạ?', 'Cho mấy đứa trong kho. Chúng nó gầy quá.'], ['Tiền này ở đâu ra?', 'Của những người đặt cọc trước cháu.']],
          sol: 'bell', why: 'Tay khách có sáu ngón. Bấm chuông trước khi xét chuyện tiền cọc.', out: 'Chuông ngân. Tiền rơi lả tả. Trên mỗi tờ là một tấm ảnh thẻ.' }),
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Em nhớ ra thêm một tí rồi. Lần này em kể ngay nhé?', ch: [{ t: 'Ừ, kể đi em.', r: '“Phải đợi tối mới thấy. Hôm em sinh, mẹ bảo nó tròn vành vạnh.”', clue: 1 }, { t: 'Lát nữa nhé, đang đông khách.', r: 'Con bé lùi về chỗ cũ. “Lát nữa của mọi người lâu lắm.”' }] },
        c('Anh Sơn', { hair: 'short', cloth: 'jacket', color: 'brown', skin: 'd', acc: ['helmet'] }, T('0381', 'Đặng Hồng Sơn', 'sandal', 4), {
          line: 'Cho tôi xin lại chiếc dép của thằng cu. Tôi chạy xe suốt, giờ mới ghé được.',
          ask: [['Còn chiếc kia đâu anh?', 'Nó nhất định giữ. Bảo lúc nào bố về thì đi nốt chiếc kia.'], ['Anh gửi hôm nào?', 'Mùng bốn. Quá hạn rồi hả em?']],
          sol: 'refuse', why: 'Từ mùng 4 đến ngày 13 là 9 đêm. Đã quá hạn 7 đêm.', out: 'Anh Sơn kéo kính mũ bảo hiểm xuống. “Thôi, để tôi mua đôi khác.”', mercy: 'Anh Sơn áp điện thoại vào tai. “Ừ, tìm được rồi. Con mang chiếc kia ra cửa đợi bố đi.”' }),
        me('Hồi mới đi làm, con cô cũng bảo chỗ nó đàng hoàng. Ở đây người ta có trả giấy tờ cho cháu không?', '“Ngày trước cô cũng để họ giữ giấy tờ. Xấu hổ, chẳng kể cho con nghe. Giá mà cô kể.”')
      ]
    },
    {
      title: 'Lời trăn trối', date: 14,
      intro: ['Bạn lục túi tìm tiền ăn sáng, rút ra ba tấm vé xe. Cả ba đều ghi cùng một ngày.', 'Cuộn băng của chị Thu đáng lẽ đã hết. Hai cái trục vẫn quay.'],
      tape: ['(Tiếng rè.) Em còn nghe được à? Chị cứ mong đoạn này chẳng ai nghe.', 'Mỗi dòng viết tay là lời cuối của một người từng ngồi ghế em. Anh Toản quên đếm ngón tay. Ông Kính soi đèn muộn một giây.', 'Còn Hậu… Chị biết em định hỏi gì. Hậu chưa bao giờ viết một chữ nào về đồng phục.'],
      sms: { from: 'Mẹ', t: 'Mẹ đang ở bến. Cô bán vé bảo ở đây làm gì có quầy thất lạc.', ch: [{ t: 'Mẹ nhầm bến rồi, con ổn mà.', lie: 1, r: 'Chắc thế. Mà mẹ thấy cái áo vàng giống của con lắm.' }, { t: 'Mẹ đừng về. Con ở đây thật mà.', truth: 1, r: 'Ừ, mẹ ngồi ngay hàng ghế đầu. Con cứ làm đi.' }, { t: 'Không trả lời', r: 'Mẹ ở chỗ có mái che. Nhìn thấy mẹ thì vẫy nhé.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7, 8, 9, 10], strike: 1,
      q: [
        c('Cậu Lâm', { hair: 'messy', cloth: 'hoodie', color: 'ink', skin: 'c', brow: 'up' }, T('0481', 'Châu Nhật Lâm', 'radio', 13), {
          glow: 1, line: 'Tắt bớt đèn đi cũng được. Tớ vẫn đọc được chữ trên cái thẻ trong túi cậu.',
          ask: [['Thẻ nào cơ?', 'Thẻ đồ thất lạc ấy. Cậu chưa mở ngăn số 0 à?'], ['Cậu nhìn được trong tối?', 'Ở lâu thì quen.']],
          sol: 'bell', why: 'Mắt khách sáng ngược khi soi đèn. Theo dòng 9, phải bấm chuông.', out: 'Chuông ngân. Hai đốm sáng còn treo giữa không trung một lúc rồi mới tắt.' }),
        c('Dũng bến 3', { hair: 'short', cloth: 'uniform', color: 'olive', skin: 'b', jaw: 6, mouth: 'smile' }, T('0277', 'Hồ Trung Dũng', 'keys', 13), {
          bk: { no: '0227' }, line: 'Cùng bến cả mà. Nhìn áo anh là biết rồi, còn cần phiếu làm gì?',
          ask: [['Anh trực bên nào ạ?', 'Bến số 3.'], ['Ở đây chỉ có bến 1 với bến 2 thôi mà?', 'Ờ… Chắc hôm em vào làm thì người ta dỡ mất rồi.']],
          sol: 'refuse', why: 'Phiếu ghi 0277, sổ ghi 0227. Dòng 10 cho người mặc đồng phục qua là giả.', out: '“Người mới bây giờ khó tính nhỉ.” Trên lưng áo đồng phục vẫn còn nguyên tem giá.' }),
        c('Ông Tư Cười', { hair: 'bob', cloth: 'shirt', color: 'ink', skin: 'z' }, T('0484', 'Khúc Văn Tư', 'candy', 13), {
          face: 'grin', glow: 1, line: 'Hí hí. Cháu thấy ông xấu à? Ông cười từ hôm qua đến giờ chưa khép miệng lại được.',
          ask: [['Ông cười gì vậy ạ?', 'Cười cháu. Đến giờ mà cháu vẫn tưởng mình ngồi phía trong quầy.'], ['Ông lấy kẹo cho ai?', 'Nhiều răng thế này, không nhai gì thì phí.']],
          sol: 'bell', why: 'Mắt khách sáng ngược khi soi đèn. Theo dòng 9, phải bấm chuông.', out: 'Chuông ngân. Cái miệng cười còn lơ lửng thêm một lúc, rồi từng chiếc răng rơi lách cách xuống quầy.' }),
        c('Em Trâm', { hair: 'fringe', cloth: 'shirt', color: 'pink', skin: 'a' }, T('0486', 'Võ Ngọc Trâm', 'jar', 13), {
          line: 'Mai em bảo vệ luận văn. Cho em lấy lại giọng với ạ. Hôm qua run quá, em lỡ gửi ở đây.',
          ask: [['Không có giọng sao em nói được?', 'Em mượn tạm của bạn cùng phòng. Nó đang nhắn tin chửi em đây.'], ['Sao lại gửi giọng nói?', 'Em run quá, em nghĩ thà không nói được còn hơn nói dở.']],
          sol: 'give', why: 'Phiếu khớp sổ. Món đồ còn hạn, có thể trả.', out: '“Kính thưa hội đồng…” Trâm bật cười. Lần này tiếng cười đúng là của em.' }),
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Thơm mùi cơm quá. Hồi trước mẹ em cũng mang cơm ra đây. Rồi có hôm em đợi mãi…', ch: [{ t: 'Hồi ấy mẹ gọi em thế nào?', r: '“Hai tiếng. Tiếng sau có dấu nặng. Mẹ bảo chỉ cần gọi tên em là sáng cả nhà.”', clue: 1 }, { t: 'Chắc hôm ấy mẹ bận thôi.', r: '“Hôm nào cũng bận ạ?” Con bé úp lòng bàn tay lên số 9.' }] },
        c('Cô Nga', { hair: 'bun', cloth: 'uniform', color: 'mint', skin: 'c', age: 47 }, T('0490', 'Lưu Thuý Nga', 'umbrella', 12), {
          line: 'Cô bán vé ngay bên cạnh. Cháu cứ kiểm như mọi người nhé, đừng ngại cái áo.',
          ask: [['Quầy bên còn mở ạ?', 'Mở, mà chưa thấy ai mua vé khứ hồi.'], ['Cô có biết chị Thu không?', 'Con bé tay nặng, viết toàn thủng giấy ấy hả. Biết chứ.']],
          sol: 'give', why: 'Số phiếu, tên và món đồ đều khớp. Đồng phục không làm thay đổi kết quả.', out: 'Cô Nga dúi cho bạn cái bánh mì. Còn nóng.' }),
        c('Bà Hoà', { hair: 'bun', hairc: '#8c857d', hairl: '#c9c2b8', age: 66, cloth: 'wool', color: 'plum', skin: 'b', brow: 'sad', mouth: 'sad' }, T('0302', 'Tống Thị Hoà', 'photo', 13), {
          red: 1, tears: 1, line: 'Trả cho tôi khuôn mặt đó. Tôi cần nhìn nó lần cuối.',
          ask: [['Đó là mặt ai ạ?', 'Người mà tôi đã làm cho biến mất.'], ['Sao lại có thẻ đỏ?', '(Bà ngừng khóc, nhìn bạn rất lâu.)']],
          sol: 'refuse', why: 'Món đồ buộc thẻ đỏ. Dòng 7 cấm trả, kể cả khi khách khóc.', out: 'Tấm ảnh úp mặt xuống bàn, như thở phào.' }),
        me('Cháu cứ làm đi. Hôm nay cô ngồi đây một lát thôi.', '“Cháu gặp nó thì nhắn giúp cô nhé. Không cần phải giỏi đâu. Về nhà là được rồi.”')
      ]
    },
    {
      title: 'Ngăn số 0', date: 15,
      intro: ['Hôm qua, đi hết dãy kệ là chạm tường. Hôm nay bạn đi mãi vẫn còn kệ.', 'Ở hàng dưới cùng có một ngăn không khoá. Số 0 sơn bằng tay.'],
      sms: { from: 'Mẹ', t: 'Mẹ viết phiếu rồi. Đến ô “Món đồ”, mẹ ngồi nghĩ mãi.', ch: [{ t: 'Thế mẹ ghi gì ạ?', r: 'Mẹ ghi: con tôi.' }, { t: 'Mẹ cứ ghi tên con. Ghi con chưa có việc cũng được.', truth: 1, r: 'Ai lại ghi thế. Mẹ ghi: con tôi.' }, { t: 'Không trả lời', r: 'Mẹ ghi: con tôi.' }] },
      rules: ['p1', 'p2', 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], strike: 1,
      q: [
        c('Anh Tín', { hair: 'part', cloth: 'shirt', color: 'olive', skin: 'b', brow: 'sad' }, T('0495', 'Quách Trọng Tín', 'year', 14), {
          line: 'Cho anh xin lại cái năm anh hai mươi hai tuổi. Năm ấy thất nghiệp, anh tưởng bỏ đi cũng chẳng tiếc gì.',
          ask: [['Sao anh muốn lấy lại?', 'Năm ấy đêm nào bố anh cũng thức chờ cửa. Anh gửi nhầm cả bố vào đây.'], ['Rồi sau anh có việc không?', 'Có. Đến lá đơn thứ sáu mươi mốt.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn.', out: 'Anh Tín lật cuốn lịch. Trong từng ô gạch chéo có ai đó viết: “Cửa không khoá.”' }),
        c('Người mặc vest', { hair: 'short', cloth: 'jacket', color: 'ink', skin: 'c', mouth: 'wide', jaw: 2 }, T('0499', 'Lộc', 'keys', 15), {
          glow: 1, noShadow: 1, line: 'Chào {ten}. Sổ sách gọn ghẽ đấy. Em đưa tôi chùm chìa khoá, tôi vào kho xem một lát.',
          ask: [['Anh là quản lý Lộc?', 'Tôi là người ký giấy cho em ở lại.'], ['Hợp đồng của em đâu?', 'Em đang ngồi trong nó đấy.']],
          sol: 'bell', why: 'Ông ta không có bóng. Mắt còn sáng ngược. Phải bấm chuông, dù là quản lý.', out: 'Bộ vest đổ gập xuống ghế. Cái miệng còn cười thêm một lúc mới biến mất.' }),
        c('Chú Hiền', { hair: 'short', hairc: '#3a3330', age: 48, cloth: 'jacket', color: 'brown', skin: 'b', mouth: 'smile' }, T('0497', 'Kiều Văn Hiền', 'jar', 13), {
          face: 'husk', line: 'Miệng chú khâu kín. Chú đẩy một mẩu giấy qua khe cửa. “Tôi đã ký cam kết không kể chuyện ở chỗ làm cũ. Bây giờ tôi muốn kể.”',
          ask: [['Ai khâu miệng chú?', '(Chú viết: “Tôi tự khâu. Họ chỉ đưa kim thôi.”)'], ['Chú có đau không?', '(Chú viết: “Im lặng đau hơn.”)']],
          sol: 'give', why: 'Chú có bóng, tay đủ năm ngón, mắt bình thường. Phiếu khớp sổ.', out: 'Từng mũi chỉ tuột ra. Chú Hiền hít một hơi: “Để tôi kể cho cháu nghe về ông Lộc.”' }),
        c('Chị Thu', LOOK.thu, T('0088', 'Đoàn Lệ Thu', 'name', 9), {
          line: 'Em nghe ra giọng chị không? Chị đến nhận lại tên mình. Cho chị mượn bút một tí.',
          ask: [['Sao chị ra khỏi kho được?', 'Mỗi lần có người gạch một dòng giả, chị lại nhớ thêm một chữ. Vừa đủ để điền họ tên.'], ['Chị ký thử cho em xem nhé?', 'Chị viết một chữ T. Đầu ngòi bút xuyên qua tờ phiếu.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn. Không có dấu hiệu phải bấm chuông.', out: '“Đoàn Lệ Thu.” Chị đọc ba lần, mỗi lần một rõ. Rồi chị đẩy cửa chính bước ra. Hoá ra cửa mở được từ phía này.' }),
        { type: 'talk', who: 'Ngăn số 0', still: 'you', line: 'Cuối trang có một dòng chưa đánh số. “Một người. Khoảng 22 tuổi. Áo vàng, ba lô xanh. Tìm thấy lúc 02:17, đêm mùng 9.” Đêm bạn lỡ chuyến cuối.', ch: [{ t: 'Mở ngăn số 0', r: 'Trong ngăn chỉ có một tấm thẻ. Mặt trước ghi {TEN}. Mặt sau ghi “Chưa có người nhận”.', open0: 1 }, { t: 'Đóng sổ lại', r: 'Bạn gập sổ lại. Tên bạn hằn qua cả bìa. {TEN}. Chưa có người nhận.' }] },
        { type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, line: 'Gọi tên em thử đi. Lâu lắm rồi em chưa được thưa.', guess: 1, ch: [{ t: 'Dương', r: 'Con bé lắc đầu. “Cái đó ban ngày mà.”' }, { t: 'Minh Nguyệt', r: 'Số 9 nhoè đi. “Dạ!” Con bé giật mình vì tiếng mình vừa thốt ra. “Em là Minh Nguyệt.” Nó ghé sát tai bạn. “Muốn mọi người cùng về thì đốt tờ giấy ấy đi.”', name9: 1, pts: 300 }, { t: 'Sao Mai', r: 'Con bé lắc đầu. “Cái đó đâu có tròn.”' }, { t: 'Vân', r: 'Con bé lắc đầu. “Cái đó che mất tên em thì có.”' }] },
        c('Khách không tên', { hair: 'bob', cloth: 'rain', color: 'sky', skin: 'a' }, T('0501', '{ten}', 'you', 9), {
          fingers: 6, bk: { no: '0000' }, line: 'Tôi đến nhận “một người”. Phiếu đây. Đưa em ấy ra cho tôi.',
          ask: [['Chị là gì của {ten}?', 'Là người nhận. Em cần được nhận mà, đúng không?'], ['Thế {ten} thích ăn gì?', '…Cơm?']],
          sol: 'bell', why: 'Tay khách có sáu ngón. Phải bấm chuông trước khi xét số phiếu.', out: 'Áo mưa rơi xuống. Nước đổ ra từ cả hai ống tay áo.' }),
        { type: 'talk', who: 'Hai giờ mười bảy', still: 'lunch', time: '02:17', line: 'Đúng 02:17, ghế chờ vẫn trống. Trên quầy có cặp lồng ấm và mẩu giấy gấp đôi. “Mai mẹ mang phiếu ra. Con đợi mẹ nhé.”', ch: [{ t: 'Mở cặp lồng ra ăn', r: 'Dưới lớp cơm trắng là miếng cháy mẹ để dành. Bạn vừa cắn một miếng đã nhớ ra cả căn bếp.', truth: 1 }, { t: 'Cất đi, không dám ăn', r: 'Bạn đặt cặp lồng lên kệ. Hai cái quai cứ va vào nhau mãi.' }] }
      ]
    },
    {
      title: 'Người đến nhận', date: 16,
      intro: ['Đêm cuối cùng của kỳ thử việc. Mọi nét chữ viết tay đã biến mất. Tờ nội quy chỉ còn một dòng in.', 'Hợp đồng của bạn nằm sẵn trên bàn. Ở ô thời hạn, ai đó đã viết bằng mực đỏ hai chữ “mãi mãi”.'],
      sms: { from: 'Mẹ', t: 'Mẹ tới bến rồi. Con ở quầy số mấy?', ch: [{ t: 'Quầy thất lạc, mẹ ơi.', truth: 1, r: 'Ừ, mẹ thấy đèn rồi.' }, { t: 'Mẹ về đi, con đang bận họp.', lie: 1, r: 'Họp muộn thế con? Mẹ đợi được.' }, { t: 'Không trả lời', r: 'Mẹ thấy một dãy đèn vàng rồi. Để mẹ đi theo thử xem.' }] },
      rules: ['p1'], strike: 0,
      q: [
        { type: 'phone', who: 'Quản lý Lộc', call: ['Chúc mừng em. Qua đêm nay, em là nhân viên chính thức.', 'Chỉ còn thiếu chữ ký của em. Mai mẹ hỏi, em cứ bảo có việc rồi. Lần này là thật.', 'Lát nữa có người đến nhận đồ. Tôi tin em biết phải làm gì.'] },
        c('Bác Tám', { hair: 'short', hairc: '#5a5450', age: 58, cloth: 'jacket', color: 'olive', skin: 'd', jaw: 6 }, T('0510', 'Lê Văn Tám', 'radio', 15), {
          line: 'Lại bác đây. Ngoài kia tạnh mưa rồi, cháu biết chưa?',
          ask: [['Tạnh thật hả bác?', 'Ừ. Có bà xách cặp lồng đứng ngoài kia. Bác đưa ô, bà bảo còn phải để tay dắt con.'], ['Bác đợi xe nào?', 'Bác đợi cháu tan ca.']],
          sol: 'give', why: 'Phiếu khớp sổ, còn hạn.', out: 'Bác Tám vặn núm đài. Không còn ai đọc tên. Chỉ có một bản nhạc cũ, bác thuộc từng lời.' }),
        { type: 'final' }
      ]
    },
    /* ---------- ca khuya, mở sau đêm 7 ----------
       Không có khách soạn sẵn: ai tới cũng ngẫu nhiên. twist sửa đáp án theo dòng nội quy thật của đêm đó.
       Thứ tự xét vẫn là chuông, rồi từ chối, rồi mới trả. */
    {
      title: 'Những số chẵn', date: 17, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 12, 13],
      intro: ['Bảy ô thử việc đã đóng đủ dấu. Bạn lật thẻ chấm công. Mặt sau còn mười ba ô trống.', 'Tờ nội quy có thêm hai dòng. Miết tay lên mặt sau tờ giấy, bạn chỉ thấy hằn một dòng.'],
      twist(c) { if (c.sol === 'give' && +c.tk.no % 2 === 0) { c.sol = 'refuse'; c.why = `Phiếu ${c.tk.no} mang số chẵn. Dòng 12 yêu cầu từ chối.`; } },
      q: [{ type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, time: '02:17', line: 'Em đếm hết mấy cái thẻ trong kho rồi. Số lẻ được đón về cả. Chỉ còn số chẵn thôi.', ch: [{ t: 'Thế số 9 của em thì sao?', r: 'Con bé lấy tay che tấm thẻ. “Đừng đếm em. Mẹ em còn đang trên đường.”' }, { t: 'Buồn ngủ thì nằm xuống đây.', r: 'Con bé gật đầu. Nó vẫn đứng thẳng, má áp vào lưng ghế.' }] }]
    },
    {
      title: 'Vệt nước', date: 18, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 14, 15],
      intro: ['Đêm nay trời tạnh. Từ hàng ghế chờ đến chân quầy có hai vệt nước song song.', 'Bạn kéo cửa lên một gang tay. Tiếng nức nở bên ngoài bỗng im bặt.'],
      twist(c, date, r) {
        if (!c.tears && c.sol !== 'bell' && r() < .3) { c.tears = 1; c.look.mouth = 'sad'; }
        if (c.tears && c.sol !== 'bell') { c.sol = 'bell'; c.why = 'Khách đã rơi nước mắt. Theo dòng 14, phải bấm chuông.'; }
      },
      q: [{ type: 'talk', who: 'Khoa', look: LOOK.khoa, time: '02:17', card: ['letter', 'Một tờ giấy thấm nước. Mực loang thành hai vệt dài.'], line: 'Em đến sớm một tí, đợi thay ca. Cho em xin tờ giấy được không? Tự nhiên nước mắt cứ chảy.', ch: [{ t: 'Lau đi, đừng để người trong quầy thấy.', r: '“Dạ.” Khoa đổi tay áo. Cả hai bên đều ướt sũng.' }, { t: 'Ngồi đây với tôi một lát.', r: 'Khoa ngồi xuống. Từng giọt nước rơi từ gầm ghế.' }] }]
    },
    {
      title: 'Hết chỗ', date: 19, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 16, 17],
      intro: ['Kệ đã sát trần. Người ta buộc dây, treo những món còn lại lên quạt.', 'Cô Diệp gạch đi con số trên tờ nội quy. Bên cạnh là một con số nhỏ hơn.'],
      twist(c, date) { if (c.sol === 'give' && date - c.tk.date > 3) { c.sol = 'refuse'; c.why = `Đã gửi ${date - c.tk.date} đêm. Dòng 16 chỉ cho giữ 3 đêm, nên phải từ chối.`; } },
      q: [{ type: 'phone', who: 'Quản lý Lộc', call: ['Em xếp kho khéo đấy. Chật quá thì cứ bỏ món nào cũ nhất đi.', 'Em thử lật mặt dưới cái ghế lên xem.', 'Thấy ngày ghi trên ấy chưa?'] },
        { type: 'talk', who: 'Cô Diệp', look: { hair: 'bun', hairc: '#2d2022', age: 45, cloth: 'uniform', color: 'plum', skin: 'b', brow: 'sad' }, time: '02:17', card: ['name', 'Một tấm thẻ đỏ. Nút thắt đã sờn cả hai đầu.'], line: 'Hồi ấy ở đây chỉ có thẻ trắng. Cái thẻ đỏ đầu tiên là cô tự cắt, tự buộc vào đồ của mình.', ch: [{ t: 'Cô gửi gì thế ạ?', r: '“Cái ngày cô được nghỉ việc. Cô sợ tới ngày ấy lại chẳng biết đi đâu.”' }, { t: 'Cháu không được trả đồ có thẻ đỏ.', r: '“Ừ, cháu nhớ là tốt.” Cô Diệp thử kéo một đầu dây rồi buông tay.' }] }]
    },
    {
      title: 'Vết nứt', date: 20, strike: 1, rules: ['p1', 'p2', 5, 7, 8, 9, 18, 19],
      intro: ['Một đường nứt chạy từ đỉnh chuông xuống tận vành. Chạm nhẹ thôi, nó cũng ngân thành hai tiếng.', 'Góc giấy có chữ ký của Thu bị xé mất. Dòng số 2 cũng mất theo.'],
      twist(c) { if (c.noShadow && !(c.fingers > 5) && !c.glow) { c.sol = 'give'; c.why = 'Khách chỉ thiếu bóng. Đêm nay, dòng 18 cho phép trả đồ.'; } },
      q: [{ type: 'talk', who: 'Chị Thu', look: LOOK.thu, time: '02:17', card: ['name', 'Chữ ký của Thu. Vết bút hằn sang cả trang sau.'], line: 'Dòng mới là chị viết đấy. Có người gửi cả cái bóng vào kho. Em đuổi họ đi thì ai trả lại cho họ?', ch: [{ t: 'Sao chị biết ạ?', r: 'Thu bước vào dưới đèn. Trên tường vẫn chỉ có bóng của bạn.' }, { t: 'Em tin chị.', r: '“Em cứ soi chữ đi.” Thu cười. “Nhất là những dòng có tên chị.”' }] }]
    },
    {
      title: 'Mặt sau tờ phiếu', date: 21, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 20, 21],
      intro: ['Kim phút lùi một nấc. Ngoài cửa, một người vừa đi khỏi bỗng bước giật lùi về quầy.', 'Tờ phiếu được đẩy vào, mặt trắng ngửa lên. Chữ ở mặt kia hằn qua giấy.'],
      twist(c, date) {
        if (c.sol === 'bell' || c.red || c.pay || date - c.tk.date > 7) return;
        const off = ['no', 'name', 'item'].some(k => c.tk[k] !== c.bk[k]);
        c.sol = off ? 'give' : 'refuse'; c.why = off ? 'Phiếu lệch sổ. Theo dòng 20, phải trả đúng món ghi trong sổ.' : 'Phiếu khớp sổ. Đêm nay, dòng 20 yêu cầu từ chối.';
      },
      q: [{ type: 'talk', who: '{ten}', look: LOOK.an, time: '02:17', card: ['letter', 'Một tờ đơn xin việc. Ảnh thẻ của bạn dán ở góc trên.'], line: 'Tôi đến xin việc. Ngoài cột đèn ghi thiếu một người trực đêm.', ch: [{ t: 'Đừng nhận. Về đi.', r: 'Người ấy bước lùi ra cửa. Cái bóng dưới chân bạn cũng bước lùi theo.' }, { t: 'Ghế đây. Ngồi đi.', r: 'Bạn nhường ghế. Người kia ngồi xuống, đưa tay chỉnh lại thẻ tên. Bạn cũng vừa làm thế.' }] }]
    },
    /* Đêm 13 đến 20: mỗi đêm một người cũ rời bến. Luật mới bắt nhìn người, cộng số, đếm khách, rồi đảo cả chuông lẫn dấu.
       nth là khách thứ mấy trong đêm, đếm từ 1. */
    {
      title: 'Dưới vành nón', date: 22, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 22, 23],
      intro: ['Sau quầy có thêm một cái móc. Nước từ vành nón nhỏ xuống thành vũng.', 'Có ai viết mấy chữ bằng phấn bên trong nón. Phải cúi xuống mới đọc được.'],
      twist(c, date, r) { const k = r(); if (k < .26) nonla(c); else if (k < .44) wear(c, 'scarf'); },
      q: [{ type: 'talk', who: 'Toản', look: { hair: 'short', hairc: '#1f1718', age: 38, cloth: 'uniform', color: 'olive', skin: 'c', jaw: 6 }, time: '02:17', card: ['mirror', 'Toản đặt gương nằm ngửa để nhìn cả hai bàn tay.'], line: 'Mười năm nay anh đếm tay người khác. Hôm nay mới dám đếm tay mình. Em xem hộ anh, có đúng năm không?', ch: [{ t: 'Đủ năm rồi. Anh về đi.', r: 'Toản nắm tay lại. Ra đến cổng, anh xoè cả năm ngón vẫy bạn.' }, { t: 'Đưa tay kia em xem nữa.', r: 'Toản rụt rè đưa nốt bàn tay giấu sau lưng. “Bên này cũng đủ à?”' }] }]
    },
    {
      title: 'Bốn phút một lần', date: 23, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 24, 25],
      intro: ['Cứ bốn phút lại có một tiếng sấm. Sau tiếng sấm là một tiếng ho khẽ.', 'Bạn đưa tay ra hứng mưa. Lòng bàn tay vẫn khô.'],
      twist(c, date, r) {
        const k = r(); // áo mưa phải nhận ra ngay: chỉ nó màu vàng, và không ai khác mặc áo có mũ
        c.look.cloth = k < .26 ? 'rain' : k < .42 ? 'aodai' : ['rain', 'hoodie'].includes(c.look.cloth) ? 'shirt' : c.look.cloth;
        if (c.look.cloth === 'rain') { c.look.color = 'mustard'; } else if (c.look.color === 'mustard') c.look.color = 'navy';
        if (c.look.cloth === 'rain' && c.sol !== 'bell') { c.sol = 'bell'; c.why = 'Áo mưa vàng giữa cơn mưa giả. Theo dòng 24, phải bấm chuông.'; }
      },
      q: [{ type: 'talk', who: 'Hậu', look: { hair: 'bob', hairc: '#2d2022', age: 26, cloth: 'hoodie', color: 'sky', skin: 'a', brow: 'sad' }, time: '02:17', card: ['tape', 'Trên nhãn băng, Hậu ghi “Mưa ở bến, 4 phút”.'], line: 'Mưa là em bật đấy. Hôm thu băng em bị ho, nghe ra không? Ông Lộc bảo cứ để mưa thì chẳng ai đòi về.', ch: [{ t: 'Tắt đi. Để mọi người về.', r: 'Tách. Mưa tắt. Trong khoảng im vừa đủ một nhịp, cả phòng chờ cùng thở ra.' }, { t: 'Cứ để mưa thêm một lát.', r: 'Hậu kéo khoá áo. “Thế em về trước nhé. Băng chạy hết một vòng thì tự quay lại.”' }] }]
    },
    {
      title: 'Sổ nợ', date: 24, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 26, 27],
      intro: ['Ai đó lấy phấn viết kín mặt quầy. Phép cộng nào cũng dừng ở 15.', 'Trong hộc bàn có một mẩu phấn và tờ phiếu lương gấp làm tư.'],
      twist(c) {
        const sum = [...c.tk.no].reduce((t, d) => t + +d, 0);
        if (c.sol === 'give' && sum > 15) { c.sol = 'refuse'; c.why = `Phiếu ${c.tk.no} có tổng các chữ số là ${sum}, vượt 15. Theo dòng 26, phải từ chối.`; }
      },
      q: [{ type: 'talk', who: 'Phát', look: { hair: 'part', hairc: '#1f1718', age: 29, cloth: 'shirt', color: 'cream', skin: 'b', brow: 'sad' }, time: '02:17', card: ['letter', 'Mười hai tờ biên lai. Tờ nào cũng có chữ ký của Lộc.'], line: 'Tiền cọc, tiền áo, tiền phạt đi muộn. Trừ hết từng ấy, anh còn được lĩnh đúng bằng hôm chưa đi làm.', ch: [{ t: 'Anh giữ biên lai không?', r: 'Phát vỗ túi áo. “Đủ mười hai tháng. Tối nay anh đi đòi.”' }, { t: 'Để em cộng lại cho.', r: 'Bạn cộng từ dưới lên. Vẫn tròn một năm lương. Phát kéo ghế ngồi. “Thế là anh không tính nhầm.”' }] }]
    },
    {
      title: 'Tiếng trong kho', date: 25, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 28, 29],
      intro: ['Bạn mở cửa kho. Tiếng người nói chuyện lập tức ngừng bặt.', 'Bạn khép cửa. Bốn giọng nói cùng thì thầm. “Đi chưa?”'],
      twist(c, date, r) {
        if (c.sol === 'give' && !LOUD.includes(c.tk.item) && r() < .2) c.tk.item = c.bk.item = LOUD[Math.floor(r() * LOUD.length)];
        if (c.sol === 'give' && LOUD.includes(c.tk.item)) { c.sol = 'refuse'; c.why = `${Art.ITEMS[c.tk.item][0]} thuộc bốn món ghi ở dòng 28. Phải giữ lại.`; }
      },
      q: [{ type: 'talk', who: 'Ông Kính', look: { hair: 'thin', hairc: '#b9b2a8', hairl: '#e3ddd2', age: 72, cloth: 'wool', color: 'brown', skin: 'b', acc: ['glasses'] }, time: '02:17', card: ['mirror', 'Một chiếc gương nhỏ. Ông Kính cứ tránh nhìn vào đó.'], line: 'Hồi trước hễ ai soi đèn là mắt ông sáng lên. Ông phải đeo kính cả lúc ngủ. Cháu xem giúp ông, còn sáng không?', ch: [{ t: 'Ông bỏ kính ra để cháu soi.', r: 'Đôi mắt nâu đục chớp lia lịa. “Chói quá, cháu ơi.” Ông Kính vừa dụi mắt vừa cười.' }, { t: 'Cháu tin ông.', r: 'Ông Kính gấp hai càng kính, đặt lên quầy. “Thế thì ông gửi lại cái này.”' }] }]
    },
    {
      title: 'Ngày gửi', date: 26, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 22, 30, 31],
      intro: ['Quầy nhận đồ gửi đóng cửa từ sáng. Chìa khoá vẫn nằm trong túi bạn.', 'Trong thùng có một xấp phiếu mới. Từ chiếc nón trên móc, nước nhỏ xuống đúng ô ngày gửi.'],
      twist(c, date, r) {
        const k = r(); if (k < .15) nonla(c); else if (k < .36 && date - c.tk.date <= 7) c.tk.date = c.bk.date = k < .27 ? date : date - 7;
        if (c.tk.date === date && c.sol !== 'bell') { c.sol = 'bell'; c.why = `Phiếu ghi ngày ${date}. Hôm nay quầy không nhận gửi đồ. Theo dòng 30, phải bấm chuông.`; }
      },
      q: [{ type: 'talk', who: 'Cô Diệp', look: { hair: 'bun', hairc: '#2d2022', age: 45, cloth: 'uniform', color: 'plum', skin: 'b', brow: 'sad' }, time: '02:17', card: ['name', 'Sợi dây đỏ vẫn nguyên vẹn. Nút thắt đã tuột ra.'], line: 'Cô tháo được cái thẻ đỏ rồi. Buồn cười thật. Mấy năm nay cứ tưởng phải có kéo.', ch: [{ t: 'Giờ cô đi đâu ạ?', r: '“Cô đi nộp đơn xin nghỉ.” Ra đến cửa, cô Diệp còn nhẩm lại câu ấy một lần.' }, { t: 'Cháu buộc lại giúp cô nhé?', r: 'Cô Diệp khép tay bạn lại. “Đừng. Sau này có ai đưa cháu sợi dây như thế, cháu cũng đừng cầm.”' }] }]
    },
    {
      title: 'Cứ ba người', date: 27, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 32, 33],
      intro: ['Đêm qua có chín lượt khách. Trong sổ chỉ có sáu cái tên.', 'Để khỏi quên, bạn đặt một que diêm lên bàn sau mỗi lượt. Cứ đến que thứ ba, nó lại tự cháy.'],
      twist(c, date, r, nth) { if (c.sol === 'give' && nth % 3 === 0) { c.sol = 'refuse'; c.why = `Đây là lượt thứ ${nth}. Dòng 32 dặn cứ ba lượt phải từ chối lượt thứ ba.`; } },
      q: [{ type: 'talk', who: 'Chị Thu', look: LOOK.thu, time: '02:17', card: ['clock', 'Kim phút chạm tới số 3 rồi giật lùi.'], line: 'Đến lượt thứ ba là chị đấy. Cứ bước qua cổng bến là chị lại thấy gáy người đứng cuối hàng.', ch: [{ t: 'Lần này chị cứ đi, để em đếm.', r: 'Bạn đếm đến ba. Rồi sáu. Rồi chín. Cả ba que diêm vẫn còn nguyên đầu đỏ.' }, { t: 'Để em tiễn chị ra cổng.', r: 'Hai người sóng vai dưới mái hiên. Trên tường chỉ có một cái bóng. Nó giơ tay chào cả hai.' }] }]
    },
    {
      title: 'Nét chữ cũ', date: 28, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 14, 16, 22, 34],
      intro: ['Mấy dòng cũ bỗng đậm như vừa được tô lại. Bạn nhận ra từng nét chữ, dù người viết đã về hết.', 'Dưới cùng có thêm một dòng. Không ai ký tên.'],
      twist(c, date, r) {
        const k = r(); if (k < .13) nonla(c); else if (k < .28 && c.sol !== 'bell') { c.tears = 1; c.look.mouth = 'sad'; }
        if (c.tears && c.sol !== 'bell') { c.sol = 'bell'; c.why = 'Khách đã rơi nước mắt. Theo dòng 14, phải bấm chuông.'; }
        if (c.sol === 'give' && r() < .4) c.tk.date = c.bk.date = date - Math.floor(r() * 4);
        if (c.sol === 'give' && date - c.tk.date > 3) { c.sol = 'refuse'; c.why = `Đã gửi ${date - c.tk.date} đêm. Dòng 16 chỉ cho giữ 3 đêm, nên phải từ chối.`; }
      },
      q: [{ type: 'talk', who: 'Bé Số 9', look: LOOK.be9, kid: 1, time: '02:17', line: 'Em đếm lại rồi. Mấy cô chú về đủ cả. Chỉ là… trong kho vẫn còn hai cái thẻ.', ch: [{ t: 'Thẻ của ai thế?', r: 'Con bé lật một thẻ lên. Số 9. Tấm còn lại, nó đẩy về phía bạn. Bốn số 0.' }, { t: 'Mai mình cùng về nhé?', r: '“Mai là ô cuối cùng rồi đấy. Hứa đi.” Ngón út con bé móc lấy ngón tay bạn. Ấm quá.' }] }]
    },
    {
      title: 'Ca cuối', date: 29, strike: 1, rules: ['p1', 'p2', 2, 5, 7, 8, 9, 35, 36],
      intro: ['Ô thứ hai mươi trên thẻ chấm công còn ướt mực. Có người đã chấm giờ về cho bạn.', 'Bạn với tay lấy con dấu. Đầu ngón tay chạm phải vành chuông.'],
      twist(c) {
        const was = c.sol; if (was === 'give') return;
        c.sol = was === 'bell' ? 'refuse' : 'bell'; c.why = `${c.why.split(':')[0].replace(/\.$/, '')}. Dòng 35 đổi cách xử lý. ${c.sol === 'bell' ? 'Lẽ ra phải từ chối, đêm nay hãy bấm chuông' : 'Lẽ ra phải bấm chuông, đêm nay hãy đóng dấu từ chối'}.`;
      },
      q: [{ type: 'talk', who: 'Quản lý Lộc', look: { hair: 'part', hairc: '#1c1718', age: 52, cloth: 'jacket', color: 'ink', skin: 'z', mouth: 'smile', jaw: 6 }, time: '02:17', card: ['letter', 'Đơn xin nghỉ việc. Ô dành cho người duyệt vẫn bỏ trống.'], line: 'Em làm tốt lắm. Đêm đầu em vào làm, tôi cũng cầm một tờ đơn như em. Tôi đợi hai mươi đêm mới có người ký cho mình.', ch: [{ t: 'Đóng dấu cho Lộc nghỉ việc.', r: 'Lộc đợi mực khô mới gấp đơn. Ông tháo thẻ quản lý, luồn xuống dưới ô kính. Lần đầu tiên bạn nhìn thấy nắng trên mặt quầy.' }, { t: 'Bấm chuông.', r: 'Tiếng chuông dứt. Trên ghế chỉ còn xấp đơn xin việc ướt sũng. Một bàn tay ấm luồn vào tay bạn. “Đủ hai đứa rồi. Về thôi.”' }] }]
    }
  ];

  const ENDINGS = {
    ve: { t: 'Được nhận về', d: 'Số phiếu 0000. Ở ô “Món đồ”, mẹ chỉ viết hai chữ “con tôi”. Bạn đóng dấu, đặt tờ phiếu vào tay mẹ rồi trèo qua quầy.\n\n“Con vẫn chưa có việc, mẹ ạ.”\n“Ừ. Về ăn cơm đã.”\n\nChuyến 02:17 vào bến. Lần này xe dừng lại.', hint: 'Trả đúng món đồ cho đúng người.' },
    lai: { t: 'Nhân viên chính thức', d: 'Mẹ đặt cặp lồng xuống. Bà đứng thêm một lát rồi hỏi bạn đường ra bến. Bà đã quên mất mình đến đây tìm ai.\n\nBạn ký hợp đồng. Trên tờ nội quy hiện thêm một dòng, nét bút hằn sâu đến rách giấy. Bạn nhận ra chữ mình.\n\n“Nếu mẹ đến, đừng từ chối.”', hint: 'Tuân thủ nội quy đến phút cuối.' },
    doi: { t: 'Đổi ca', d: '“Em trông quầy hộ một lát nhé.” Khoa gật đầu. Bạn vừa đeo thẻ cho cậu, cậu đã rút điện thoại ra khoe với mẹ.\n\nNgoài trời đã tạnh. Mẹ ôm bạn. Cửa cuốn sập xuống sau lưng.\n\nĐêm hôm sau, một người phụ nữ khác đến quầy. Bà tìm con trai, hai mươi mốt tuổi, mới đi làm hôm qua.', hint: 'Tìm một người ngồi thay ghế của bạn.' },
    dot: { t: 'Đốt nội quy', d: 'Những dòng giả bén lửa trước, cháy chẳng còn một hạt tro. Từng dòng chữ còn lại rời khỏi mặt giấy, bay về với người đã viết ra nó.\n\nCửa kho bật mở. Minh Nguyệt chạy ra đầu tiên. Theo sau là anh Toản, cô Diệp, ông Kính, Phát, Hậu.\n\nĐiện thoại vừa reo một hồi, bạn rút dây. Ngoài cửa, mẹ đếm đi đếm lại từng người. “Đông thế này, phải nấu thêm cơm rồi.”', hint: 'Gạch ít nhất ba quy tắc giả và nhớ ra tên của Bé Số 9.' }
  };

  const MEM = ['Mùi cơm cháy bếp nhà', 'Số điện thoại của mẹ', 'Tên con phố mình lớn lên', 'Khuôn mặt của bố', 'Tên của chính mình'];

  /* Cẩm nang: thông tin thật theo Bộ luật Lao động 2019 */
  const BOOK = [
    { t: 'Trước khi đến phỏng vấn', from: 'Tờ giấy trên cột đèn', b: ['Tin tuyển dụng không ghi tên công ty, mã số thuế hoặc địa chỉ rõ ràng là dấu hiệu cần dừng lại.', 'Tra mã số thuế và tên doanh nghiệp trên Cổng thông tin quốc gia về đăng ký doanh nghiệp trước khi đến.', 'Không đi phỏng vấn một mình ở nơi vắng, vào ban đêm. Gửi địa chỉ cho một người bạn tin tưởng.'], say: 'Anh/chị cho em xin tên đầy đủ của công ty, mã số thuế và địa chỉ phỏng vấn để em tìm hiểu trước được không ạ?' },
    { t: 'Khi nhà tuyển dụng hẹn “lương tính sau”', from: 'Cuộc gọi đầu tiên của ông Lộc', b: ['Lương thử việc do hai bên thoả thuận, nhưng ít nhất bằng 85% lương của công việc đó (Điều 26).', 'Trước khi nhận việc, hãy hỏi rõ lương thử việc, lương chính thức và ngày trả lương.', 'Xin xác nhận qua email hoặc tin nhắn để sau này có thể đối chiếu.'], say: 'Anh/chị xác nhận giúp em qua email mức lương thử việc, mức lương chính thức và ngày trả lương hằng tháng nhé. Em cảm ơn ạ.' },
    { t: 'Trước khi đặt bút ký', from: 'Những nét bút hằn sau tờ nội quy', b: ['Đọc kỹ nội quy và hợp đồng. Nếu lời hứa khi phỏng vấn khác với điều ghi trên giấy, hãy hỏi lại trước khi ký.', 'Chụp lại hoặc giữ một bản của mọi thứ bạn đã ký.', 'Bạn có quyền xin mang hợp đồng về đọc. Nơi ép ký ngay thường có lý do để ép.'], say: 'Em xin phép mang hợp đồng về đọc kỹ và phản hồi trong ngày mai ạ.' },
    { t: 'Khi nơi làm việc yêu cầu đặt cọc', from: 'Dòng số 8 của Phát', b: ['Người sử dụng lao động không được giữ bản chính giấy tờ tuỳ thân, văn bằng, chứng chỉ của bạn (Điều 17).', 'Cũng không được bắt bạn đặt cọc bằng tiền hay tài sản để được làm việc (Điều 17).', 'Phí đồng phục, phí đào tạo, phí giữ chỗ thu trước khi đi làm là dạng lừa đảo phổ biến.'], say: 'Theo Điều 17 Bộ luật Lao động, bên mình không được giữ bản gốc hay thu cọc ạ. Em xin gửi bản sao công chứng.' },
    { t: 'Đã đến ngày kết thúc thử việc', from: 'Lời trăn trối của người đi trước', b: ['Thử việc chỉ một lần cho một công việc: tối đa 60 ngày với việc cần trình độ từ cao đẳng, 30 ngày với việc cần trung cấp hoặc công nhân kỹ thuật, 6 ngày làm việc với việc khác (Điều 25). Riêng chức danh quản lý doanh nghiệp là 180 ngày.', 'Trong thời gian thử việc, bạn có quyền nghỉ mà không cần báo trước và không phải bồi thường (Điều 27).', 'Hết thử việc mà đạt, công ty phải ký hợp đồng lao động.'], say: 'Em đã hoàn thành thời gian thử việc theo thoả thuận. Anh/chị cho em xin kết quả và thời điểm ký hợp đồng chính thức được không ạ?' },
    { t: 'Sau những lần bị từ chối', from: 'Ngăn số 0', b: ['Một lá thư từ chối chỉ cho biết kết quả của một lần ứng tuyển. Bạn có thể ghi lại vị trí, ngày nộp, phản hồi và một điều muốn thử ở lần sau.', 'Thử kể với một người bạn tin tưởng. Nếu một lời mời khiến bạn băn khoăn, hãy nhờ họ đọc cùng.', 'Nếu nhiều ngày liền mất ngủ, bỏ bữa hoặc thấy tuyệt vọng, hãy tìm gặp bác sĩ hoặc chuyên gia tâm lý.'], say: 'Mẹ ơi, con vẫn đang tìm việc. Hôm nay hơi khó nói. Mẹ nghe con kể một lát nhé?' },
    { t: 'Khi bạn muốn từ chối lời mời', from: 'Người đến nhận', b: ['Bạn được phép từ chối một lời mời làm việc, kể cả khi đã thất nghiệp lâu.', 'Đã lỡ chuyển tiền cho nơi lừa đảo: lưu tin nhắn và biên lai, báo ngân hàng, trình báo công an nơi bạn ở.', 'Bị nợ lương hoặc giữ giấy tờ: hỏi công đoàn, hoặc cơ quan quản lý lao động ở địa phương.'], say: 'Em cảm ơn anh/chị đã dành thời gian trao đổi. Em đã cân nhắc kỹ và xin phép từ chối lời mời lần này ạ.' }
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
  const LINES = ['Tôi để quên trên chuyến cuối.', 'Đến lượt tôi rồi à?', 'Phiếu đây. Còn đồ chứ?', 'Lúc nhặt được, nó có ướt không?', 'Tôi cứ tưởng bỏ được rồi.', 'Cô bán vé chỉ tôi sang đây.', 'Còn đọc được tên tôi không?', 'Xe sắp chạy. Giúp tôi với.', 'Hôm qua ai trực ở đây nhỉ?', 'Lần này tôi sẽ giữ kỹ.', 'Loa vừa gọi tên tôi đấy.', 'May mà còn nguyên số phiếu.', 'Lần thứ ba mới thấy quầy mở.', 'Cứ từ từ. Tôi lỡ xe rồi.', 'Tôi còn kịp không?', 'Tôi chỉ mang theo mỗi thứ này.', 'Tôi nhận hộ… À, phiếu đây.', 'Ca trước dặn giữ tờ này.', 'Tôi tìm khắp bến rồi.', 'Lạ thật. Phiếu này ở đâu ra?'];
  const PAY = ['Tôi cọc từng này, đủ chưa?', 'Chỗ này đủ chưa? Cứ cầm đi rồi đưa đồ cho tôi.', 'Tiền nước đấy. Khỏi ghi sổ nhé?'];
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
    const o = { line: pick(LINES), sol: 'give', why: 'Phiếu khớp sổ. Món đồ còn hạn, có thể trả.', bk: {} };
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
