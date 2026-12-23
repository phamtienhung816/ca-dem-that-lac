/* Khung nhìn trên iPhone, iPad. Xoay ngang xong trình duyệt hay giữ kích thước cũ: hở mép xám, cắt mất mép phải.
   Thẻ viewport được viết lại sau mỗi lần xoay để trình duyệt đo lại trang. Chrome tự chừa tai thỏ nên không xin tràn viền. */
window.Fit = (() => {
  const root = document.documentElement, meta = document.querySelector('meta[name=viewport]'), ua = navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  const BASE = 'width=device-width, initial-scale=1', CONTENT = /CriOS/.test(ua) ? BASE : BASE + ', viewport-fit=cover';
  const fit = { w: innerWidth, h: innerHeight };
  if (CONTENT !== meta.content) meta.content = CONTENT;
  function measure() { // phần thật sự nhìn thấy có thể hẹp hơn khung trang; bàn phím ảo chỉ che chiều cao nên bỏ qua chiều cao
    const v = window.visualViewport, plain = v && Math.abs(v.scale - 1) < .02;
    fit.w = plain ? Math.min(innerWidth, Math.round(v.width)) : innerWidth; fit.h = innerHeight;
    if (fit.w < innerWidth - 1) root.style.setProperty('--W', fit.w + 'px'); else root.style.removeProperty('--W');
  }
  function again() {
    meta.content = BASE + ', minimum-scale=1';
    requestAnimationFrame(() => requestAnimationFrame(() => { meta.content = CONTENT; if (scrollX || scrollY) scrollTo(0, 0); measure(); }));
  }
  let wait = [], wide = innerWidth > innerHeight;
  function turned() { wait.forEach(clearTimeout); wait = [150, 700].map(t => setTimeout(again, t)); }
  addEventListener('resize', () => { measure(); const w = innerWidth > innerHeight; if (ios && w !== wide && !document.activeElement?.matches?.('input,textarea')) turned(); wide = w; });
  if (ios) { addEventListener('orientationchange', turned); addEventListener('pageshow', e => { if (e.persisted) turned(); }); }
  window.visualViewport?.addEventListener('resize', measure); measure();
  return fit;
})();
