/* Aurex Prime: shared site script (load it in <head> of every page).
   1. Light/dark theme: remembered in localStorage and applied on every page.
   (The Admin Login link now lives only inside the Menu button on the home page.) */
(function () {
  const KEY = 'aurex_theme';
  const read = () => { try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch (e) { return 'dark'; } };
  const write = t => { try { localStorage.setItem(KEY, t); } catch (e) {} };

  const apply = t => {
    if (t === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    const label = document.getElementById('switchLabel');
    if (label) label.textContent = t === 'light' ? '\u2600\uFE0F Light' : '\uD83C\uDF19 Dark';
  };
  apply(read());                       // runs in <head>, so there is no flash of the wrong theme

  // keep every open tab/page in sync when the theme is changed somewhere else
  window.addEventListener('storage', e => { if (e.key === KEY) apply(read()); });
  window.addEventListener('pageshow', () => apply(read()));

  document.addEventListener('DOMContentLoaded', function () {
    /* ---- styles: light palette for every variable name used across the site ---- */
    const style = document.createElement('style');
    style.id = 'aurex-theme-css';
    style.textContent = `
      html[data-theme="light"] {
        color-scheme: light;
        --bg-dark:#f8fafc; --bg-card:#ffffff; --bg-hover:#e2e8f0; --accent:#0284c7; --accent-hover:#0369a1;
        --text-main:#0f172a; --text-muted:#64748b; --border-color:#cbd5e1;
        --shadow:0 10px 25px -5px rgba(15,23,42,.08);
        --bg-color:#f1f5f9; --card-bg:#ffffff; --input-bg:#f1f5f9; --accent-blue:#0284c7;
        --bg:#f1f5f9; --panel:#ffffff; --raise:#f1f5f9; --line:#cbd5e1; --text:#0f172a; --muted:#64748b;
      }
      html[data-theme="light"] body { background-color:#f8fafc; color:#0f172a; }
      /* pages whose header / form fields use fixed dark colours */
      html[data-theme="light"] body > header, html[data-theme="light"] .navbar { background:rgba(255,255,255,.96); border-bottom:1px solid #cbd5e1; box-shadow:0 1px 8px rgba(15,23,42,.06); }
      html[data-theme="light"] body > header h2, html[data-theme="light"] body > header .brand, html[data-theme="light"] body > header .logo-text h2 { color:#0f172a; }
      html[data-theme="light"] body > header nav a, html[data-theme="light"] .navbar .nav-links a { color:#475569; }
      html[data-theme="light"] body > header nav a:hover, html[data-theme="light"] body > header nav a.active, html[data-theme="light"] body > header nav a[aria-current],
      html[data-theme="light"] .navbar .nav-links a:hover, html[data-theme="light"] .navbar .nav-links a.active { color:#0284c7; }
      html[data-theme="light"] input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="submit"]):not([type="button"]),
      html[data-theme="light"] textarea, html[data-theme="light"] select { background-color:#ffffff; color:#0f172a; border-color:#cbd5e1; }
      html[data-theme="light"] input::placeholder, html[data-theme="light"] textarea::placeholder { color:#94a3b8; }
      .theme-switch { display:inline-flex; align-items:center; gap:.5rem; padding:.4rem .7rem; margin:0 .5rem; border:1px solid var(--border-color,var(--line,#334155)); border-radius:999px; background:var(--bg-card,var(--panel,#1e293b)); color:var(--text-main,var(--text,#f8fafc)); font:600 .8rem/1 inherit; cursor:pointer; white-space:nowrap; transition:border-color .2s; }
      .theme-switch:hover { border-color:var(--accent,#00d2ff); }
      .theme-switch:focus-visible { outline:2px solid var(--accent,#00d2ff); outline-offset:2px; }
      .switch-track { width:36px; height:20px; background:var(--border-color,var(--line,#475569)); border-radius:20px; position:relative; transition:background-color .3s; }
      .switch-thumb { width:16px; height:16px; background:var(--text-main,var(--text,#f8fafc)); border-radius:50%; position:absolute; top:2px; left:2px; transition:transform .3s; }
      html[data-theme="light"] .switch-track { background:var(--accent); }
      html[data-theme="light"] .switch-thumb { transform:translateX(16px); }
      .theme-switch.floating { position:fixed; right:1rem; bottom:1rem; z-index:2147483000; margin:0; box-shadow:0 4px 14px rgba(0,0,0,.35); }
      @media (prefers-reduced-motion: reduce) { .switch-thumb, .switch-track { transition:none; } }`;
    document.head.appendChild(style);

    /* ---- phones: keep every page inside the screen width (its own <style> so view-mode.js can switch it off for "Desktop") ---- */
    const phoneStyle = document.createElement('style');
    phoneStyle.id = 'aurex-phone-css';
    phoneStyle.media = '(max-width: 720px)';
    phoneStyle.textContent = `
        html, body { max-width:100%; overflow-x:hidden; }
        header .header-container, header .bar, header.navbar { flex-wrap:wrap; row-gap:.5rem; column-gap:.75rem; padding-left:1rem !important; padding-right:1rem !important; }
        header nav { order:3; width:100%; overflow-x:auto; -webkit-overflow-scrolling:touch; }
        header nav ul { flex-wrap:nowrap; gap:1rem; white-space:nowrap; padding-bottom:.25rem; }
        .theme-switch { margin:0 0 0 auto; padding:.35rem .6rem; }
        .theme-switch #switchLabel { display:none; }
        img, video, canvas, svg { max-width:100%; }
        table { max-width:100%; }
        .tracking-modal { padding:1rem !important; max-height:92vh; }
        .tracking-modal-overlay { padding:.5rem; }`;
    document.head.appendChild(phoneStyle);
    if (window.AurexView) window.AurexView.syncPhoneCss();

    /* ---- the theme switch itself ---- */
    if (!document.getElementById('themeToggleBtn')) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.id = 'themeToggleBtn'; btn.className = 'theme-switch';
      btn.setAttribute('aria-label', 'Switch between dark and light mode');
      btn.innerHTML = '<span id="switchLabel"></span><span class="switch-track"><span class="switch-thumb"></span></span>';

      const bar = document.querySelector('header .header-container') || document.querySelector('header .bar') ||
                  document.querySelector('header.navbar') || document.querySelector('body > header');
      if (bar) {
        const cart = bar.querySelector('.cart-btn');
        if (cart && cart.parentNode === bar) bar.insertBefore(btn, cart); else bar.appendChild(btn);
      } else {
        btn.classList.add('floating');
        document.body.appendChild(btn);
      }
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        write(next);
        apply(next);
      });
    }
    apply(read());
  });
})();
