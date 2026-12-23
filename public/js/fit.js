/* Khung nhìn trên iPhone, iPad.
   Chrome (đo trên bản 159) nằm ngang thì tự bóp khung web còn 750x260 trên màn 844x390, hở mép xám; trang không vẽ ra ngoài
   được. Thanh nút của nó còn đè lên mép phải nên chừa chỗ ở đó. Muốn đầy màn thì mở từ biểu tượng ngoài màn hình chính. */
window.Fit = (() => {
  const root = document.documentElement, meta = document.querySelector('meta[name=viewport]'), ua = navigator.userAgent;
  const phone = /iP(hone|od)/.test(ua), ios = phone || /iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, chrome = /CriOS/.test(ua);
  const COVER = meta.content, BAR = 68;
  const fit = { w: innerWidth, h: innerHeight, right: 0 };
  function measure() { // bàn phím ảo chỉ che chiều cao nên không đo chiều cao theo phần nhìn thấy
    const v = window.visualViewport, plain = v && Math.abs(v.scale - 1) < .02, long = Math.max(screen.width, screen.height);
    fit.w = plain ? Math.min(innerWidth, Math.round(v.width)) : innerWidth; fit.h = innerHeight;
    if (fit.w < innerWidth - 1) root.style.setProperty('--W', fit.w + 'px'); else root.style.removeProperty('--W');
    fit.right = chrome && phone && innerWidth > innerHeight ? Math.max(0, Math.round((innerWidth - long) / 2) + BAR + 4) : 0;
    if (fit.right) { root.style.setProperty('--safeR', fit.right + 'px'); root.style.setProperty('--safeB', 'min(21px,env(safe-area-inset-bottom,0px))'); }
    else { root.style.removeProperty('--safeR'); root.style.removeProperty('--safeB'); }
  }
  function again() {
    meta.content = COVER.replace(', viewport-fit=cover', ''); requestAnimationFrame(() => requestAnimationFrame(() => { meta.content = COVER; }));
    if (scrollX || scrollY) scrollTo(0, 0); setTimeout(measure, 120);
  }
  let wait = [], wide = innerWidth > innerHeight;
  function soon() { wait.forEach(clearTimeout); wait = [150, 700].map(t => setTimeout(again, t)); }
  addEventListener('resize', () => { measure(); const w = innerWidth > innerHeight; if (ios && w !== wide && !document.activeElement?.matches?.('input,textarea')) soon(); wide = w; });
  if (ios) { addEventListener('orientationchange', soon); addEventListener('pageshow', e => { if (e.persisted) soon(); }); }
  window.visualViewport?.addEventListener('resize', measure); measure();
  if (/[?&]do\b/.test(location.search)) addEventListener('DOMContentLoaded', () => { // ?do: hiện số đo để tìm lỗi trên máy thật
    const p = document.createElement('pre'); p.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:99;margin:0;padding:6px 10px;background:#000c;color:#fff;font:12px/1.4 monospace;pointer-events:none;padding-left:max(10px,env(safe-area-inset-left))'; document.body.append(p);
    const q = document.createElement('i'); q.style.cssText = 'position:fixed;visibility:hidden;height:100lvh;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);box-sizing:content-box'; document.body.append(q);
    setInterval(() => { const c = getComputedStyle(q), v = visualViewport; p.textContent = `trang ${innerWidth}x${innerHeight}  thấy ${Math.round(v.width)}x${Math.round(v.height)}  ngoài ${outerWidth}x${outerHeight}\nmáy ${screen.width}x${screen.height}  lvh ${c.height}  cuộn ${scrollX},${scrollY}\nviền ${c.padding}  phải ${fit.right}\n${(ua.match(/CriOS\/[\d.]+|Version\/[\d.]+/) || [''])[0]}  ${(ua.match(/OS [\d_]+/) || [''])[0]}`; }, 400);
  });
  return fit;
})();
