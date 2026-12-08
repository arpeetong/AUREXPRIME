/* Aurex Prime: order verification + automatic confirmation.
   Orders are checked when they are placed. If they pass, they are confirmed automatically
   30 minutes after they were placed, as long as the shop is open (6:00 AM to 10:00 PM, the visitor's local time).
   If the 30 minutes end while the shop is closed, the order waits and is confirmed once 6:00 AM arrives.
   An admin can still confirm any pending order by hand at any time.
   Cancellation window: the customer can request a cancellation for 30 minutes after placing the order.
   That is exactly when the order is confirmed automatically. From then on the order is being processed:
   it is sent Out for Delivery automatically and can no longer be cancelled.
   Delivered: 1 day after dispatch the order moves to Delivered History automatically (the admin can also mark it delivered by hand).
   After delivery the customer can rate the order, and ask for a refund / return (7 days) or a warranty claim (1 year).   */
(function () {
  const OPEN_HOUR = 6, CLOSE_HOUR = 22;            // 6:00 AM to 10:00 PM
  const AUTO_CONFIRM_MS = 30 * 60 * 1000;           // automatic confirmation happens 30 minutes after the order is placed
  const GLOBAL_KEY = 'all_platform_orders';
  const USER_PREFIX = 'userOrders_';

  const read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  const isOpen = (d) => { const h = (d || new Date()).getHours(); return h >= OPEN_HOUR && h < CLOSE_HOUR; };
  const hoursText = () => '6:00 AM \u2013 10:00 PM';
  const VERIFYING_TXT = 'To Ship (Verifying \u2013 auto-confirms 30 min after order)';
  const WAITING_TXT = 'To Ship (Pending \u2013 auto-confirms at 6:00 AM)';

  /* when the order was placed (ms), or null. Orders saved before this rule have no placedAt, so their 30 minutes start the first time they are checked. */
  const placedTime = o => { const t = o && o.placedAt ? Date.parse(o.placedAt) : NaN; return isNaN(t) ? null : t; };
  /* ms until the 30-minute automatic confirmation is due (0 = due now) */
  function confirmMsLeft(o, now) {
    const t = placedTime(o);
    if (t === null) return AUTO_CONFIRM_MS;
    return Math.max(0, t + AUTO_CONFIRM_MS - (now || Date.now()));
  }

  const stat = o => String((o && o.status) || '').toLowerCase().trim();
  const isCancelled = o => !!(o && (o.cancellationRequest || /cancel/.test(stat(o)) || /cancel/i.test(o.statusText || '')));
  const isConfirmed = o => !!(o && (o.confirmedBySeller === true || /confirmed/i.test(o.statusText || '')));
  /* pending = still waiting to be verified/confirmed */
  const isPending = o => !!o && !isCancelled(o) && !isConfirmed(o) && ['', 'pending', 'pending review', 'toship'].includes(stat(o));

  /* Verification: returns {ok, reasons[]} */
  function verifyOrder(o) {
    const why = [];
    const s = (o && o.shippingInfo) || {};
    if (!o || !o.id) why.push('missing order ID');
    if (!Array.isArray(o && o.items) || !o.items.length) why.push('no items');
    else if (o.items.some(i => !(Number(i.qty) > 0) || !(Number(i.price) >= 0))) why.push('invalid item quantity or price');
    if (!s.fullName || !String(s.fullName).trim()) why.push('missing customer name');
    if (!/^\S+@\S+\.\S+$/.test(s.gmail || '')) why.push('invalid email');
    if (!/^(09|\+639)\d{9}$/.test(String(s.phone || '').replace(/[\s-]/g, ''))) why.push('invalid PH mobile number');
    if (!s.address || String(s.address).replace(/[,\s]/g, '').length < 8) why.push('incomplete address');
    return { ok: why.length === 0, reasons: why };
  }

  function confirm(o, by) {
    const auto = by === 'auto';
    o.status = 'toship';
    o.statusText = auto ? 'To Ship (Auto-Confirmed)' : 'To Ship (Confirmed by Admin)';
    o.badgeClass = 'badge-toship';
    o.confirmedBySeller = true;
    o.confirmedBy = auto ? 'auto' : 'admin';
    o.confirmedAt = new Date().toISOString();
    o.eta = '1-2 Days';
    delete o.needsReview; delete o.reviewReason;
    if (Array.isArray(o.timeline)) {
      if (o.timeline[1]) {
        o.timeline[1].done = true;
        o.timeline[1].time = new Date().toLocaleString();
        o.timeline[1].desc = auto ? 'Order verified and confirmed automatically 30 minutes after it was placed.' : 'Approved & verified by Admin.';
      }
      if (o.timeline[2]) o.timeline[2].desc = 'Will be dispatched for delivery.';
    }
    return o;
  }

  /* ---------- 30-minute cancellation window + automatic processing ---------- */
  const CANCEL_WINDOW_MS = 30 * 60 * 1000;          // the customer can cancel for 30 minutes after placing the order
  const PROCESSING_MS = 0;                          // wait between confirmation and "Out for Delivery" (0 = sent out right away)

  const confirmedTime = o => { const t = o && o.confirmedAt ? Date.parse(o.confirmedAt) : NaN; return isNaN(t) ? null : t; };

  /* ms left in the 30-minute cancellation window (it starts when the order is placed), or null if the start time is unknown.
     Older orders saved without a placement time count their 30 minutes from when they were confirmed. */
  function cancelMsLeft(o, now) {
    if (!o) return null;
    const t = placedTime(o) !== null ? placedTime(o) : confirmedTime(o);
    if (t === null) return null;
    return Math.max(0, t + CANCEL_WINDOW_MS - (now || Date.now()));
  }

  function leftText(ms) {
    const m = Math.ceil(ms / 60000);
    return m <= 1 ? 'less than 1 minute' : m + ' minutes';
  }

  /* can the customer still ask to cancel this order? */
  function canRequestCancel(o, now) {
    if (!o || stat(o) !== 'toship') return false;
    if (o.cancellationRequest || o.cancellationDeclined || isCancelled(o)) return false;
    const left = cancelMsLeft(o, now);
    return left === null || left > 0;
  }

  /* confirmed, no cancellation request open, and the 30-minute window is over: the order is processed */
  function shouldDispatch(o, now) {
    if (!o || stat(o) !== 'toship' || !isConfirmed(o) || isCancelled(o)) return false;
    const left = cancelMsLeft(o, now);
    if (left === null || left > 0) return false;
    const c = confirmedTime(o);
    return c === null || (now || Date.now()) >= c + PROCESSING_MS;
  }

  function dispatch(o) {
    const nowIso = new Date().toISOString();
    o.status = 'toreceive';
    o.statusText = 'Out for Delivery';
    o.badgeClass = 'badge-toreceive';
    o.eta = 'Arriving within 1 day';
    o.dispatchedAt = nowIso;
    o.dispatchedBy = 'auto';
    o.adminNotified = false;                       // the admin page shows a pop-up for it once
    if (Array.isArray(o.timeline)) {
      if (o.timeline[1]) o.timeline[1].done = true;
      if (o.timeline[2]) {
        o.timeline[2].done = true;
        o.timeline[2].time = new Date().toLocaleString();
        o.timeline[2].desc = 'Order processed and sent out for delivery automatically after the 30-minute cancellation window.';
      }
    }
    return o;
  }

  /* ---------- Delivered (1 day after dispatch, or by hand) + after-sales windows ---------- */
  const DAY_MS = 24 * 60 * 60 * 1000;
  const DELIVER_AFTER_MS = 1 * DAY_MS;            // delivered automatically 1 day after dispatch
  const RETURN_WINDOW_MS = 7 * DAY_MS;            // refund / return: 7 days after delivery
  const WARRANTY_MS = 365 * DAY_MS;               // warranty claim: 1 year after delivery

  const dispatchedTime = o => { const t = o && o.dispatchedAt ? Date.parse(o.dispatchedAt) : NaN; return isNaN(t) ? null : t; };
  const deliveredTime = o => { const t = o && o.deliveredAt ? Date.parse(o.deliveredAt) : NaN; return isNaN(t) ? null : t; };

  function shouldDeliver(o, now) {
    if (!o || stat(o) !== 'toreceive' || isCancelled(o)) return false;
    const t = dispatchedTime(o);
    return t !== null && (now || Date.now()) >= t + DELIVER_AFTER_MS;
  }

  function deliver(o, by) {
    const admin = by === 'admin';
    const nowIso = new Date().toISOString();
    o.status = 'delivered';
    o.statusText = 'Delivered';
    o.badgeClass = 'badge-delivered';
    o.eta = 'Delivered';
    o.deliveredAt = nowIso;
    o.deliveredBy = admin ? 'admin' : 'auto';
    if (Array.isArray(o.timeline)) {
      if (o.timeline[2]) o.timeline[2].done = true;
      if (!o.timeline.some(t => t && t.title === 'Delivered')) {
        o.timeline.push({ title: 'Delivered', desc: admin ? 'Marked as delivered by Admin.' : 'Delivered automatically 1 day after dispatch.', time: new Date().toLocaleString(), done: true });
      }
    }
    return o;
  }

  /* refund / return (type "refund") or warranty (type "warranty"): is the claim window still open?  Returns {ok, left (ms)} */
  function claimWindow(o, type, now) {
    if (!o || stat(o) !== 'delivered') return { ok: false, left: 0 };
    const d = deliveredTime(o);
    if (d === null) return { ok: false, left: 0 };
    const left = d + (type === 'warranty' ? WARRANTY_MS : RETURN_WINDOW_MS) - (now || Date.now());
    return { ok: left > 0, left: Math.max(0, left) };
  }
  function daysText(ms) {
    const d = Math.ceil(ms / DAY_MS);
    return d + (d === 1 ? ' day' : ' days');
  }

  /* Status text for a brand-new order (used at checkout) */
  function stampNewOrder(o) {
    o.status = 'toship';
    o.confirmedBySeller = false;
    o.badgeClass = 'badge-toship';
    o.placedAt = new Date().toISOString();
    const v = verifyOrder(o);
    if (!v.ok) {
      o.needsReview = true; o.reviewReason = v.reasons.join('; ');
      o.statusText = 'To Ship (Needs Manual Review)';
    } else if (isOpen()) {
      o.statusText = VERIFYING_TXT;
    } else {
      o.statusText = WAITING_TXT;
    }
    return o;
  }

  function applyRules(o) {                 // returns true if the order object changed
    if (stat(o) === 'delivered' && deliveredTime(o) === null) { o.deliveredAt = new Date().toISOString(); return true; }   // older delivered order: start its claim windows now
    if (stat(o) === 'toreceive' && !isCancelled(o)) {          // out for delivery: becomes Delivered 1 day after dispatch
      if (dispatchedTime(o) === null) { o.dispatchedAt = new Date().toISOString(); return true; }   // older order: start its day now
      if (shouldDeliver(o)) { deliver(o, 'auto'); return true; }
      return false;
    }
    if (shouldDispatch(o)) { dispatch(o); return true; }
    if (!isPending(o)) return false;
    const v = verifyOrder(o);
    if (!v.ok) {
      const txt = 'To Ship (Needs Manual Review)', rs = v.reasons.join('; ');
      if (o.needsReview && o.statusText === txt && o.reviewReason === rs) return false;
      o.needsReview = true; o.reviewReason = rs; o.statusText = txt; return true;
    }
    let changed = false;
    if (placedTime(o) === null) { o.placedAt = new Date().toISOString(); changed = true; }   // older order: start its 30 minutes now
    if (confirmMsLeft(o) <= 0 && isOpen()) { confirm(o, 'auto'); if (shouldDispatch(o)) dispatch(o); return true; }   // 30 minutes are up: confirm, then process
    const txt = confirmMsLeft(o) <= 0 ? WAITING_TXT : (isOpen() ? VERIFYING_TXT : WAITING_TXT);
    if (o.statusText === txt && !o.needsReview) return changed;
    o.statusText = txt; delete o.needsReview; delete o.reviewReason; return true;
  }

  /* Check every stored order. Returns how many were auto-confirmed. */
  function autoConfirmPending() {
    let changed = false, confirmedNow = 0;
    const byId = {};
    const global = read(GLOBAL_KEY);
    global.forEach(o => { const was = isConfirmed(o); if (applyRules(o)) { changed = true; if (!was && isConfirmed(o)) confirmedNow++; } byId[o.id] = o; });
    if (changed) write(GLOBAL_KEY, global);

    const keys = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(USER_PREFIX) === 0) keys.push(k); }
    keys.forEach(k => {
      const list = read(k); let dirty = false;
      list.forEach((o, i) => {
        if (byId[o.id]) { if (JSON.stringify(o) !== JSON.stringify(byId[o.id])) { list[i] = byId[o.id]; dirty = true; } return; }
        const was = isConfirmed(o);
        if (applyRules(o)) { dirty = true; if (!was && isConfirmed(o)) confirmedNow++; }
      });
      if (dirty) write(k, list);
    });
    if (changed || confirmedNow) { try { window.dispatchEvent(new Event('aurex-orders-updated')); } catch (e) {} }
    return confirmedNow;
  }

  window.AurexOrders = { OPEN_HOUR, CLOSE_HOUR, AUTO_CONFIRM_MS, CANCEL_WINDOW_MS, PROCESSING_MS, confirmMsLeft, isOpen, hoursText, isPending, isConfirmed, verifyOrder, confirm, stampNewOrder, autoConfirmPending, canRequestCancel, cancelMsLeft, leftText, shouldDispatch, shouldDeliver, deliver, claimWindow, daysText, DELIVER_AFTER_MS, RETURN_WINDOW_MS, WARRANTY_MS };

  autoConfirmPending();
  setInterval(autoConfirmPending, 30000);   // re-check every 30 s while a page is open
  window.addEventListener('storage', e => { if (!e.key || e.key === GLOBAL_KEY) { /* another tab changed orders */ } });
})();
