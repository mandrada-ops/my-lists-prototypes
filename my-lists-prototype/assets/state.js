/* State: persisted in localStorage so it carries across pages and survives refresh.
   Falls back to memory when storage is blocked (some browsers on file://). */
const STORE_KEY = 'mylists-proto-v3'; // bumped when seed data changes so browsers drop stale state
const FLASH_KEY = 'mylists-proto-flash';
const APPLY_KEY = 'mylists-proto-apply-filters';
let memoryState = null;

function seedState() {
  return {
    bag: DATA.bagCount,
    lists: DATA.lists.map(l => ({
      id: l.id, name: l.name, isDefault: !!l.isDefault, updated: l.updated || 'Today',
      items: l.items.map(([sku, qty, sel], i) => ({ sku, qty, sel: !!sel, added: l.items.length - i }))
    })),
    // Buy Again selections and quantities. Orders view keys are "orderId|sku".
    // Nothing is selected until the user picks items.
    ba: {
      orderSel: {},
      orderQty: {},
      prodSel: {},
      prodQty: {},
      hidden: {}
    }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  if (memoryState) return memoryState;
  const s = seedState();
  saveState(s);
  return s;
}

function saveState(s) {
  memoryState = s;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {}
}

function resetState() {
  try { localStorage.removeItem(STORE_KEY); sessionStorage.clear(); } catch (e) {}
  memoryState = null;
}

let S = loadState();
if (!S.ba.hidden) S.ba.hidden = {}; // products hidden from Buy Again with its trash
const commit = () => saveState(S);

/* Nothing starts selected: a fresh visit or reload clears every checkbox (list items, Buy Again
   orders and products). Selections only survive coming back from a full-screen sheet
   (Filter, Bulk Add, Upload), so picking items and then filtering still works. */
const KEEP_SEL_KEY = 'mylists-proto-keep-sel';
function keepSelectionOnNextLoad() { try { sessionStorage.setItem(KEEP_SEL_KEY, '1'); } catch (e) {} }
(function clearSelectionsOnArrival() {
  let keep = false;
  try { keep = sessionStorage.getItem(KEEP_SEL_KEY) === '1'; sessionStorage.removeItem(KEEP_SEL_KEY); } catch (e) {}
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const onSheetPage = ['filter', 'bulk-add', 'upload'].includes(document.body && document.body.dataset.page);
  if (onSheetPage) { if (keep) keepSelectionOnNextLoad(); return; } // sheets never clear what the page underneath picked
  if (keep || (nav && nav.type === 'back_forward')) return;
  S.lists.forEach(l => l.items.forEach(i => { i.sel = false; }));
  S.ba.orderSel = {}; S.ba.prodSel = {};
  commit();
})();

/* One-time cross-page toast */
function setFlash(flash) { try { sessionStorage.setItem(FLASH_KEY, JSON.stringify(flash)); } catch (e) { window.__flash = flash; } }
function takeFlash() {
  let f = null;
  try { f = JSON.parse(sessionStorage.getItem(FLASH_KEY) || 'null'); sessionStorage.removeItem(FLASH_KEY); } catch (e) { f = window.__flash || null; window.__flash = null; }
  return f;
}

/* ---------- Selectors ---------- */
const product = sku => DATA.catalog[sku];
const getList = id => S.lists.find(l => l.id === id);
const favList = () => getList('favorites');
const isFav = sku => !!favList() && favList().items.some(i => i.sku === sku);
const money = n => '$' + n.toFixed(2);
const plural = (n, one, many) => `${n} ${n === 1 ? one : (many || one + 's')}`;
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clampQty = n => Math.max(1, Math.min(99, parseInt(n, 10) || 1));
const fmtDay = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fmtLongDay = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });

/* Search matches every typed word against brand, name and SKU */
function matches(p, q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = `${p.brand} ${p.name} ${p.sku} ${p.meta}`.toLowerCase();
  return words.every(w => hay.includes(w));
}

/* Filter facets. Values come from the items in the current list, never the catalog. */
function facetValue(p, key) {
  if (key === 'rating') return p.rating ? `${p.rating} stars` : '';
  return p[key] || '';
}
function passesFilters(p, filters) {
  return Object.entries(filters).every(([key, vals]) => !vals.length || vals.includes(slug(facetValue(p, key))));
}
function facetOptions(skus, key) {
  const map = new Map();
  skus.forEach(sku => {
    const v = facetValue(product(sku), key);
    if (!v) return;
    const k = slug(v);
    if (!map.has(k)) map.set(k, { value: k, label: v, count: 0 });
    map.get(k).count++;
  });
  return [...map.values()].sort((a, b) => key === 'rating' ? b.label.localeCompare(a.label) : a.label.localeCompare(b.label));
}
function filterLabel(key, value) {
  const p = Object.values(DATA.catalog).find(x => slug(facetValue(x, key)) === value);
  return p ? facetValue(p, key) : value;
}

/* Filters live in the query string: ?brand=wella,matrix&type=shampoo */
function readFilters(params) {
  const f = {};
  COPY.filterGroups.forEach(([key]) => { f[key] = (params.get(key) || '').split(',').filter(Boolean); });
  return f;
}
const filterCount = f => Object.values(f).reduce((a, v) => a + v.length, 0);

/* Bag */
function addToBag(rows) {
  const units = rows.reduce((a, r) => a + r.qty, 0);
  S.bag += units;
  commit();
  return rows.length;
}

/* Lists */
function mergeIntoList(list, rows) {
  let n = list.items.reduce((m, i) => Math.max(m, i.added), 0);
  rows.forEach(r => {
    const ex = list.items.find(i => i.sku === r.sku);
    if (ex) ex.qty = clampQty(ex.qty + r.qty);
    else list.items.push({ sku: r.sku, qty: clampQty(r.qty), sel: false, added: ++n });
  });
  list.updated = 'Today';
}

function toggleFavorite(sku) {
  const fav = favList();
  const idx = fav.items.findIndex(i => i.sku === sku);
  const before = JSON.parse(JSON.stringify(fav.items));
  if (idx >= 0) fav.items.splice(idx, 1);
  else mergeIntoList(fav, [{ sku, qty: 1 }]);
  commit();
  return { added: idx < 0, before };
}

/* Buy Again: products derived from orders, one row per SKU */
function buyAgainProducts() {
  const map = new Map();
  DATA.orders.forEach(o => o.items.forEach(([sku, qty]) => {
    const r = map.get(sku);
    if (!r) map.set(sku, { sku, last: o.date, times: 1, lastQty: qty });
    else { r.times++; if (o.date > r.last) { r.last = o.date; r.lastQty = qty; } }
  }));
  return [...map.values()];
}
const orderTotal = o => o.items.reduce((a, [sku, q]) => a + product(sku).price * q, 0);
const orderQty = (oid, sku, fallback) => S.ba.orderQty[`${oid}|${sku}`] || fallback;
