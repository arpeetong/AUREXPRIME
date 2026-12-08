/* Aurex Prime: draws the Complete PC Builds section from window.AUREX_BUILDS (see builds-data.js).
   Cards keep the existing "Add to Cart" button class (.pcb-add-btn) so the cart code on the home page still works. */
(function () {
  const I = {
    cpu:     '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>',
    board:   '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="7" y="7" width="5" height="5"/><path d="M15 7h2M15 10h2M7 15h10M7 18h6"/>',
    ram:     '<rect x="2.5" y="8" width="19" height="8" rx="1.5"/><path d="M6 16v2M10 16v2M14 16v2M18 16v2M6 11h2M11 11h2M16 11h2"/>',
    storage: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="8" cy="15" r="1"/><path d="M12 15h5M8 9h8"/>',
    case:    '<rect x="6" y="3" width="12" height="18" rx="2"/><circle cx="12" cy="9" r="2.5"/><path d="M9 16h6"/>',
    cooling: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.5"/><path d="M12 10.5C12 6 14 5 15.5 5.5M13.5 12c4.5 0 5.5 2 5 3.5M12 13.5C12 18 10 19 8.5 18.5M10.5 12C6 12 5 10 5.5 8.5"/>',
    psu:     '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M13 8.5l-3 4h4l-3 4"/>',
    gpu:     '<rect x="2.5" y="7" width="19" height="10" rx="2"/><circle cx="9" cy="12" r="2.6"/><circle cx="16" cy="12" r="2.6"/><path d="M5 17v2"/>',
    bundle:  '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    shield:  '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
    p0:      '<rect x="3" y="8" width="18" height="9" rx="4.5"/><path d="M8 12.5h3M9.5 11v3M15.5 11.5h.01M17.5 13.5h.01"/>',
    p1:      '<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
    p2:      '<path d="M13 3L5 13.5h6L10 21l9-11.5h-6.5L13 3z"/>',
    p3:      '<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9 6.7 19.6l1-5.8L3.5 9.7l5.9-.9L12 3.5z"/>'
  };
  const svg = (k, cls) => '<svg class="' + (cls || 'bd-i') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const peso = n => '\u20B1' + Number(n).toLocaleString('en-PH');

  const ROWS = [
    ['cpu', 'CPU', 'cpu'], ['board', 'Motherboard', 'board'], ['ram', 'RAM', 'ram'], ['storage', 'Storage', 'storage'],
    ['case', 'Case', 'case'], ['cooling', 'Cooling', 'cooling'], ['psu', 'PSU', 'psu'], ['gpu', 'GPU', 'gpu'], ['bundle', 'Desk Setup', 'bundle']
  ];

  function art(b) {
    const fans = b.art === 'rgb3' ? [52, 104, 156] : b.art === 'rgb1' ? [104] : [];
    let s = '<svg viewBox="0 0 140 226" role="img" aria-label="' + esc(b.name) + ' system unit">' +
      '<rect class="a-case" x="18" y="8" width="104" height="204" rx="9"/><rect class="a-glass" x="28" y="18" width="84" height="184" rx="5"/>';
    if (!fans.length) s += [40, 54, 68].map(y => '<rect class="a-vent" x="38" y="' + y + '" width="64" height="4" rx="2"/>').join('') + '<rect class="a-board" x="46" y="100" width="48" height="60" rx="3"/>';
    fans.forEach(y => { s += '<circle class="a-fan" cx="70" cy="' + y + '" r="22"/><circle class="a-fan2" cx="70" cy="' + y + '" r="12"/><circle class="a-hub" cx="70" cy="' + y + '" r="4"/>'; });
    return s + '<circle class="a-led" cx="70" cy="208" r="2.5"/><rect class="a-case" x="30" y="212" width="14" height="8" rx="2"/><rect class="a-case" x="96" y="212" width="14" height="8" rx="2"/></svg>';
  }

  function card(b) {
    const rows = ROWS.filter(r => b.specs[r[2]]).map(r =>
      '<li>' + svg(r[0], 'bd-i bd-ico') + '<div><b>' + r[1] + '</b><span>' + esc(b.specs[r[2]]) + '</span></div></li>').join('');
    const perks = (b.perks || []).slice(0, 4).map((p, i) => '<li>' + svg('p' + i) + '<span>' + esc(p) + '</span></li>').join('');
    const save = b.srp && b.srp > b.price ? '<span class="bd-save">Save ' + peso(b.srp - b.price) + '</span>' : '';
    return '<article class="bd-card" style="--a:' + b.accent[0] + ';--b:' + b.accent[1] + '" data-build="' + esc(b.id) + '">' +
      '<div class="bd-top"><span class="bd-warranty">' + svg('shield') + esc(b.warranty || '1 Year Warranty') + '</span><span class="bd-brand">AUREX<em>PRIME</em></span></div>' +
      '<h3 class="bd-title"><span class="bd-name">' + esc(b.name) + '</span><span class="bd-kind">' + esc(b.kind) + '</span></h3>' +
      '<div class="bd-main">' +
        '<div class="bd-art"><img class="bd-photo" src="images/' + esc(b.name.toLowerCase()) + '.jpg" alt="' + esc(b.name) + ' PC" loading="lazy" onerror="this.remove()">' + art(b) + '</div>' +
        '<div class="bd-specs"><h4>System Specs</h4><ul>' + rows + '</ul></div>' +
      '</div>' +
      '<p class="bd-about">' + esc(b.about) + '</p>' +
      '<div class="bd-foot">' +
        '<div class="bd-price"><small>Cash Price</small><strong>' + peso(b.price) + '</strong>' +
          (b.srp ? '<span class="bd-srp">SRP <s>' + peso(b.srp) + '</s> ' + save + '</span>' : '') + '</div>' +
        '<div class="bd-free"><small>Freebies</small><span>\uD83C\uDF81 ' + esc(b.freebies) + '</span></div>' +
      '</div>' +
      '<div class="bd-tagline">' + esc(b.tagline) + '</div>' +
      '<ul class="bd-perks">' + perks + '</ul>' +
      '<button type="button" class="pcb-add-btn" data-id="' + esc(b.id) + '" data-name="Aurex ' + esc(b.name.charAt(0) + b.name.slice(1).toLowerCase()) + ' PC" data-price="' + b.price + '" data-variant="Complete Build">Add to Cart \u00B7 ' + peso(b.price) + '</button>' +
    '</article>';
  }

  function render() {
    const host = document.getElementById('pcbGrid');
    const list = window.AUREX_BUILDS;
    if (!host || !Array.isArray(list)) return;
    const groups = [];
    list.forEach(b => { let g = groups.find(x => x.name === b.group); if (!g) groups.push(g = { name: b.group, items: [] }); g.items.push(b); });
    host.innerHTML = groups.map(g => '<h3 class="pcb-group">' + esc(g.name) + '</h3><div class="pcb-grid">' + g.items.map(card).join('') + '</div>').join('');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
})();
