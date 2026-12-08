/* Aurex Prime: Support chat assistant. One script, loaded on every customer page.
   - Type a question in your own words or tap a quick reply
   - Looks up a customer's orders (by order ID, or "where is my order") when they are signed in
   - Recommends PC bundles by budget / use and shows full specs (reads builds-data.js)
   - Hands off to the team by email or phone when it can't help
   - Keeps the conversation while the customer moves between pages
   Edit the SHOP object and the TOPICS list below to change what the assistant says. */
(function () {
  if (window.__aurexChat) return;
  window.__aurexChat = true;

  const SHOP = {
    email: 'aurexprime@gmail.com', phone: '+63 912 345 6789', tel: '+639123456789', city: 'Quezon City, Philippines',
    open: 6, close: 22, shippingFee: 150, cancelMinutes: 30
  };
  const STORE = 'aurex_chat_v1';
  const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^/]*$/, '') : '';

  /* ---------- helpers ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = n => '\u20B1' + Number(n).toLocaleString('en-PH');
  const rd = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const ss = { get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  const isOpenNow = () => { const h = new Date().getHours(); return h >= SHOP.open && h < SHOP.close; };
  const user = () => { const u = (localStorage.getItem('aurex_logged_in_user') || localStorage.getItem('Aurex_logged_in_user') || '').trim(); return !u || u.toLowerCase() === 'guest' ? null : u; };
  const firstName = () => { const u = user(); if (!u) return ''; const p = rd('aurex_profile_' + u.toLowerCase(), {}); return String(p.fullName || u).trim().split(/\s+/)[0]; };
  const a = (href, text) => '<a href="' + esc(href) + '">' + esc(text) + '</a>';
  const ul = items => '<ul>' + items.map(i => '<li>' + i + '</li>').join('') + '</ul>';
  const builds = () => Array.isArray(window.AUREX_BUILDS) ? window.AUREX_BUILDS : [];
  const onHome = /(^|\/)(1\.html)?$/.test(location.pathname) || /1\.html$/.test(location.pathname);
  const buildsLink = (text) => a((onHome ? '' : 'index.html') + '#pc-builds', text || 'See all PC builds');

  /* the bundle list lives in builds-data.js; load it when this page doesn't already have it */
  if (!builds().length && BASE) { const s = document.createElement('script'); s.src = BASE + 'builds-data.js'; document.head.appendChild(s); }

  /* ---------- knowledge base ---------- */
  const TOPICS = {
    shipping: {
      chip: '\uD83D\uDCE6 Shipping & delivery', q: 'What are your shipping options and delivery times?',
      kw: ['ship*', 'deliver*', 'courier', 'ncr', 'metro manila', 'same day', 'province', 'padala', 'hatid'],
      html: () => '<p>We offer <b>same-day or 1\u20132 day delivery</b> after your order is confirmed.</p><p>Delivery is <b>NCR (Metro Manila) only</b>, for a flat fee of <b>' + peso(SHOP.shippingFee) + '</b>.</p>',
      next: ['tracking', 'payment', 'hours']
    },
    tracking: {
      chip: '\uD83D\uDD0D Track my order', q: 'How can I track my order after purchasing?',
      kw: ['track*', 'where is my', 'order status', 'my order*', 'parcel', 'package', 'order id', 'status'],
      html: () => ordersAnswer(), next: ['cancel', 'shipping', 'contact']
    },
    returns: {
      chip: '\uD83D\uDD04 Warranty & returns', q: 'Can I return or exchange a product if it is defective?',
      kw: ['return*', 'refund', 'exchange', 'defective', 'broken', 'damaged', 'warranty', 'rma', 'replace*', 'repair*', 'not working', 'dead on arrival', 'doa'],
      html: () => '<p>Yes. Every PC component and accessory has a <b>1-year manufacturer warranty</b>, and our complete PC builds include a <b>1-year warranty</b> too.</p><p>Defective items can be <b>returned or exchanged within 7 days of delivery</b>. Please keep the box and your order ID handy.</p>',
      next: ['contact', 'buildhelp', 'payment']
    },
    payment: {
      chip: '\uD83D\uDCB3 Payment methods', q: 'What payment methods do you accept?',
      kw: ['pay*', 'cod', 'cash on delivery', 'gcash', 'bank', 'bdo', 'bpi', 'card', 'credit', 'debit', 'e-wallet', 'ewallet', 'installment', 'bayad'],
      html: () => '<p>We accept:</p>' + ul(['Cash on Delivery (NCR orders)', 'GCash and other e-wallets', 'Bank transfer (BDO / BPI)', 'Major credit and debit cards']) + '<p>You choose at checkout.</p>',
      next: ['shipping', 'verify', 'builds']
    },
    builds: {
      chip: '\uD83D\uDDA5\uFE0F PC builds & prices', q: 'What PC builds do you sell?',
      kw: ['pc build*', 'build*', 'bundle*', 'complete pc', 'prebuilt', 'pre-built', 'gaming pc', 'office pc', 'desktop', 'package', 'freebie*', 'pcs', 'magkano', 'presyo', 'price*', 'recommend*', 'suggest*', 'budget'],
      html: () => buildsAnswer(), next: ['buildhelp', 'returns', 'payment']
    },
    buildhelp: {
      chip: '\uD83D\uDEE0\uFE0F PC build help', q: 'Do you offer technical support for PC builds?',
      kw: ['compatib*', 'assembl*', 'tech support', 'technical', 'will it fit', 'bottleneck', 'upgrade*', 'which cpu', 'which gpu', 'psu', 'power supply', 'advice', 'custom build'],
      html: () => '<p>Yes! Our tech team gives <b>free component compatibility checks</b> and PC assembly advice.</p><p>Message us on the ' + a('contact.html', 'Contact page') + ' or call <b>' + esc(SHOP.phone) + '</b>.</p>',
      next: ['builds', 'contact', 'returns']
    },
    cancel: {
      chip: '\u274C Cancel an order', q: 'Can I cancel my order?',
      kw: ['cancel*', 'cancel my order', 'cancel order', 'cancel an order', 'cancel the order', 'change my order', 'wrong order', 'mistake', 'ordered by mistake'],
      html: () => '<p>You can request a cancellation for <b>30 minutes after you place your order</b>, from ' + a('track.html', 'My Orders') + '.</p><p>After 30 minutes the order is <b>confirmed automatically and processed</b>, and it can no longer be cancelled.</p>',
      next: ['tracking', 'hours', 'contact']
    },
    verify: {
      chip: '\u2705 Verify my account', q: 'How do I verify my account?',
      kw: ['verif*', 'otp', 'code', 'activate', 'sms', 'confirm account', 'not receiving', "didn't receive", 'did not receive'],
      html: () => '<p>You need a <b>verified email and mobile number</b> to check out.</p>' + ul(['Open ' + a('profile.html#verify', 'My Account \u203A Verification'), 'Save your email and mobile number', 'Tap <b>Send code</b>, then enter the 6-digit code (it expires in 5 minutes)']) + '<p>No code? Wait for the 30-second timer and tap <b>Resend</b>, and check your spam folder. Never share a code with anyone, including people who say they are from Aurex Prime.</p>',
      next: ['account', 'contact', 'payment']
    },
    hours: {
      chip: '\uD83D\uDD52 Store hours', q: 'What are your store hours?',
      kw: ['hour*', 'open', 'close', 'schedule', 'operating', 'what time', 'business hours', 'auto confirm', 'confirm*'],
      html: () => '<p>Orders are confirmed automatically between <b>6:00 AM and 10:00 PM</b>. We are <b>' + (isOpenNow() ? 'open now' : 'closed right now') + '</b>.</p>' + (isOpenNow() ? '' : '<p>Orders placed now are confirmed automatically at 6:00 AM.</p>'),
      next: ['shipping', 'cancel', 'contact']
    },
    account: {
      chip: '\uD83D\uDC64 Account help', q: 'I need help with my account.',
      kw: ['password', 'log in', 'login', 'sign in', 'sign up', 'register', 'account', 'username', 'profile', 'forgot'],
      html: () => user()
        ? '<p>You are signed in as <b>@' + esc(user()) + '</b>. Manage your details, address and password in ' + a('profile.html', 'My Account') + '.</p>'
        : '<p>Use <b>Menu \u203A Sign in</b> on the home page, or create an account with <b>Sign up</b>. After signing up, verify your email and mobile number in My Account.</p>',
      next: ['verify', 'tracking', 'contact']
    },
    contact: {
      chip: '\uD83D\uDCAC Talk to a person', q: 'I want to talk to a person.',
      kw: ['human', 'agent', 'person', 'representative', 'staff', 'talk to', 'speak', 'someone', 'manager', 'complain*', 'contact', 'call', 'phone', 'email', 'message us'],
      html: () => handoffAnswer(), next: ['builds', 'shipping', 'returns']
    }
  };
  const ORDER_KEYS = ['shipping', 'cancel', 'tracking', 'returns', 'payment', 'builds', 'buildhelp', 'verify', 'hours', 'account', 'contact'];
  const MAIN_CHIPS = ['shipping', 'tracking', 'builds', 'returns', 'payment', 'contact'];

  /* ---------- dynamic answers ---------- */
  function buildSpecsHtml(b) {
    const S = b.specs, rows = [['CPU', S.cpu], ['Motherboard', S.board], ['RAM', S.ram], ['Storage', S.storage], ['Case', S.case], ['Cooling', S.cooling], ['PSU', S.psu], ['GPU', S.gpu], ['Desk setup', S.bundle]].filter(r => r[1]);
    return '<p><b>' + esc(b.name) + '</b> \u00B7 ' + esc(b.kind) + ' \u00B7 <b>' + peso(b.price) + '</b></p>' +
      ul(rows.map(r => '<b>' + r[0] + ':</b> ' + esc(r[1]))) +
      '<p>Includes: ' + esc(b.freebies) + '. ' + esc(b.warranty || '1 Year Warranty') + '.</p><p>' + buildsLink('Add it to your cart') + '</p>';
  }
  function buildsAnswer(budget, intent) {
    const all = builds();
    if (!all.length) return '<p>Our complete PC builds start at <b>\u20B122,900</b>. ' + buildsLink() + '</p>';
    let list = all.slice();
    if (intent === 'gaming') list = list.filter(b => /gaming|gamer|battle/i.test(b.kind));
    if (intent === 'office') list = list.filter(b => /office|basic|starter/i.test(b.kind));
    if (budget) {
      const fit = list.filter(b => b.price <= budget).sort((x, y) => y.price - x.price).slice(0, 3);
      if (fit.length) return '<p>Within <b>' + peso(budget) + '</b>, I\u2019d look at:</p>' + ul(fit.map(b => '<b>' + esc(b.name) + '</b> \u00B7 ' + peso(b.price) + '<br><small>' + esc(b.specs.cpu) + ' \u00B7 ' + esc(b.specs.gpu) + ' \u00B7 ' + esc(b.specs.ram) + '</small>')) + '<p>Tap a build below for its full specs.</p>';
      const cheapest = list.concat(all).sort((x, y) => x.price - y.price)[0];
      return '<p>Our lowest-priced build for that need is <b>' + esc(cheapest.name) + '</b> at <b>' + peso(cheapest.price) + '</b>, a bit above ' + peso(budget) + '. Tap it below for the specs.</p>';
    }
    return '<p>Our complete PC builds are assembled and tested, with a 1-year warranty:</p>' +
      ul(list.map(b => '<b>' + esc(b.name) + '</b> \u00B7 ' + esc(b.kind) + ' \u00B7 ' + peso(b.price))) + '<p>Tell me your <b>budget</b> or what you\u2019ll use it for, or tap a build for its full specs. Looking for single parts? Browse our ' + a('product.html', 'Products') + '.</p>';
  }
  function allOrders() {
    const u = user(); if (!u) return [];
    const key = u.toLowerCase();
    const mine = rd('userOrders_' + key, []);
    const global = rd('all_platform_orders', []).filter(o => o && o.userKey === key);
    const map = {}; mine.concat(global).forEach(o => { if (o && o.id) map[o.id] = o; });
    return Object.values(map);
  }
  function orderHtml(o) {
    const items = (o.items || []).map(i => (i.qty || 1) + '\u00D7 ' + esc(i.productName || i.name || 'Item')).join(', ');
    let extra = '';
    const start = Date.parse(o.placedAt || o.confirmedAt || '');
    if (!isNaN(start) && /toship/i.test(o.status || '') && !o.cancellationRequest) {
      const left = start + SHOP.cancelMinutes * 60000 - Date.now();
      extra = left > 0 ? '<br>You can still request a cancellation for about <b>' + Math.max(1, Math.ceil(left / 60000)) + ' min</b>.' : '<br>The 30-minute cancellation window has ended, so this order is being processed.';
    }
    return '<b>' + esc(o.id) + '</b>' + (o.date ? ' \u00B7 ' + esc(o.date) : '') + '<br>Status: <b>' + esc(o.statusText || o.status || 'Processing') + '</b>' + (o.eta ? '<br>ETA: ' + esc(o.eta) : '') + (items ? '<br>' + items : '') + extra;
  }
  function ordersAnswer(id) {
    if (!user()) return '<p>Sign in to see your orders. Use <b>Menu \u203A Sign in</b> on the home page, then ask me again.</p><p>You can also open ' + a('track.html', 'My Orders') + '.</p>';
    const list = allOrders();
    if (id) {
      const o = list.find(x => String(x.id).toUpperCase() === id.toUpperCase());
      return o ? '<p>Here\u2019s that order:</p><p>' + orderHtml(o) + '</p><p>' + a('track.html', 'Open full tracking') + '</p>'
               : '<p>I can\u2019t find <b>' + esc(id) + '</b> on your account. Check the ID in ' + a('track.html', 'My Orders') + ' or in your confirmation, or tap <b>Talk to a person</b>.</p>';
    }
    if (!list.length) return '<p>You have no orders yet. Browse our ' + a('product.html', 'products') + ' or ' + buildsLink('PC builds') + '.</p>';
    return '<p>Your latest orders:</p>' + ul(list.slice(0, 3).map(orderHtml)) + '<p>' + a('track.html', 'Open My Orders') + ' for live tracking. Or type an order ID like <b>AX-123456</b>.</p>';
  }
  let lastQuestion = '', lastOrderId = '';
  function handoffAnswer() {
    const body = ['Hi Aurex Prime team,', '', (lastQuestion ? 'My question: ' + lastQuestion : 'I need help with: '), '',
      user() ? 'Account: @' + user() : '', lastOrderId ? 'Order ID: ' + lastOrderId : '', '', 'Thank you!'].filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');
    const mail = 'mailto:' + SHOP.email + '?subject=' + encodeURIComponent('Support request' + (lastOrderId ? ' - ' + lastOrderId : '')) + '&body=' + encodeURIComponent(body);
    return '<p>Our team will gladly help. Pick the fastest way for you:</p>' +
      '<p class="ax-actions"><a class="ax-btn" href="' + esc(mail) + '">\u2709\uFE0F Email us</a><a class="ax-btn" href="tel:' + SHOP.tel + '">\uD83D\uDCDE Call ' + esc(SHOP.phone) + '</a><a class="ax-btn" href="' + (/contact\.html$/.test(location.pathname) ? '#' : 'contact.html') + '">\uD83D\uDCCB Contact page</a></p>' +
      '<p>' + (isOpenNow() ? 'We\u2019re open now (6 AM \u2013 10 PM).' : 'We\u2019re closed now. We\u2019ll reply after 6:00 AM.') + ' ' + esc(SHOP.city) + '.</p>';
  }

  /* ---------- understanding the message ---------- */
  const norm = s => s.toLowerCase().replace(/[^a-z0-9\u20B1.\s\-']/g, ' ').replace(/\s+/g, ' ').trim();
  const rx = k => new RegExp('\\b' + k.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\\\*$/, '').replace(/\*$/, '') + (k.endsWith('*') ? '' : '\\b'), 'i');
  const rxCache = {};
  const hit = (t, k) => (rxCache[k] || (rxCache[k] = rx(k))).test(t);
  function pickTopic(t) {
    let best = null, bestScore = 0;
    ORDER_KEYS.forEach(key => {
      let s = 0; TOPICS[key].kw.forEach(k => { if (hit(t, k)) s += k.indexOf(' ') > -1 ? 2 : 1; });
      if (s > bestScore) { best = key; bestScore = s; }
    });
    return bestScore > 0 ? best : null;
  }
  function parseBudget(raw) {
    const m = raw.toLowerCase().replace(/,/g, '').match(/(?:\u20B1|php|p|under|below|within|budget(?: is| of)?|around|less than|max)?\s*(\d+(?:\.\d+)?)\s*(k|thousand)?\b/);
    if (!m) return 0;
    let n = parseFloat(m[1]); if (m[2]) n *= 1000;
    return n >= 5000 ? n : 0;
  }
  const SMALL = {
    hi: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'kumusta', 'yo', 'hola'],
    thanks: ['thanks', 'thank you', 'salamat', 'thx', 'ty'],
    bye: ['bye', 'goodbye', 'see you', 'paalam']
  };

  /* ---------- UI ---------- */
  const css = `
  #ax-chat, #ax-chat * { box-sizing: border-box; }
  #ax-chat { --ax-bg:#0f172a; --ax-panel:#162038; --ax-text:#f1f5f9; --ax-muted:#94a3b8; --ax-line:#2a3856; --ax-accent:#00d2ff; --ax-accent2:#3a7bd5; --ax-user:#00b4d8; --ax-user-text:#04111a;
    position: fixed; right: 22px; bottom: 22px; z-index: 9990; font-family: inherit; color: var(--ax-text); }
  html[data-theme="light"] #ax-chat { --ax-bg:#ffffff; --ax-panel:#f1f5f9; --ax-text:#0f172a; --ax-muted:#64748b; --ax-line:#d5deea; --ax-user:#0891b2; --ax-user-text:#ffffff; }
  #ax-toggle { position: relative; width: 60px; height: 60px; border: 0; border-radius: 50%; cursor: pointer; display: grid; place-items: center; font-size: 1.6rem;
    background: linear-gradient(135deg, var(--ax-accent), var(--ax-accent2)); color: #06101f; box-shadow: 0 8px 22px rgba(0,210,255,.4); transition: transform .2s; }
  #ax-toggle:hover { transform: scale(1.07); }
  #ax-toggle:focus-visible, #ax-chat button:focus-visible, #ax-chat input:focus-visible, #ax-chat a:focus-visible { outline: 2px solid var(--ax-accent); outline-offset: 2px; }
  #ax-toggle .ax-dot { position: absolute; top: 4px; right: 4px; width: 14px; height: 14px; border-radius: 50%; background: #22c55e; border: 2px solid var(--ax-bg); }
  #ax-hint { position: absolute; right: 70px; bottom: 10px; width: max-content; max-width: 220px; padding: .55rem .8rem; border-radius: 14px 14px 4px 14px; font-size: .85rem; cursor: pointer;
    background: var(--ax-bg); color: var(--ax-text); border: 1px solid var(--ax-line); box-shadow: 0 8px 22px rgba(0,0,0,.3); animation: ax-in .3s ease; }
  #ax-panel { position: absolute; right: 0; bottom: 74px; width: 390px; max-width: calc(100vw - 28px); height: min(600px, calc(100vh - 120px)); display: flex; flex-direction: column; overflow: hidden;
    background: var(--ax-bg); border: 1px solid var(--ax-line); border-radius: 20px; box-shadow: 0 22px 50px rgba(0,0,0,.4);
    transform-origin: bottom right; transform: scale(.92); opacity: 0; visibility: hidden; transition: transform .22s, opacity .22s, visibility .22s; }
  #ax-panel.on { transform: scale(1); opacity: 1; visibility: visible; }
  .ax-head { display: flex; align-items: center; gap: .7rem; padding: .8rem 1rem; background: linear-gradient(135deg, rgba(0,210,255,.18), rgba(58,123,213,.18)); border-bottom: 1px solid var(--ax-line); }
  .ax-avatar { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-size: 1.15rem; background: linear-gradient(135deg, var(--ax-accent), var(--ax-accent2)); color: #06101f; flex: none; }
  .ax-head h4 { margin: 0; font-size: .98rem; font-weight: 700; color: var(--ax-text); line-height: 1.2; }
  .ax-status { display: flex; align-items: center; gap: .35rem; font-size: .76rem; color: var(--ax-muted); }
  .ax-status i { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; }
  .ax-status.off i { background: #f59e0b; }
  .ax-head .ax-sp { flex: 1; }
  .ax-icon { width: 32px; height: 32px; border-radius: 8px; border: 0; background: transparent; color: var(--ax-muted); cursor: pointer; font-size: 1.15rem; line-height: 1; }
  .ax-icon:hover { background: rgba(148,163,184,.18); color: var(--ax-text); }
  #ax-log { flex: 1; overflow-y: auto; padding: 1rem; display: flex; flex-direction: column; gap: .65rem; scroll-behavior: smooth; }
  .ax-row { display: flex; flex-direction: column; max-width: 88%; animation: ax-in .22s ease; }
  .ax-row.bot { align-self: flex-start; } .ax-row.user { align-self: flex-end; align-items: flex-end; }
  .ax-msg { padding: .6rem .85rem; border-radius: 16px; font-size: .9rem; line-height: 1.45; overflow-wrap: anywhere; }
  .ax-row.bot .ax-msg { background: var(--ax-panel); border: 1px solid var(--ax-line); border-bottom-left-radius: 4px; }
  .ax-row.user .ax-msg { background: var(--ax-user); color: var(--ax-user-text); border-bottom-right-radius: 4px; }
  .ax-msg p { margin: 0 0 .5rem; } .ax-msg p:last-child { margin-bottom: 0; }
  .ax-msg ul { margin: .25rem 0 .5rem; padding-left: 1.1rem; } .ax-msg li { margin: .2rem 0; }
  .ax-msg a { color: var(--ax-accent); text-decoration: underline; } html[data-theme="light"] .ax-msg a { color: #0369a1; }
  .ax-msg small { color: var(--ax-muted); }
  .ax-time { font-size: .68rem; color: var(--ax-muted); margin: .15rem .35rem 0; }
  .ax-actions { display: flex; flex-direction: column; gap: .4rem; }
  .ax-msg a.ax-btn { display: block; text-align: center; text-decoration: none; padding: .55rem .7rem; border-radius: 10px; font-weight: 600; background: linear-gradient(135deg, var(--ax-accent), var(--ax-accent2)); color: #06101f; }
  .ax-typing { display: inline-flex; gap: 4px; padding: .75rem .9rem; border-radius: 16px; border-bottom-left-radius: 4px; background: var(--ax-panel); border: 1px solid var(--ax-line); align-self: flex-start; }
  .ax-typing i { width: 7px; height: 7px; border-radius: 50%; background: var(--ax-muted); animation: ax-bounce 1s infinite; }
  .ax-typing i:nth-child(2) { animation-delay: .15s; } .ax-typing i:nth-child(3) { animation-delay: .3s; }
  .ax-chips { display: flex; flex-wrap: wrap; gap: .4rem; animation: ax-in .22s ease; }
  .ax-chip { border: 1px solid var(--ax-accent); background: transparent; color: var(--ax-text); border-radius: 999px; padding: .38rem .8rem; font-size: .8rem; cursor: pointer; font-family: inherit; transition: background .15s; }
  .ax-chip:hover { background: rgba(0,210,255,.16); }
  .ax-form { display: flex; gap: .5rem; padding: .7rem .8rem; border-top: 1px solid var(--ax-line); background: var(--ax-bg); }
  .ax-form input { flex: 1; min-width: 0; padding: .65rem .9rem; border-radius: 999px; border: 1px solid var(--ax-line); background: var(--ax-panel); color: var(--ax-text); font: inherit; font-size: .9rem; }
  .ax-form input::placeholder { color: var(--ax-muted); }
  .ax-form button { width: 42px; height: 42px; border: 0; border-radius: 50%; cursor: pointer; font-size: 1.1rem; background: linear-gradient(135deg, var(--ax-accent), var(--ax-accent2)); color: #06101f; }
  .ax-form button:disabled { opacity: .45; cursor: default; }
  .ax-foot { text-align: center; font-size: .68rem; color: var(--ax-muted); padding: 0 0 .5rem; background: var(--ax-bg); }
  @keyframes ax-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  @keyframes ax-bounce { 0%, 60%, 100% { transform: translateY(0); opacity: .5; } 30% { transform: translateY(-4px); opacity: 1; } }
  @media (max-width: 480px) { #ax-chat { right: 12px; bottom: 12px; } #ax-panel { position: fixed; right: 8px; left: 8px; bottom: 82px; width: auto; max-width: none; height: min(78vh, 640px); } #ax-hint { display: none; } }
  @media (prefers-reduced-motion: reduce) { #ax-chat *, #ax-panel { animation: none !important; transition: none !important; } }`;

  let hist = [], panel, log, input, sendBtn, toggle, chipsEl, typingEl, busy = false, misses = 0;
  const now = () => new Date().toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
  const save = () => ss.set(STORE, JSON.stringify({ h: hist.slice(-60), open: panel.classList.contains('on') }));
  const scroll = () => { log.scrollTop = log.scrollHeight; };

  function addRow(role, html, t, persist) {
    const row = document.createElement('div'); row.className = 'ax-row ' + role;
    const m = document.createElement('div'); m.className = 'ax-msg';
    if (role === 'user') m.textContent = html; else m.innerHTML = html;
    const tm = document.createElement('div'); tm.className = 'ax-time'; tm.textContent = t;
    row.append(m, tm); log.appendChild(row); scroll();
    if (persist !== false) { hist.push({ r: role, h: html, t }); save(); }
  }
  function clearChips() { if (chipsEl) { chipsEl.remove(); chipsEl = null; } }
  function showChips(items) {
    clearChips(); if (!items || !items.length) return;
    chipsEl = document.createElement('div'); chipsEl.className = 'ax-chips';
    items.forEach(it => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ax-chip'; b.textContent = it.label;
      b.addEventListener('click', () => ask(it.label, it.key)); chipsEl.appendChild(b);
    });
    log.appendChild(chipsEl); scroll();
  }
  const topicChips = keys => keys.map(k => ({ label: TOPICS[k].chip, key: k }));
  const buildChips = list => list.slice(0, 3).map(b => ({ label: b.name + ' specs', key: 'build:' + b.name.toLowerCase() }));

  function say(html, chips, delay) {
    busy = true; sendBtn.disabled = true;
    typingEl = document.createElement('div'); typingEl.className = 'ax-typing'; typingEl.innerHTML = '<i></i><i></i><i></i>';
    log.appendChild(typingEl); scroll();
    setTimeout(() => {
      typingEl.remove(); typingEl = null;
      addRow('bot', html, now());
      showChips(chips); busy = false; sendBtn.disabled = false;
    }, delay != null ? delay : Math.min(1000, 380 + html.length * 1.4));
  }

  function respond(text, key) {
    const t = norm(text);
    // 1. explicit chip / forced topic
    if (key && key.indexOf('build:') === 0) {
      const b = builds().find(x => x.name.toLowerCase() === key.slice(6));
      if (b) { misses = 0; return say(buildSpecsHtml(b), topicChips(['builds', 'payment', 'contact'])); }
    }
    if (key && TOPICS[key]) { misses = 0; return say(TOPICS[key].html(), topicChips(TOPICS[key].next)); }
    // 2. order ID
    const idm = text.match(/\bAX-?\s?(\d{6})\b/i);
    if (idm) { lastOrderId = 'AX-' + idm[1]; misses = 0; return say(ordersAnswer(lastOrderId), topicChips(['cancel', 'shipping', 'contact'])); }
    // 3. a specific build
    const b = builds().find(x => new RegExp('\\b' + x.name.toLowerCase() + '\\b').test(t));
    if (b) { misses = 0; return say(buildSpecsHtml(b), topicChips(['builds', 'payment', 'contact'])); }
    // 4. small talk
    if (SMALL.hi.some(w => hit(t, w)) && t.split(' ').length <= 4) { misses = 0; return say('<p>Hi' + (firstName() ? ' ' + esc(firstName()) : '') + '! \uD83D\uDC4B What can I help you with?</p>', topicChips(MAIN_CHIPS)); }
    if (SMALL.thanks.some(w => hit(t, w))) { misses = 0; return say('<p>You\u2019re welcome! Anything else I can help with?</p>', topicChips(['builds', 'tracking', 'contact'])); }
    if (SMALL.bye.some(w => hit(t, w))) { misses = 0; return say('<p>Thanks for visiting Aurex Prime. Have a great day! \uD83D\uDE80</p>', []); }
    // 5. build recommendation by budget / use
    const budget = parseBudget(text);
    const intent = /game|gaming|laro|fps|valorant|dota|cod|stream/i.test(t) ? 'gaming' : /office|school|study|class|work|document|wfh|student/i.test(t) ? 'office' : '';
    const topic = pickTopic(t);
    if ((budget && (topic === 'builds' || topic === null || /pc|build|computer|desktop|laptop/.test(t))) || (!topic && intent)) {
      misses = 0;
      const all = builds(), list = intent ? all.filter(x => intent === 'gaming' ? /gaming|gamer|battle/i.test(x.kind) : /office|basic|starter/i.test(x.kind)) : all;
      const fit = budget ? list.filter(x => x.price <= budget).sort((x, y) => y.price - x.price) : list;
      return say(buildsAnswer(budget, intent), buildChips(fit.length ? fit : all).concat(topicChips(['contact'])));
    }
    // 6. topic keywords
    if (topic) {
      misses = 0;
      const chips = topic === 'builds' ? buildChips(builds()).concat(topicChips(['buildhelp'])) : topicChips(TOPICS[topic].next);
      return say(TOPICS[topic].html(), chips);
    }
    // 7. no match
    misses++;
    const more = misses >= 2 ? '<p>I\u2019m still not sure. Let me connect you with our team.</p>' + handoffAnswer() : '<p>I\u2019m not sure I understood that. Try asking about <b>shipping</b>, <b>tracking an order</b>, <b>PC builds and prices</b>, <b>warranty</b> or <b>payment</b>, or tap an option below.</p>';
    say(more, misses >= 2 ? [] : topicChips(MAIN_CHIPS.concat([])));
  }

  function ask(text, key) {
    text = String(text || '').trim().slice(0, 300); if (!text || busy) return;
    clearChips(); addRow('user', text, now());
    if (!key) lastQuestion = text;
    respond(text, key);
  }

  function greet() {
    const n = firstName();
    say('<p>Hi' + (n ? ' ' + esc(n) : ' there') + '! \uD83D\uDC4B I\u2019m the Aurex Prime assistant.</p><p>Ask me about <b>orders</b>, <b>shipping</b>, <b>PC builds</b>, <b>warranty</b> or <b>payment</b>. Just type your question or tap an option.</p>', topicChips(MAIN_CHIPS), 450);
  }

  function setStatus() {
    const s = $('.ax-status', panel), on = isOpenNow();
    s.className = 'ax-status' + (on ? '' : ' off');
    s.innerHTML = '<i></i>' + (on ? 'Online \u00B7 replies instantly' : 'Store closed \u00B7 assistant still helps');
  }

  function open() {
    panel.classList.add('on'); toggle.setAttribute('aria-expanded', 'true'); toggle.setAttribute('aria-label', 'Close support chat');
    const dot = $('.ax-dot', toggle); if (dot) dot.remove(); const hint = $('#ax-hint'); if (hint) hint.remove();
    setStatus(); save();
    if (!hist.length && !busy) greet(); else if (!chipsEl && !busy) showChips(topicChips(MAIN_CHIPS));
    setTimeout(() => { input.focus(); scroll(); }, 60);
  }
  function close() { panel.classList.remove('on'); toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open support chat'); save(); toggle.focus(); }
  function reset() { hist = []; log.innerHTML = ''; chipsEl = null; misses = 0; lastQuestion = ''; lastOrderId = ''; save(); greet(); }

  function init() {
    const st = document.createElement('style'); st.id = 'ax-chat-css'; st.textContent = css; document.head.appendChild(st);
    const root = document.createElement('div'); root.id = 'ax-chat';
    root.innerHTML =
      '<div id="ax-panel" role="dialog" aria-label="Aurex Prime support chat" aria-modal="false">' +
        '<div class="ax-head"><div class="ax-avatar" aria-hidden="true">\uD83D\uDEE0\uFE0F</div><div><h4>Aurex Support</h4><div class="ax-status"></div></div><span class="ax-sp"></span>' +
          '<button type="button" class="ax-icon" id="ax-reset" title="Start over" aria-label="Start a new conversation">\u21BA</button>' +
          '<button type="button" class="ax-icon" id="ax-close" title="Close" aria-label="Close chat">\u00D7</button></div>' +
        '<div id="ax-log" role="log" aria-live="polite" aria-label="Chat messages"></div>' +
        '<form class="ax-form" id="ax-form" autocomplete="off"><input id="ax-input" type="text" maxlength="300" placeholder="Type your question\u2026" aria-label="Type your question"><button type="submit" id="ax-send" aria-label="Send">\u27A4</button></form>' +
        '<div class="ax-foot">Never share passwords or verification codes in chat.</div>' +
      '</div>' +
      '<button type="button" id="ax-toggle" aria-label="Open support chat" aria-expanded="false">\uD83D\uDCAC<span class="ax-dot"></span></button>';
    document.body.appendChild(root);
    panel = $('#ax-panel', root); log = $('#ax-log', root); input = $('#ax-input', root); sendBtn = $('#ax-send', root); toggle = $('#ax-toggle', root);

    toggle.addEventListener('click', () => panel.classList.contains('on') ? close() : open());
    $('#ax-close', root).addEventListener('click', close);
    $('#ax-reset', root).addEventListener('click', reset);
    $('#ax-form', root).addEventListener('submit', e => { e.preventDefault(); const v = input.value; input.value = ''; ask(v); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('on')) close(); });
    window.addEventListener('storage', () => { /* sign in/out in another tab: nothing to redraw until the next question */ });

    // restore the conversation from earlier pages
    let saved = null; try { saved = JSON.parse(ss.get(STORE) || 'null'); } catch (e) {}
    if (saved && Array.isArray(saved.h) && saved.h.length) { hist = saved.h; hist.forEach(m => addRow(m.r, m.h, m.t, false)); }
    if (saved && saved.open) { panel.classList.add('on'); toggle.setAttribute('aria-expanded', 'true'); const d = $('.ax-dot', toggle); if (d) d.remove(); setStatus(); showChips(topicChips(MAIN_CHIPS)); }
    else if (!hist.length && !ss.get(STORE + '_hint')) {
      ss.set(STORE + '_hint', '1');
      setTimeout(() => {
        if (panel.classList.contains('on')) return;
        const h = document.createElement('div'); h.id = 'ax-hint'; h.textContent = 'Need help with an order or a PC build? Ask me \uD83D\uDC4B'; h.addEventListener('click', open); root.appendChild(h);
        setTimeout(() => h.remove(), 9000);
      }, 6000);
    }
    window.AurexChat = { open, close, ask: t => { open(); ask(t); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
