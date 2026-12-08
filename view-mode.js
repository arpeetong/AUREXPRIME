/* Aurex Prime: choose how the site looks.  Load it FIRST in <head> of every page.
   Auto    = the site adapts to the screen (default).
   Phone   = on a computer, the page opens inside a phone-sized frame (phone-view.html) so you see the real phone layout.
   Desktop = the full desktop layout, even on a real phone (like "Desktop site" in a phone browser).
   The choice is remembered in localStorage (key: aurex_view). */
(function () {
  const KEY = 'aurex_view', MODES = ['auto', 'phone', 'desktop'];
  const read = () => { try { const v = localStorage.getItem(KEY); return MODES.indexOf(v) >= 0 ? v : 'auto'; } catch (e) { return 'auto'; } };
  const write = v => { try { localStorage.setItem(KEY, v); } catch (e) {} };
  const root = document.documentElement;
  const embedded = window.self !== window.top;
  let mode = read();
  root.setAttribute('data-view', mode);

  /* inside the phone frame: just tell the frame which page we are on, so it can follow along */
  if (embedded) {
    root.setAttribute('data-embedded', '1');
    const tell = () => { try { parent.postMessage({ aurexView: 'url', href: location.href, title: document.title }, '*'); } catch (e) {} };
    document.addEventListener('DOMContentLoaded', tell);
    window.addEventListener('load', tell);
    return;
  }

  /* Phone choice on a wide screen: open this same page inside the phone-sized frame (phone-view.html) */
  if (mode === 'phone' && window.innerWidth > 720 && !/phone-view\.html$/i.test(location.pathname)) {
    root.style.display = 'none';
    location.replace(new URL('phone-view.html', location.href).href + '?u=' + encodeURIComponent(location.href));
    return;
  }

  /* ---------- normal pages: the View switch ---------- */
  let viewportOriginal = null;
  function syncViewport() {              // "Desktop" on a real phone: lay the page out at desktop width
    const meta = document.querySelector('meta[name="viewport"]');
    if (!meta) return;
    if (viewportOriginal === null) viewportOriginal = meta.getAttribute('content') || 'width=device-width, initial-scale=1.0';
    meta.setAttribute('content', mode === 'desktop' ? 'width=1100' : viewportOriginal);
  }
  function syncPhoneCss() {              // the site-wide phone styles are switched off for "Desktop"
    const s = document.getElementById('aurex-phone-css');
    if (s) s.disabled = (mode === 'desktop');
  }
  window.AurexView = { get: () => mode, syncPhoneCss };

  document.addEventListener('DOMContentLoaded', function () {
    syncViewport(); syncPhoneCss();

    const style = document.createElement('style');
    style.textContent = `
      #viewSwitch { position:fixed; left:.75rem; bottom:.75rem; z-index:2147482000; font:600 .8rem/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
      #viewSwitchBtn { display:inline-flex; align-items:center; gap:.4rem; padding:.5rem .75rem; border-radius:999px; border:1px solid var(--border-color,#334155); background:var(--bg-card,#1e293b); color:var(--text-main,#f8fafc); cursor:pointer; box-shadow:0 4px 14px rgba(0,0,0,.35); font:inherit; }
      #viewSwitchBtn:hover { border-color:var(--accent,#00d2ff); }
      #viewSwitchMenu { position:absolute; left:0; bottom:calc(100% + .4rem); min-width:11.5rem; padding:.35rem; border-radius:12px; border:1px solid var(--border-color,#334155); background:var(--bg-card,#1e293b); box-shadow:0 10px 30px rgba(0,0,0,.45); display:none; }
      #viewSwitch.open #viewSwitchMenu { display:block; }
      #viewSwitchMenu button { display:flex; width:100%; align-items:center; justify-content:space-between; gap:.75rem; padding:.55rem .65rem; border:0; border-radius:8px; background:none; color:var(--text-main,#f8fafc); font:inherit; cursor:pointer; text-align:left; }
      #viewSwitchMenu button:hover { background:var(--bg-hover,#334155); }
      #viewSwitchMenu button small { font-weight:400; color:var(--text-muted,#94a3b8); }
      #viewSwitchMenu button.on { color:var(--accent,#00d2ff); }
      #viewSwitchMenu button.on::after { content:"\\2713"; }`;
    document.head.appendChild(style);

    const LABEL = { auto: 'Auto', phone: 'Phone', desktop: 'Desktop' };
    const box = document.createElement('div');
    box.id = 'viewSwitch';
    box.innerHTML = '<button type="button" id="viewSwitchBtn" aria-haspopup="true" aria-expanded="false" aria-label="Choose how the site looks: automatic, phone or desktop"><span aria-hidden="true">\uD83D\uDCF1</span><span id="viewSwitchLabel"></span></button>' +
      '<div id="viewSwitchMenu" role="menu">' +
      '<button type="button" role="menuitemradio" data-m="auto">Auto <small>fits your screen</small></button>' +
      '<button type="button" role="menuitemradio" data-m="phone">Phone <small>phone layout</small></button>' +
      '<button type="button" role="menuitemradio" data-m="desktop">Desktop <small>full layout</small></button></div>';
    document.body.appendChild(box);

    const btn = box.querySelector('#viewSwitchBtn');
    const paint = () => {
      box.querySelector('#viewSwitchLabel').textContent = 'View: ' + LABEL[mode];
      box.querySelectorAll('#viewSwitchMenu button').forEach(b => { const on = b.dataset.m === mode; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    };
    const close = () => { box.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', e => { e.stopPropagation(); const o = box.classList.toggle('open'); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); });
    document.addEventListener('click', e => { if (!box.contains(e.target)) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    box.querySelector('#viewSwitchMenu').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      mode = b.dataset.m; write(mode); close();
      if (mode === 'phone' && window.innerWidth > 720) { location.reload(); return; }   // the phone frame takes over on reload
      root.setAttribute('data-view', mode); syncViewport(); syncPhoneCss(); paint();
    });
    paint();
  });
})();
