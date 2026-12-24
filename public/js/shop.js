/* Tạp hoá bến xe: tiêu tiền thưởng. Mỗi món mua một lần dùng mãi, trừ nhang đốt xong là hết.
   Đồ chỉ có tác dụng khi trực một mình, để hai máy trong ca đôi luôn tính giống nhau. */
const Shop = (() => {
  const LIST = [
    ['shoes', 'Giày vải', 'Đi nhanh hơn giữa kho và quầy', 30000],
    ['gloves', 'Găng len', 'Đưa nhầm đồ không bị trừ 8 giây', 30000],
    ['cell', 'Pin dự phòng', 'Bắt đầu mỗi ca với thêm 1 pin', 40000],
    ['watch', 'Đồng hồ cũ', 'Thêm 20 giây, trừ ca vô tận', 60000],
    ['charm', 'Bùa của mẹ', 'Thêm 1 ký ức đầu mỗi ca', 80000],
    ['cat', 'Mèo mun', 'Gầm gừ khi gặp quỷ đội lốt khách, mỗi ca một lần', 100000],
    ['incense', 'Nén nhang', 'Giữ lại 1 ký ức khi xử lý sai. Dùng một lần', 20000, 3]
  ].map(([id, name, use, price, max = 1]) => ({ id, name, use, price, max }));
  const ICON = {
    shoes: '<path d="M8 40V24h12q3 8 12 10l18 4q6 2 6 10v2H8Z" fill="#c9b48a"/><path d="M8 46h48v6H8Z" fill="#efe4c6"/><path d="M24 30l5-4M29 33l5-4M34 35l5-4" stroke="#7a3328" stroke-width="2.500"/>',
    gloves: '<path d="M18 54V34l-6-10q-2-5 3-6l8 9V12q0-4 4-4t4 4v-2q0-4 4-4t4 4v4q0-3 4-3t4 3v6q0-3 3-3t3 4v16q0 8-5 12v6Z" fill="#9d3b30"/><path d="M18 48h30v8H18Z" fill="#5f1f1a"/><path d="M31 12v14M39 14v12M47 20v8" stroke="#5f1f1a" stroke-width="2"/>',
    cell: '<rect x="20" y="14" width="24" height="42" rx="3" fill="#d0a04a"/><path d="M20 30h24v26H20Z" fill="#26231f"/><rect x="27" y="8" width="10" height="7" rx="1.500" fill="#cfc9ba"/><path d="M34 33l-7 10h6l-3 9 8-11h-6Z" fill="#ffd27d"/>',
    watch: '<circle cx="32" cy="36" r="20" fill="#b98a3e"/><circle cx="32" cy="36" r="15" fill="#efe4c6"/><path d="M32 26v10l7 5" fill="none" stroke="#2a1a14" stroke-width="3" stroke-linecap="round"/><path d="M28 10h8v7h-8Z" fill="#b98a3e"/><circle cx="32" cy="9" r="5" fill="none" stroke="#b98a3e" stroke-width="3"/>',
    charm: '<path d="M32 4v8" stroke="#d9b36a" stroke-width="3"/><path d="M18 12h28v36l-14 10-14-10Z" fill="#a52d22"/><path d="M22 16h20v30l-10 7-10-7Z" fill="none" stroke="#e8c06a" stroke-width="2"/><path d="M32 22v20M25 28h14M27 36h10" stroke="#e8c06a" stroke-width="3"/>',
    cat: '<path d="M14 56q-4-26 6-32l-2-14 10 7h8l10-7-2 14q10 6 6 32Z" fill="#17181a" stroke="#8d8a80" stroke-width="1.500"/><path d="M22 28q5-4 8 1-4 4-8-1ZM42 28q-5-4-8 1 4 4 8-1Z" fill="#f0c94a"/><path d="M26 27v4M38 27v4" stroke="#17181a" stroke-width="2"/><path d="M30 35h4l-2 2Z" fill="#a55"/>',
    incense: '<path d="M16 44h32l-4 14H20Z" fill="#8a4a2c"/><path d="M14 41h36v5H14Z" fill="#b5673a"/><path d="M26 41l-3-26M32 41V11M38 41l3-26" stroke="#c98" stroke-width="2.500"/><g fill="#ff7a3c"><circle cx="23" cy="14" r="2.500"/><circle cx="32" cy="10" r="2.500"/><circle cx="41" cy="14" r="2.500"/></g>'
  };
  const icon = id => `<svg viewBox="0 0 64 64" aria-hidden="true">${ICON[id]}</svg>`;
  const left = (s, id) => (s.shop?.[id]?.[0] || 0) - (s.shop?.[id]?.[2] || 0);
  const has = id => left(Store.save, id) > 0;
  // Mua một món. Trả về false khi thiếu tiền hoặc đã đủ.
  function buy(id) {
    const x = LIST.find(x => x.id === id), s = Store.save;
    if (!x || left(s, id) >= x.max || Store.purse(s) < x.price) return false;
    Store.commit(s => { const [n, paid, used] = s.shop?.[id] || [0, 0, 0]; s.earned = Math.max(s.earned || 0, s.wallet || 0); s.shop = { ...s.shop, [id]: [n + 1, paid + x.price, used] }; s.wallet = Store.purse(s); });
    return true;
  }
  function spend(id) { if (!has(id)) return false; Store.commit(s => { s.shop[id][2]++; }); return true; }
  return { LIST, icon, left, has, buy, spend };
})();
