/* Render helpers shared by every page. All dynamic text goes through esc(). */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const $ = (s, root = document) => root.querySelector(s);
const params = new URLSearchParams(location.search);

/* Icons (same shapes as assets/icons.svg, inlined so file:// works everywhere) */
const svg = (d, size = 20, extra = '') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
const ICON = {
  down: (s = 18) => svg('<path d="m6 9 6 6 6-6"/>', s),
  up: (s = 18) => svg('<path d="m6 15 6-6 6 6"/>', s),
  right: (s = 18) => svg('<path d="m9 6 6 6-6 6"/>', s),
  left: (s = 14) => svg('<path d="m15 6-6 6 6 6"/>', s),
  sliders: (s = 20) => svg('<path d="M3 6h18M6 12h12M10 18h4"/>', s, 'stroke-width="1.75"'),
  trash: (s = 22) => svg('<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>', s, 'stroke-width="1.75"'),
  search: (s = 20) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s, 'stroke-width="1.75"'),
  plus: (s = 18) => svg('<path d="M12 5v14M5 12h14"/>', s, 'stroke-width="1.75"'),
  minus: (s = 18) => svg('<path d="M5 12h14"/>', s, 'stroke-width="1.75"'),
  close: (s = 20) => svg('<path d="M6 6l12 12M18 6 6 18"/>', s, 'stroke-width="1.75"'),
  menu: (s = 28) => svg('<path d="M3 6h18M3 12h18M3 18h18"/>', s, 'stroke-width="1.75"'),
  warn: (s = 16) => svg('<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.2v.01"/>', s, 'stroke-width="1.6"'),
  alert: (s = 14) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>', s),
  user: (s = 28) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="7.5" r="4.5"/><path d="M3.5 21c0-4.4 3.8-7.5 8.5-7.5s8.5 3.1 8.5 7.5z"/></svg>`,
  lists: (s = 28) => svg('<rect x="6" y="2.5" width="12" height="19" rx="1.5"/><path d="M9 6h6M12.6 9.5 10.4 13h3.2l-2.2 3.5"/>', s, 'stroke-width="1.5"'),
  bag: (n, s = 28) => `<span class="bag-ico"><svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M4.5 8h15l-1 13.5h-13z"/></svg><b>${n}</b></span>`,
  heart: (s = 24) => svg('<path d="M12 20.5s-8-4.9-8-11a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 6.1-8 11-8 11z"/>', s, 'stroke-width="1.6"'),
  heartOn: (s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.5s-8-4.9-8-11a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 6.1-8 11-8 11z"/></svg>`,
  /* Black Label ••• is the vertical ellipsis */
  /* Quick Order (Figma list-card icon, same paths as assets/icons/quick-order.svg). Inline so it renders everywhere,
     file:// included, and follows the text color (white in the header). */
  quickOrder: (s = 24) => `<svg class="ico-quick" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.86127 4.32645C4.86127 3.59387 5.45515 3 6.18773 3H16.9306C17.6632 3 18.2571 3.59387 18.2571 4.32646V20.244C18.2571 20.9765 17.6632 21.5704 16.9306 21.5704H6.18773C5.45515 21.5704 4.86127 20.9765 4.86127 20.244V4.32645Z" stroke="currentColor" stroke-width="1.67"/><path d="M15.9272 5.25481H7.08413C6.83993 5.25481 6.64197 5.45277 6.64197 5.69696C6.64197 5.94116 6.83993 6.13911 7.08413 6.13911H15.9272C16.1714 6.13911 16.3693 5.94116 16.3693 5.69696C16.3693 5.45277 16.1714 5.25481 15.9272 5.25481Z" fill="currentColor"/><path d="M15.9272 7.90773H7.08413C6.83993 7.90773 6.64197 8.10569 6.64197 8.34988C6.64197 8.59408 6.83993 8.79203 7.08413 8.79203H15.9272C16.1714 8.79203 16.3693 8.59408 16.3693 8.34988C16.3693 8.10569 16.1714 7.90773 15.9272 7.90773Z" fill="currentColor"/><path d="M14.894 15.7383L10.1791 20.288L11.2885 16.274L8.79234 14.6682L13.5073 10.1185L12.3979 14.1324L14.894 15.7383Z" fill="currentColor"/></svg>`,
  bagLine: (s = 24) => svg('<path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8M4.5 8h15l-1 13.5h-13z"/>', s, 'stroke-width="1.75"'),
  upload: (s = 20) => svg('<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4 14v5.5h16V14"/>', s, 'stroke-width="1.6"'),
  pencil: (s = 20) => svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>', s, 'stroke-width="1.6"'),
  more: (s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>`
};

/* ---------- Navigation ---------- */
const here = () => (location.pathname.split('/').pop() || 'hub.html') + location.search;
function withParams(url, extra) {
  const [path, q] = url.split('?');
  const p = new URLSearchParams(q || '');
  Object.entries(extra).forEach(([k, v]) => (v === null || v === undefined || v === '') ? p.delete(k) : p.set(k, v));
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}
/* Open a full-screen sheet, remembering where to come back to */
const sheetUrl = url => withParams(url, { return: here() });
/* Swap one sheet for the next one, keeping the original return target */
const swapSheet = url => location.replace(withParams(url, { return: params.get('return') || 'hub.html' }));
/* Close the current sheet: slide down, then go back (or to ?return= when there is no history) */
function closeSheet(flash, fallback) {
  if (flash) setFlash(flash);
  keepSelectionOnNextLoad(); // the page underneath keeps what the user had picked
  const sheet = $('.sheet');
  const go = () => {
    if (history.length > 1 && !fallback) history.back();
    else location.replace(fallback || params.get('return') || 'hub.html');
  };
  if (sheet && !matchMedia('(prefers-reduced-motion: reduce)').matches) { sheet.classList.add('closing'); setTimeout(go, 190); }
  else go();
}
/* Pages restored from the back/forward cache must re-read shared state */
addEventListener('pageshow', e => { if (e.persisted) { keepSelectionOnNextLoad(); location.reload(); } });

/* Quantity field: tapping the number opens the numeric keypad, selects the current value
   so typing replaces it, keeps digits only, and Enter / Done commits it. */
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.matches && t.matches('.stepper input')) setTimeout(() => { try { t.select(); } catch (err) {} }, 0);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches && t.matches('.stepper input')) { const v = t.value.replace(/\D/g, '').slice(0, 2); if (v !== t.value) t.value = v; }
}, true);
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches && e.target.matches('.stepper input')) { e.preventDefault(); e.target.blur(); }
});

/* ---------- Toast ---------- */
let toastTimer;
function toast(msg, action) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="msg">${esc(msg)}</span>`;
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = () => { el.remove(); runAction(action); };
    el.appendChild(b);
  }
  document.body.appendChild(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 4000);
}
/* Toast actions are plain data so they can travel between pages as a flash */
function runAction(a) {
  if (a.type === 'viewBag') toast(COPY.bagOutOfScope);
  if (a.type === 'undoList') {
    const l = getList(a.listId);
    if (l) { l.items = a.items; commit(); }
    if (window.rerender) window.rerender();
  }
  if (a.type === 'undoBaHide') { S.ba.hidden = a.hidden; commit(); location.reload(); }
  if (a.type === 'undoBag') { S.bag = a.bag; commit(); if (window.rerender) window.rerender(); }
}
const viewBag = { label: 'View Bag', type: 'viewBag' };
const undoList = list => ({ label: 'Undo', type: 'undoList', listId: list.id, items: JSON.parse(JSON.stringify(list.items)) });
function showFlash() { const f = takeFlash(); if (f) toast(f.msg, f.action); }

/* ---------- Re-render keeping focus and caret ---------- */
function mount(html) {
  const a = document.activeElement;
  const id = a && a.id;
  const pos = a && 'selectionStart' in a ? [a.selectionStart, a.selectionEnd] : null;
  $('#app').innerHTML = html;
  if (id) {
    const el = document.getElementById(id);
    if (el) { el.focus({ preventScroll: true }); if (pos && el.setSelectionRange) try { el.setSelectionRange(pos[0], pos[1]); } catch (e) {} }
  }
}

/* ---------- Pieces ---------- */
const siteHeader = () => `<header class="site-header">
  <div class="hdr-bar">
    <button class="hdr-btn" type="button" aria-label="Menu (not part of this prototype)">${ICON.menu()}</button>
    <a class="wordmark" href="hub.html">${esc(COPY.wordmark)}</a>
    <span class="spacer"></span>
    <span class="acct-anchor"><button class="hdr-btn" type="button" data-act="account" aria-haspopup="menu" aria-expanded="false" aria-label="Account, Hi ${esc(COPY.userName)}">${ICON.user()}</button>${accountMenu('hub.html', 'buy-again.html')}</span>
    <a class="hdr-btn" href="list.html?id=quick-order" aria-label="Quick Order">${ICON.quickOrder(28)}</a>
    <button class="hdr-btn" type="button" data-act="bag" aria-label="Bag, ${S.bag} items">${ICON.bag(S.bag)}</button>
  </div>
</header>`;

/* Account dropdown (Figma "Open menu / Account (Hi, Jenny!)"). My Lists is the hub for all lists. */
const accountMenu = (listsHref, ordersHref) => `<div class="acct-menu" role="menu" hidden>
  <button type="button" role="menuitem" data-act="acct-oos">My Account</button>
  <a role="menuitem" href="${ordersHref}">${esc(COPY.orderHistory)}</a>
  <a role="menuitem" class="on" href="${listsHref}" aria-current="page">My Lists</a>
  <button type="button" role="menuitem" data-act="acct-oos">Sign Out</button>
</div>`;
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-act="account"]');
  document.querySelectorAll('.acct-menu').forEach(m => {
    const mine = btn && m.parentElement.contains(btn);
    m.hidden = mine ? !m.hidden : true;
    const b = m.parentElement.querySelector('[data-act="account"]'); if (b) b.setAttribute('aria-expanded', String(!m.hidden));
  });
  if (e.target.closest('[data-act="acct-oos"]')) toast('Not part of this prototype');
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.acct-menu').forEach(m => { m.hidden = true; }); });

/* Icon in front of the default lists' names (Quick Order, Favorites, Buy Again) */
const listIcon = (id, s = 24) => id === 'quick-order' ? ICON.quickOrder(s) : id === 'favorites' ? ICON.heart(s) : id === 'buy-again' ? ICON.bagLine(s) : '';

/* Load More (Figma component): "Showing 5 of 12 Items", progress line, LOAD N MORE */
const loadMore = (shown, total, noun, act, step) => shown >= total ? '' : `<div class="load-more">
  <p>Showing ${shown} of ${total} ${esc(noun)}</p>
  <div class="lm-track" aria-hidden="true"><i style="width:${Math.round(shown / total * 100)}%"></i></div>
  <button type="button" class="btn btn-secondary lm-btn" data-act="${act}">Load ${Math.min(step || total - shown, total - shown)} more</button>
</div>`;

const sheetHeader = (title, subtitle) => `<div class="sheet-header">
  <div class="titles"><h1>${esc(title)}</h1>${subtitle ? `<div class="subtitle">${esc(subtitle)}</div>` : ''}</div>
  <button class="close" type="button" data-act="close" aria-label="Close">${ICON.close(24)}</button>
</div>`;

const backLink = () => `<a class="back-link" href="hub.html">&lt; ${esc(COPY.backToLists)}</a>`;

/* Checkbox: state true | false | 'mixed' */
const checkbox = (state, attrs, label) => `<button type="button" class="cb-hit" role="checkbox" aria-checked="${state === 'mixed' ? 'mixed' : state ? 'true' : 'false'}" aria-label="${esc(label)}" ${attrs}><span class="cb"></span></button>`;
const triState = (n, total) => n === 0 ? false : n === total ? true : 'mixed';

const stepper = (qty, key, { disabled, compact } = {}) => `<span class="stepper${compact ? ' sm' : ''}" ${disabled ? 'aria-disabled="true"' : ''}>
  <button type="button" data-act="dec" data-key="${esc(key)}" aria-label="Decrease quantity" ${qty <= 1 ? 'disabled' : ''}>${ICON.minus(16)}</button>
  <input id="q-${esc(key)}" data-act="qty" data-key="${esc(key)}" value="${qty}" type="text" inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" autocomplete="off" aria-label="Quantity" ${disabled ? 'tabindex="-1" disabled' : ''}>
  <button type="button" data-act="inc" data-key="${esc(key)}" aria-label="Increase quantity" ${qty >= 99 ? 'disabled' : ''}>${ICON.plus(16)}</button>
</span>`;

const initials = p => p.brand.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const thumb = (p, size) => {
  const src = DATA.images && DATA.images[p.sku];
  return src
    ? `<span class="thumb thumb-${size} has-img" aria-hidden="true"><img src="${esc(src)}" alt="" loading="lazy" decoding="async"></span>`
    : `<span class="thumb thumb-${size}" aria-hidden="true">${esc(initials(p))}</span>`;
};
const heart = p => {
  const on = isFav(p.sku);
  return `<button type="button" class="heart" data-act="fav" data-sku="${p.sku}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} Favorites">${on ? ICON.heartOn() : ICON.heart()}</button>`;
};

/* Out of stock and Brand not available (PAB) items can't go to the bag: their stepper is disabled at 0.
   On list pages they can still be selected so they can be deleted. */
const blocked = p => !!(p.oos || p.pab);
const stockNote = p => p.oos
  ? `<span class="stock-note is-oos">${ICON.alert(16)}${esc(COPY.outOfStockLong)}</span><button type="button" class="notify" data-act="notify">Notify Me When It's Back</button>`
  : p.pab ? `<span class="stock-note is-pab">${ICON.warn(16)}${esc(COPY.brandNotAvailable)}</span>` : '';

/* HF / Item Card/Mobile: checkbox over the thumbnail, heart top right; total and trash on the left,
   quantity stepper on the right. Also used for Add Products and Upload results.
   selectBlocked: blocked items can be selected (list pages, for delete). */
function itemCard(p, { key, qty, sel, extra, trash = true, selectBlocked = false }) {
  const b = blocked(p), canSel = !b || selectBlocked;
  return `<article class="card ${b ? 'is-oos' : ''}">
    <div class="top">
      <div class="thumb-wrap">${thumb(p, 80)}${checkbox(sel && canSel, `data-act="sel" data-key="${esc(key)}" ${canSel ? '' : 'disabled'}`, `Select ${p.name}`)}</div>
      <div class="info">
        <span class="brand">${esc(p.brand)}</span>
        <span class="name">${esc(p.name)}</span>
        <span class="detail">SKU ${p.sku} · ${esc(p.meta)}</span>
        <span class="price">${money(p.price)} ea</span>
        ${extra ? `<span class="extra">${esc(extra)}</span>` : ''}
        ${stockNote(p)}
      </div>
      ${heart(p)}
    </div>
    <div class="bottom">
      <span class="line-total">${money(b ? 0 : p.price * qty)}</span>
      ${trash ? `<button type="button" class="trash" data-act="trash" data-key="${esc(key)}" aria-label="Remove ${esc(p.name)}">${ICON.trash()}</button>` : ''}
      <span class="grow"></span>
      ${stepper(b ? 0 : qty, key, { disabled: b })}
    </div>
  </article>`;
}

/* Results rows (Bulk Add, Upload) and open-order rows use the same hi-fi card */
function compactCard(p, { key, qty, sel, extra, trash = false }) {
  return itemCard(p, { key, qty, sel, trash, extra });
}

/* Floating-label input */
function field({ id, label, placeholder = '', value = '', icon = false, clear = false, error = '', attrs = '' }) {
  return `<div class="field ${error ? 'error' : ''}">
    <label class="float" for="${id}">${esc(label)}</label>
    <div class="control">
      ${icon ? ICON.search() : ''}
      <input id="${id}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" ${attrs}>
      ${clear && value ? `<button type="button" class="clear" data-act="clear" data-for="${id}" aria-label="Clear">${ICON.close(18)}</button>` : ''}
    </div>
    ${error && error !== true ? `<div class="field-msg">${ICON.alert()}<span>${esc(error)}</span></div>` : ''}
  </div>`;
}

/* Sort By dropdown */
const sortSelect = (id, options, value) => `<div class="field select-field">
  <label class="float" for="${id}">Sort by</label>
  <div class="control"><select id="${id}" data-act="sort">${options.map(([v, t]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="chev">${ICON.down()}</span></div>
</div>`;

const filterButton = (href, count) => `<a class="filter-btn" href="${esc(href)}">${ICON.sliders()}Filter${count ? `<span class="badge" aria-label="${count} filters applied">${count}</span>` : ''}</a>`;

/* Filter Pill close icon (Figma Line Icons/Close 16px, assets/icons/pill-close.svg) */
const pillX = () => `<img class="pill-x" src="assets/icons/pill-close.svg" width="16" height="16" alt="">`;

/* Applied filter pills (Figma "Filter Pill") followed by Clear All */
function chipsRow(filters, shown, total) {
  if (!filterCount(filters)) return '';
  const chips = Object.entries(filters).flatMap(([k, vals]) => vals.map(v =>
    `<span class="chip pill">${esc(filterLabel(k, v))}<button type="button" class="x" data-act="chip" data-k="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(filterLabel(k, v))}">${pillX()}</button></span>`)).join('');
  return `<div class="chips-row">${chips}<button type="button" class="clear-all" data-act="clear-filters">Clear All</button></div>`;
}
