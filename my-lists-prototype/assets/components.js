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
  sliders: (s = 18) => svg('<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>', s),
  trash: (s = 18) => svg('<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6"/>', s),
  search: (s = 18) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', s),
  plus: (s = 18) => svg('<path d="M12 5v14M5 12h14"/>', s),
  minus: (s = 18) => svg('<path d="M5 12h14"/>', s),
  menu: (s = 22) => svg('<path d="M3 6h18M3 12h18M3 18h18"/>', s),
  more: () => `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`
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
  const sheet = $('.sheet');
  const go = () => {
    if (history.length > 1 && !fallback) history.back();
    else location.replace(fallback || params.get('return') || 'hub.html');
  };
  if (sheet && !matchMedia('(prefers-reduced-motion: reduce)').matches) { sheet.classList.add('closing'); setTimeout(go, 190); }
  else go();
}
/* Pages restored from the back/forward cache must re-read shared state */
addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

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
  <button class="hdr-btn" type="button" aria-label="Menu (not part of this prototype)">${ICON.menu()}</button>
  <a class="wordmark" href="hub.html">${esc(COPY.wordmark)}</a>
  <span class="spacer"></span>
  <button class="hdr-btn" type="button" aria-label="Search (not part of this prototype)">${ICON.search(22)}</button>
  <button class="bag-link" type="button" data-act="bag">Bag (${S.bag})</button>
</header>`;

const sheetHeader = (title, subtitle) => `<div class="sheet-header">
  <div class="titles"><h1>${esc(title)}</h1>${subtitle ? `<div class="subtitle">${esc(subtitle)}</div>` : ''}</div>
  <button class="close" type="button" data-act="close" aria-label="Close">✕</button>
</div>`;

const backLink = () => `<a class="back-link" href="hub.html">${ICON.left()}${esc(COPY.backToLists)}</a>`;

/* Checkbox: state true | false | 'mixed' */
const checkbox = (state, attrs, label) => `<button type="button" class="cb-hit" role="checkbox" aria-checked="${state === 'mixed' ? 'mixed' : state ? 'true' : 'false'}" aria-label="${esc(label)}" ${attrs}><span class="cb"></span></button>`;
const triState = (n, total) => n === 0 ? false : n === total ? true : 'mixed';

const stepper = (qty, key, { disabled, compact } = {}) => `<span class="stepper${compact ? ' sm' : ''}" ${disabled ? 'aria-disabled="true"' : ''}>
  <button type="button" data-act="dec" data-key="${esc(key)}" aria-label="Decrease quantity" ${qty <= 1 ? 'disabled' : ''}>${ICON.minus(16)}</button>
  <input id="q-${esc(key)}" data-act="qty" data-key="${esc(key)}" value="${qty}" inputmode="numeric" aria-label="Quantity" ${disabled ? 'tabindex="-1"' : ''}>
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
  return `<button type="button" class="heart" data-act="fav" data-sku="${p.sku}" aria-pressed="${on}" aria-label="${on ? 'Remove from' : 'Add to'} Favorites">${on ? '♥' : '♡'}</button>`;
};

/* Item Card/Mobile */
function itemCard(p, { key, qty, sel, extra, trash = true }) {
  return `<article class="card ${p.oos ? 'is-oos' : ''}">
    <div class="top">
      ${checkbox(sel && !p.oos, `data-act="sel" data-key="${esc(key)}" ${p.oos ? 'disabled' : ''}`, `Select ${p.name}`)}
      ${thumb(p, 64)}
      <div class="info">
        <span class="brand">${esc(p.brand)}</span>
        <span class="name">${esc(p.name)}</span>
        <span class="detail">SKU ${p.sku} · ${esc(p.meta)}</span>
        <span class="price">${money(p.price)} ea</span>
        ${extra ? `<span class="extra">${esc(extra)}</span>` : ''}
        ${p.oos ? `<span class="oos-line">${esc(COPY.outOfStock)}</span>` : ''}
      </div>
      ${heart(p)}
    </div>
    <div class="bottom">
      ${stepper(qty, key, { disabled: p.oos })}
      <span class="grow"></span>
      <span class="line-total">${money(p.price * qty)}</span>
      ${trash ? `<button type="button" class="trash" data-act="trash" data-key="${esc(key)}" aria-label="Remove ${esc(p.name)}">${ICON.trash()}</button>` : ''}
    </div>
  </article>`;
}

/* Item Card/Compact (Bulk Add, Upload, open orders) */
function compactCard(p, { key, qty, sel, detail, trash }) {
  return `<div class="compact ${p.oos ? 'is-oos' : ''}">
    ${checkbox(sel && !p.oos, `data-act="sel" data-key="${esc(key)}" ${p.oos ? 'disabled' : ''}`, `Select ${p.name}`)}
    ${thumb(p, 48)}
    <div class="info">
      <span class="brand">${esc(p.brand)}</span>
      <span class="name">${esc(p.name)}</span>
      <span class="detail">${esc(detail || `SKU ${p.sku} · ${p.meta}`)}</span>
      ${p.oos ? `<span class="oos-line">${esc(COPY.outOfStock)}</span>` : ''}
      <div class="row2">
        ${stepper(qty, key, { disabled: p.oos, compact: true })}
        <span class="grow"></span>
        <span class="line-total">${money(p.price * qty)}</span>
        ${trash ? `<button type="button" class="trash" data-act="trash" data-key="${esc(key)}" aria-label="Remove ${esc(p.name)}">${ICON.trash()}</button>` : ''}
      </div>
    </div>
    ${heart(p)}
  </div>`;
}

/* Floating-label input */
function field({ id, label, placeholder = '', value = '', icon = false, clear = false, error = '', attrs = '' }) {
  return `<div class="field ${error ? 'error' : ''}">
    <label class="float" for="${id}">${esc(label)}</label>
    <div class="control">
      ${icon ? ICON.search() : ''}
      <input id="${id}" value="${esc(value)}" placeholder="${esc(placeholder)}" autocomplete="off" ${attrs}>
      ${clear && value ? `<button type="button" class="clear" data-act="clear" data-for="${id}" aria-label="Clear">✕</button>` : ''}
    </div>
    ${error && error !== true ? `<div class="field-msg">${esc(error)}</div>` : ''}
  </div>`;
}

/* Sort By dropdown */
const sortSelect = (id, options, value) => `<div class="field select-field">
  <label class="float" for="${id}">Sort By</label>
  <div class="control"><select id="${id}" data-act="sort">${options.map(([v, t]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><span class="chev">${ICON.down()}</span></div>
</div>`;

const filterButton = (href, count) => `<a class="filter-btn" href="${esc(href)}">${ICON.sliders()}Filter${count ? `<span class="badge" aria-label="${count} filters applied">${count}</span>` : ''}</a>`;

/* Applied filter chips */
function chipsRow(filters, shown, total) {
  if (!filterCount(filters)) return '';
  const chips = Object.entries(filters).flatMap(([k, vals]) => vals.map(v =>
    `<span class="chip">${esc(filterLabel(k, v))}<button type="button" class="x" data-act="chip" data-k="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(filterLabel(k, v))}">✕</button></span>`)).join('');
  return `<div class="chips-row"><span class="count">${shown} of ${total}</span>${chips}<button type="button" class="link-btn" data-act="clear-filters">Clear all</button></div>`;
}
