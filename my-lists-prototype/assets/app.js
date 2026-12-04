/* Per-page boot. Each HTML file declares <body data-page="..."> and this file wires that page. */
const PAGES = {};
const app = () => $('#app');

/* Global actions that work on every page */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  if (t.dataset.act === 'bag') toast(COPY.bagOutOfScope);
  if (t.dataset.act === 'close') closeSheet();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.sheet')) closeSheet(); });

/* Shared item interactions: select, stepper, trash, heart.
   m = { qty(key), setQty(key, n), toggle(key), remove(key) } */
function itemClick(t, m) {
  const a = t.dataset.act, k = t.dataset.key;
  if (a === 'sel') { if (!t.disabled) m.toggle(k); return true; }
  if (a === 'dec' || a === 'inc') { m.setQty(k, clampQty(m.qty(k) + (a === 'inc' ? 1 : -1))); return true; }
  if (a === 'trash') { m.remove(k); return true; }
  if (a === 'fav') {
    const { added, before } = toggleFavorite(t.dataset.sku);
    toast(added ? 'Added to Favorites' : 'Removed from Favorites', added ? null : { label: 'Undo', type: 'undoList', listId: 'favorites', items: before });
    window.rerender();
    return true;
  }
  return false;
}
function qtyChange(e, m) {
  const t = e.target;
  if (t.dataset && t.dataset.act === 'qty') { m.setQty(t.dataset.key, clampQty(t.value)); return true; }
  return false;
}
/* The Filter sheet hands chosen filters back through sessionStorage, then goes back */
function takeAppliedFilters(target) {
  try {
    const a = JSON.parse(sessionStorage.getItem(APPLY_KEY) || 'null');
    if (a && a.target === target) { sessionStorage.removeItem(APPLY_KEY); return a.filters; }
  } catch (e) {}
  return null;
}
const filterParams = f => Object.fromEntries(COPY.filterGroups.map(([k]) => [k, (f[k] || []).join(',') || null]));
const pageFile = () => location.pathname.split('/').pop();

/* =========================================================
   M-1 · My Lists hub
   ========================================================= */
PAGES.hub = () => {
  const card = ({ href, name, isDefault, meta, skus }) => {
    const shown = skus.slice(0, 4).map(s => thumb(product(s), 36)).join('');
    const more = skus.length > 4 ? `<span class="thumb thumb-36 thumb-more">+${skus.length - 4}</span>` : '';
    return `<a class="list-card${isDefault ? ' is-default' : ''}" href="${href}">
      <div class="body">
        <div class="head"><b>${esc(name)}</b>${isDefault ? `<span class="tag">${esc(COPY.defaultTag)}</span>` : ''}</div>
        <div class="lmeta">${esc(meta)}</div>
        <div class="thumbs">${shown || '<span class="detail">No items yet</span>'}${more}</div>
      </div>
      ${ICON.right(20)}
    </a>`;
  };
  window.rerender = () => {
    const defaults = S.lists.filter(l => l.isDefault);
    const mine = S.lists.filter(l => !l.isDefault);
    const listCard = l => card({ href: `list.html?id=${encodeURIComponent(l.id)}`, name: l.name, isDefault: l.isDefault, meta: `${plural(l.items.length, 'item')} · Updated ${l.updated}`, skus: [...l.items].sort((a, b) => b.added - a.added).map(i => i.sku) });
    const ba = buyAgainProducts().sort((a, b) => b.last.localeCompare(a.last));
    const baCard = card({ href: 'buy-again.html', name: COPY.buyAgainTitle, isDefault: true, meta: COPY.buyAgainHubMeta, skus: ba.map(r => r.sku) });
    mount(`${siteHeader()}
      <main class="content hub">
        <nav class="crumb" aria-label="Breadcrumb"><a href="hub.html">Home</a> / My Lists</nav>
        <div class="title-row"><h1 class="grow">${esc(COPY.hubTitle)}</h1><a class="icon-btn" href="${esc(sheetUrl('create-list.html'))}" aria-label="Create a new list">${ICON.plus()}</a></div>
        <p class="sub">${esc(COPY.hubSubtitle)}</p>
        <div class="items">${defaults.map(listCard).join('')}${baCard}${mine.map(listCard).join('')}</div>
      </main>
      <footer class="hub-footer">Clickable wireframe · sample products and prices · <button type="button" data-act="reset">Reset prototype</button></footer>`);
  };
  rerender();
  app().onclick = e => {
    if (e.target.closest('[data-act="reset"]')) { resetState(); location.reload(); }
  };
};

/* =========================================================
   M-2, M-3, M-5 list screens and M-13 filtered state
   ========================================================= */
PAGES.list = () => {
  const id = params.get('id');
  const l = getList(id);
  if (!l) { location.replace('hub.html'); return; }
  document.title = `${l.name} · My Lists`;
  const st = { q: params.get('q') || '', sort: params.get('sort') || 'recent', more: params.get('more') === '1', filters: readFilters(params) };
  const applied = takeAppliedFilters('list:' + id);
  if (applied) st.filters = applied;
  const url = () => withParams(`list.html?id=${encodeURIComponent(id)}`, { q: st.q, sort: st.sort === 'recent' ? null : st.sort, more: st.more ? '1' : null, ...filterParams(st.filters) });
  const sync = () => history.replaceState(null, '', url());
  sync();

  const sorters = {
    recent: (a, b) => b.added - a.added,
    name: (a, b) => product(a.sku).name.localeCompare(product(b.sku).name),
    brand: (a, b) => product(a.sku).brand.localeCompare(product(b.sku).brand) || product(a.sku).name.localeCompare(product(b.sku).name),
    'price-asc': (a, b) => product(a.sku).price - product(b.sku).price,
    'price-desc': (a, b) => product(b.sku).price - product(a.sku).price
  };
  const visible = () => l.items.filter(i => { const p = product(i.sku); return matches(p, st.q) && passesFilters(p, st.filters); }).sort(sorters[st.sort] || sorters.recent);
  const selectedRows = () => visible().filter(i => i.sel && !product(i.sku).oos);
  const find = k => l.items.find(i => i.sku === k);

  window.rerender = () => {
    const rows = visible();
    const selectable = rows.filter(i => !product(i.sku).oos);
    const sel = selectedRows();
    const total = sel.reduce((a, i) => a + product(i.sku).price * i.qty, 0);
    const limit = DATA.pageSize.list;
    const shown = st.more ? rows : rows.slice(0, limit);
    const fc = filterCount(st.filters);
    const body = !l.items.length
      ? `<div class="empty"><span class="circle"></span><b>No items yet</b>Use ••• to Bulk Add items or upload a file.</div>`
      : !rows.length
        ? `<div class="empty"><b>No matches</b>Try a different search or clear the filters.</div>`
        : `<div class="items">${shown.map(i => itemCard(product(i.sku), { key: i.sku, qty: i.qty, sel: i.sel, trash: true })).join('')}</div>
           ${rows.length > shown.length ? `<button type="button" class="more-link" data-act="more">Show ${rows.length - shown.length} more items</button>` : ''}`;
    mount(`${siteHeader()}
      <main class="content">
        ${backLink()}
        <div class="title-row"><h1 class="grow">${esc(l.name)}</h1>${l.isDefault ? `<span class="tag">${esc(COPY.defaultTag)}</span>` : ''}
          <a class="icon-btn" href="${esc(sheetUrl(`list-actions.html?id=${encodeURIComponent(id)}`))}" aria-label="List actions">${ICON.more()}</a></div>
        <p class="meta-line">${plural(l.items.length, 'item')} · Updated ${esc(l.updated)}</p>
        ${field({ id: 'search', label: COPY.listSearchLabel, placeholder: COPY.listSearchPlaceholder, value: st.q, icon: true, clear: true, attrs: 'enterkeyhint="search"' })}
        <div class="tools-row">${sortSelect('sort', COPY.listSorts, st.sort)}${filterButton(sheetUrl(withParams(`filter.html?list=${encodeURIComponent(id)}`, { q: st.q, ...filterParams(st.filters) })), fc)}</div>
        ${chipsRow(st.filters, rows.length, l.items.length)}
        ${l.items.length ? `<div class="toolbar">
          ${checkbox(triState(selectable.filter(i => i.sel).length, selectable.length), `data-act="all" ${selectable.length ? '' : 'disabled'}`, 'Select all')}
          <span>Select all (${rows.length})</span><span class="grow"></span><span class="n">${sel.length} selected</span>
          ${sel.length
            ? `<a class="icon-btn" href="${esc(sheetUrl(`selected-actions.html?id=${encodeURIComponent(id)}&skus=${sel.map(i => i.sku).join(',')}`))}" aria-label="Actions for selected items">${ICON.more()}</a>`
            : `<button type="button" class="icon-btn" disabled aria-label="Actions for selected items">${ICON.more()}</button>`}
        </div>` : ''}
        ${body}
      </main>
      <div class="sticky-bar"><button type="button" class="btn btn-primary btn-block" data-act="to-bag" ${sel.length ? '' : 'disabled'}>${esc(COPY.addSelectedToBag)} · ${money(total)}</button></div>`);
  };
  rerender();

  const model = {
    qty: k => find(k).qty,
    setQty: (k, n) => { find(k).qty = n; commit(); rerender(); },
    toggle: k => { const i = find(k); i.sel = !i.sel; commit(); rerender(); },
    remove: k => { const undo = undoList(l); l.items = l.items.filter(i => i.sku !== k); commit(); rerender(); toast('Item removed', undo); }
  };
  app().onclick = e => {
    const t = e.target.closest('[data-act]');
    if (!t || itemClick(t, model)) return;
    const a = t.dataset.act;
    if (a === 'all') {
      const selectable = visible().filter(i => !product(i.sku).oos);
      const on = !selectable.every(i => i.sel);
      selectable.forEach(i => { i.sel = on; });
      commit(); rerender();
    }
    if (a === 'more') { st.more = true; sync(); rerender(); }
    if (a === 'clear') { st.q = ''; sync(); rerender(); $('#search').focus(); }
    if (a === 'chip') { st.filters[t.dataset.k] = st.filters[t.dataset.k].filter(v => v !== t.dataset.v); sync(); rerender(); }
    if (a === 'clear-filters') { st.filters = readFilters(new URLSearchParams()); sync(); rerender(); }
    if (a === 'to-bag') {
      const rows = selectedRows();
      const n = addToBag(rows.map(i => ({ sku: i.sku, qty: i.qty })));
      rerender();
      toast(`${plural(n, 'item')} added to your bag`, viewBag);
    }
  };
  app().oninput = e => { if (e.target.id === 'search') { st.q = e.target.value; sync(); rerender(); } };
  app().onchange = e => {
    if (qtyChange(e, model)) return;
    if (e.target.id === 'sort') { st.sort = e.target.value; sync(); rerender(); }
  };
};

/* =========================================================
   Buy Again · M-4b Past orders and M-4 Products
   ========================================================= */
PAGES['buy-again'] = () => {
  const view = params.get('view') === 'products' ? 'products' : 'orders';
  const st = {
    q: params.get('q') || '',
    sort: params.get('sort') || (view === 'orders' ? 'newest' : 'recent'),
    filters: readFilters(params),
    open: (params.get('open') || '').split(',').filter(Boolean), // all orders start collapsed
    omore: (params.get('omore') || '').split(',').filter(Boolean),
    pages: Math.max(1, parseInt(params.get('pages'), 10) || 1)
  };
  const applied = takeAppliedFilters('buy-again');
  if (applied) st.filters = applied;
  const defSort = view === 'orders' ? 'newest' : 'recent';
  const url = () => withParams(`buy-again.html?view=${view}`, {
    q: st.q, sort: st.sort === defSort ? null : st.sort, pages: st.pages > 1 ? st.pages : null,
    open: view === 'orders' ? st.open.join(',') || null : null, omore: st.omore.join(',') || null, ...filterParams(st.filters)
  });
  const sync = () => history.replaceState(null, '', url());
  sync();
  document.title = view === 'orders' ? 'Buy Again · Past orders · My Lists' : 'Buy Again · Products · My Lists';

  const prodRows = buyAgainProducts();
  const pQty = r => S.ba.prodQty[r.sku] || r.lastQty;

  /* Orders: an order shows when its number or any of its items match the search */
  function visibleOrders() {
    const q = st.q.trim().toLowerCase().replace(/^#/, '');
    const list = DATA.orders.map(o => {
      const idHit = q && o.id.includes(q);
      const items = o.items.filter(([sku]) => passesFilters(product(sku), st.filters) && (!q || idHit || matches(product(sku), st.q)));
      return { o, items };
    }).filter(x => x.items.length);
    const s = {
      newest: (a, b) => b.o.date.localeCompare(a.o.date) || b.o.id.localeCompare(a.o.id),
      oldest: (a, b) => a.o.date.localeCompare(b.o.date) || a.o.id.localeCompare(b.o.id),
      'total-desc': (a, b) => orderTotal(b.o) - orderTotal(a.o),
      'total-asc': (a, b) => orderTotal(a.o) - orderTotal(b.o)
    }[st.sort] || ((a, b) => b.o.date.localeCompare(a.o.date));
    return list.sort(s);
  }
  function selectedOrderRows() {
    const rows = [];
    DATA.orders.forEach(o => o.items.forEach(([sku, q]) => {
      if (S.ba.orderSel[`${o.id}|${sku}`] && !product(sku).oos) rows.push({ sku, qty: orderQty(o.id, sku, q) });
    }));
    return rows;
  }
  function visibleProducts() {
    const s = {
      recent: (a, b) => b.last.localeCompare(a.last),
      often: (a, b) => b.times - a.times || b.last.localeCompare(a.last),
      name: (a, b) => product(a.sku).name.localeCompare(product(b.sku).name),
      'price-asc': (a, b) => product(a.sku).price - product(b.sku).price
    }[st.sort] || ((a, b) => b.last.localeCompare(a.last));
    return prodRows.filter(r => { const p = product(r.sku); return matches(p, st.q) && passesFilters(p, st.filters); }).sort(s);
  }
  const selectedProductRows = () => prodRows.filter(r => S.ba.prodSel[r.sku] && !product(r.sku).oos).map(r => ({ sku: r.sku, qty: pQty(r) }));

  function ordersHtml() {
    const all = visibleOrders();
    const shown = all.slice(0, st.pages * DATA.pageSize.orders);
    if (!all.length) return `<div class="empty"><b>No matching orders</b>Try an order number or a product name.</div>`;
    let lastDate = '';
    const out = shown.map(({ o, items }) => {
      const head = o.date !== lastDate ? `<div class="date-head">${fmtLongDay(o.date)}</div>` : '';
      lastDate = o.date;
      const open = st.open.includes(o.id);
      const inStock = items.filter(([sku]) => !product(sku).oos);
      const nSel = inStock.filter(([sku]) => S.ba.orderSel[`${o.id}|${sku}`]).length;
      const lim = DATA.pageSize.orderItems;
      const showAll = st.omore.includes(o.id);
      const its = showAll ? items : items.slice(0, lim);
      return `${head}<section class="order">
        <div class="order-head">
          ${checkbox(triState(nSel, inStock.length), `data-act="order-sel" data-oid="${o.id}" ${inStock.length ? '' : 'disabled'}`, `Select all items in order ${o.id}`)}
          <button type="button" class="toggle" data-act="order-toggle" data-oid="${o.id}" aria-expanded="${open}" aria-controls="ob-${o.id}">
            <span class="t"><u>Order #${o.id}</u><span class="m">${plural(o.items.length, 'item')} · ${money(orderTotal(o))}</span></span>
            ${open ? ICON.up(20) : ICON.down(20)}
          </button>
        </div>
        ${open ? `<div class="order-body" id="ob-${o.id}">
          ${its.map(([sku, q]) => compactCard(product(sku), { key: `${o.id}|${sku}`, qty: orderQty(o.id, sku, q), sel: !!S.ba.orderSel[`${o.id}|${sku}`], detail: `SKU ${sku} · Last ordered ${q}` })).join('')}
          ${items.length > its.length ? `<button type="button" class="more-link" data-act="order-more" data-oid="${o.id}">Show ${items.length - its.length} more items</button>` : ''}
        </div>` : ''}
      </section>`;
    }).join('');
    return `<div class="items">${out}</div>${all.length > shown.length ? `<button type="button" class="more-link" data-act="load-more">Load more</button>` : ''}`;
  }

  function productsHtml() {
    const rows = visibleProducts();
    const shown = rows.slice(0, st.pages * DATA.pageSize.products);
    const selectable = rows.filter(r => !product(r.sku).oos);
    const nSel = selectable.filter(r => S.ba.prodSel[r.sku]).length;
    return `<div class="toolbar">
        ${checkbox(triState(nSel, selectable.length), `data-act="all" ${selectable.length ? '' : 'disabled'}`, 'Select all')}
        <span>Select all (${rows.length})</span><span class="grow"></span><span class="n">${Object.values(S.ba.prodSel).filter(Boolean).length} selected</span>
      </div>
      ${rows.length ? `<div class="items">${shown.map(r => itemCard(product(r.sku), { key: r.sku, qty: pQty(r), sel: !!S.ba.prodSel[r.sku], trash: false, extra: `Last bought ${fmtDay(r.last)} · ${r.times}×` })).join('')}</div>
      ${rows.length > shown.length ? `<button type="button" class="more-link" data-act="load-more">Load more</button>` : ''}`
      : `<div class="empty"><b>No matches</b>Try a different search or clear the filters.</div>`}`;
  }

  window.rerender = () => {
    const sel = view === 'orders' ? selectedOrderRows() : selectedProductRows();
    const total = sel.reduce((a, r) => a + product(r.sku).price * r.qty, 0);
    const pool = view === 'orders' ? prodRows.length : visibleProducts().length;
    mount(`${siteHeader()}
      <main class="content">
        ${backLink()}
        <div class="title-row"><h1 class="grow">${esc(COPY.buyAgainTitle)}</h1><span class="tag">${esc(COPY.defaultTag)}</span></div>
        <p class="sub">${esc(view === 'orders' ? COPY.ordersSubtitle : COPY.productsSubtitle)}</p>
        <div class="segmented" role="group" aria-label="Buy Again view">
          <button type="button" data-act="view" data-view="orders" aria-pressed="${view === 'orders'}">Past orders</button>
          <button type="button" data-act="view" data-view="products" aria-pressed="${view === 'products'}">Products</button>
        </div>
        ${field({ id: 'search', label: view === 'orders' ? COPY.ordersSearchLabel : COPY.productsSearchLabel, placeholder: view === 'orders' ? COPY.ordersSearchPlaceholder : COPY.productsSearchPlaceholder, value: st.q, icon: true, clear: true, attrs: 'enterkeyhint="search"' })}
        <div class="tools-row">${sortSelect('sort', view === 'orders' ? COPY.orderSorts : COPY.productSorts, st.sort)}${filterButton(sheetUrl(withParams(`filter.html?list=buy-again&view=${view}`, { q: view === 'products' ? st.q : null, ...filterParams(st.filters) })), filterCount(st.filters))}</div>
        ${view === 'products' ? chipsRow(st.filters, pool, prodRows.length) : chipsRow(st.filters, visibleOrders().length, DATA.orders.length).replace(/(\d+) of (\d+)/, '$1 of $2 orders')}
        ${view === 'orders' ? ordersHtml() : productsHtml()}
      </main>
      <div class="sticky-bar"><button type="button" class="btn btn-primary btn-block" data-act="to-bag" ${sel.length ? '' : 'disabled'}>${esc(COPY.addSelectedToBag)} · ${money(total)}</button></div>`);
  };
  rerender();

  const orderItem = k => { const [oid, sku] = k.split('|'); const o = DATA.orders.find(x => x.id === oid); return { oid, sku, last: o.items.find(i => i[0] === sku)[1] }; };
  const model = view === 'orders' ? {
    qty: k => { const r = orderItem(k); return orderQty(r.oid, r.sku, r.last); },
    setQty: (k, n) => { S.ba.orderQty[k] = n; commit(); rerender(); },
    toggle: k => { S.ba.orderSel[k] = !S.ba.orderSel[k]; commit(); rerender(); },
    remove: () => {}
  } : {
    qty: k => S.ba.prodQty[k] || prodRows.find(r => r.sku === k).lastQty,
    setQty: (k, n) => { S.ba.prodQty[k] = n; commit(); rerender(); },
    toggle: k => { S.ba.prodSel[k] = !S.ba.prodSel[k]; commit(); rerender(); },
    remove: () => {}
  };

  app().onclick = e => {
    const t = e.target.closest('[data-act]');
    if (!t || itemClick(t, model)) return;
    const a = t.dataset.act, oid = t.dataset.oid;
    if (a === 'view' && t.dataset.view !== view) location.replace(`buy-again.html?view=${t.dataset.view}`);
    if (a === 'order-toggle') { st.open = st.open.includes(oid) ? st.open.filter(x => x !== oid) : [...st.open, oid]; sync(); rerender(); }
    if (a === 'order-more') { st.omore.push(oid); sync(); rerender(); }
    if (a === 'order-sel') {
      const o = DATA.orders.find(x => x.id === oid);
      const items = o.items.filter(([sku]) => !product(sku).oos && passesFilters(product(sku), st.filters));
      const on = !items.every(([sku]) => S.ba.orderSel[`${oid}|${sku}`]);
      items.forEach(([sku]) => { S.ba.orderSel[`${oid}|${sku}`] = on; });
      commit(); rerender();
    }
    if (a === 'all') {
      const rows = visibleProducts().filter(r => !product(r.sku).oos);
      const on = !rows.every(r => S.ba.prodSel[r.sku]);
      rows.forEach(r => { S.ba.prodSel[r.sku] = on; });
      commit(); rerender();
    }
    if (a === 'load-more') { st.pages++; sync(); rerender(); }
    if (a === 'clear') { st.q = ''; sync(); rerender(); $('#search').focus(); }
    if (a === 'chip') { st.filters[t.dataset.k] = st.filters[t.dataset.k].filter(v => v !== t.dataset.v); sync(); rerender(); }
    if (a === 'clear-filters') { st.filters = readFilters(new URLSearchParams()); sync(); rerender(); }
    if (a === 'to-bag') {
      const rows = view === 'orders' ? selectedOrderRows() : selectedProductRows();
      const n = addToBag(rows);
      rerender();
      toast(`${plural(n, 'item')} added to your bag`, viewBag);
    }
  };
  app().oninput = e => { if (e.target.id === 'search') { st.q = e.target.value; sync(); rerender(); } };
  app().onchange = e => {
    if (qtyChange(e, model)) return;
    if (e.target.id === 'sort') { st.sort = e.target.value; st.pages = 1; sync(); rerender(); }
  };
};

/* =========================================================
   Sheets
   ========================================================= */
/* Only the first render of a sheet page slides up; re-renders stay put */
let sheetShown = false;
const sheet = (header, body, footer = '', footerClass = '') => {
  const enter = !sheetShown; sheetShown = true;
  return `<div class="sheet${enter ? ' enter' : ''}" role="dialog" aria-modal="true">${header}<div class="sheet-body">${body}</div>${footer ? `<div class="sheet-footer ${footerClass}">${footer}</div>` : ''}</div>`;
};
const listOr404 = id => { const l = getList(id); if (!l) location.replace('hub.html'); return l; };

/* M-6 / M-6b · List actions */
PAGES['list-actions'] = () => {
  const l = listOr404(params.get('id')); if (!l) return;
  const id = encodeURIComponent(l.id);
  const opt = (go, label, cls = '') => `<button type="button" class="option ${cls}" data-go="${esc(go)}"><span class="grow">${esc(label)}</span>${ICON.right()}</button>`;
  mount(sheet(sheetHeader(l.name, l.isDefault ? 'List actions · default list' : 'List actions'),
    `<div class="options">
      ${opt(`bulk-add.html?list=${id}`, '+ Bulk Add')}
      ${opt(`upload.html?list=${id}&step=choose`, 'Upload a file')}
      ${l.isDefault ? '' : `<div class="gap" role="separator"></div>${opt(`rename-list.html?id=${id}`, 'Rename list')}${opt(`delete-list.html?id=${id}`, 'Delete list', 'danger')}`}
    </div>
    ${l.isDefault ? `<p class="detail">Default lists can't be renamed or deleted.</p>` : ''}`));
  app().onclick = e => { const b = e.target.closest('[data-go]'); if (b) swapSheet(b.dataset.go); };
};

/* M-7 · Selected items */
PAGES['selected-actions'] = () => {
  const l = listOr404(params.get('id')); if (!l) return;
  const skus = (params.get('skus') || '').split(',').filter(s => l.items.some(i => i.sku === s));
  const n = skus.length;
  const id = encodeURIComponent(l.id);
  mount(sheet(sheetHeader(`${plural(n, 'item')} selected`, l.name),
    `<div class="options">
      <button type="button" class="option" data-go="move-copy.html?id=${id}&mode=move&skus=${skus.join(',')}" ${n ? '' : 'disabled'}><span class="grow">Move selected</span>${ICON.right()}</button>
      <button type="button" class="option" data-go="move-copy.html?id=${id}&mode=copy&skus=${skus.join(',')}" ${n ? '' : 'disabled'}><span class="grow">Copy selected</span>${ICON.right()}</button>
      <div class="gap" role="separator"></div>
      <button type="button" class="option danger" data-act="remove" ${n ? '' : 'disabled'}><span class="grow">Remove selected</span></button>
    </div>`));
  app().onclick = e => {
    const b = e.target.closest('[data-go]');
    if (b) { swapSheet(b.dataset.go); return; }
    if (e.target.closest('[data-act="remove"]')) {
      const undo = undoList(l);
      l.items = l.items.filter(i => !skus.includes(i.sku));
      commit();
      closeSheet({ msg: n === 1 ? 'Item removed' : `${n} items removed`, action: undo });
    }
  };
};

/* List picker for Move / Copy selected */
PAGES['move-copy'] = () => {
  const l = listOr404(params.get('id')); if (!l) return;
  const mode = params.get('mode') === 'copy' ? 'copy' : 'move';
  const skus = (params.get('skus') || '').split(',').filter(s => l.items.some(i => i.sku === s));
  const others = S.lists.filter(x => x.id !== l.id);
  mount(sheet(sheetHeader(`${mode === 'move' ? 'Move' : 'Copy'} ${plural(skus.length, 'item')}`, 'Choose a list'),
    `<div class="options">${others.map(o => `<button type="button" class="option" data-to="${esc(o.id)}"><span class="grow">${esc(o.name)}${o.isDefault ? ` <span class="tag">${esc(COPY.defaultTag)}</span>` : ''}</span><span class="detail">${plural(o.items.length, 'item')}</span></button>`).join('')}</div>`));
  app().onclick = e => {
    const b = e.target.closest('[data-to]');
    if (!b) return;
    const dest = getList(b.dataset.to);
    const rows = l.items.filter(i => skus.includes(i.sku)).map(i => ({ sku: i.sku, qty: i.qty }));
    mergeIntoList(dest, rows);
    if (mode === 'move') l.items = l.items.filter(i => !skus.includes(i.sku));
    else l.items.forEach(i => { if (skus.includes(i.sku)) i.sel = false; });
    l.updated = 'Today';
    commit();
    closeSheet({ msg: `${plural(rows.length, 'item')} ${mode === 'move' ? 'moved' : 'copied'} to ${dest.name}` });
  };
};

/* Name sheets: rename and create share validation */
function nameSheet({ title, subtitle, value, okLabel, stub, onSave, selfId }) {
  let error = '';
  const draw = () => mount(sheet(sheetHeader(title, subtitle),
    `${stub ? `<span class="note-stub">${esc(COPY.notDesignedYet)}</span>` : ''}
     ${field({ id: 'name', label: 'List name', placeholder: 'e.g. Monthly Stock', value, error, attrs: 'maxlength="40" enterkeyhint="done"' })}
     <p class="detail">Up to 40 characters.</p>`,
    `<button type="button" class="btn btn-secondary" data-act="close">Cancel</button><button type="button" class="btn btn-primary" data-act="ok">${esc(okLabel)}</button>`, 'split'));
  draw();
  setTimeout(() => { const f = $('#name'); if (f) f.focus(); }, 210);
  const save = () => {
    const v = value.trim();
    error = !v ? 'Give your list a name.' : S.lists.some(l => l.id !== selfId && l.name.toLowerCase() === v.toLowerCase()) ? 'You already have a list with this name.' : '';
    if (error) { draw(); $('#name').focus(); return; }
    onSave(v);
  };
  app().oninput = e => { if (e.target.id === 'name') value = e.target.value; };
  app().onkeydown = e => { if (e.target.id === 'name' && e.key === 'Enter') save(); };
  app().onclick = e => { if (e.target.closest('[data-act="ok"]')) save(); };
}

PAGES['rename-list'] = () => {
  const l = listOr404(params.get('id')); if (!l) return;
  if (l.isDefault) { mount(sheet(sheetHeader('Rename list'), `<p class="sheet-text">${esc(l.name)} is a default list. Default lists can't be renamed.</p>`)); return; }
  nameSheet({ title: 'Rename list', value: l.name, okLabel: 'Save', selfId: l.id, onSave: v => { l.name = v; l.updated = 'Today'; commit(); closeSheet({ msg: 'List renamed' }); } });
};

PAGES['create-list'] = () => {
  nameSheet({ title: 'Create a list', value: '', okLabel: 'Create', stub: true, onSave: v => {
    S.lists.push({ id: `${slug(v)}-${Date.now().toString(36).slice(-4)}`, name: v, isDefault: false, updated: 'Today', items: [] });
    commit();
    closeSheet({ msg: `${v} created` });
  } });
};

PAGES['delete-list'] = () => {
  const l = listOr404(params.get('id')); if (!l) return;
  if (l.isDefault) { mount(sheet(sheetHeader('Delete list'), `<p class="sheet-text">${esc(l.name)} is a default list. Default lists can't be deleted.</p>`)); return; }
  mount(sheet(sheetHeader('Delete list'),
    `<p class="sheet-text"><b>Delete ${esc(l.name)}?</b> This can't be undone.</p><p class="detail">${plural(l.items.length, 'item')} will be removed with it.</p>`,
    `<button type="button" class="btn btn-secondary" data-act="close">Cancel</button><button type="button" class="btn btn-secondary btn-danger-text" data-act="delete">Delete</button>`, 'split'));
  app().onclick = e => {
    if (!e.target.closest('[data-act="delete"]')) return;
    S.lists = S.lists.filter(x => x.id !== l.id);
    commit();
    closeSheet({ msg: `${l.name} deleted` }, 'hub.html');
  };
};

/* ---------- Bulk Add and Upload results (shared) ----------
   A row is { key, raw, qty, sel, row?, sku?, error? } */
function resolveSku(raw) {
  const t = String(raw).trim().toUpperCase();
  if (!t) return { error: DATA.invalidMessage };
  const full = t.startsWith('USA-') ? t : 'USA-' + t;
  if (DATA.errors[full]) return { error: DATA.errors[full] };
  if (DATA.catalog[full]) return { sku: full };
  return { error: DATA.invalidMessage };
}
function resultsHtml(rows, { fromFile } = {}) {
  const errs = rows.filter(r => r.error), items = rows.filter(r => !r.error);
  const selectable = items.filter(r => !product(r.sku).oos);
  const nSel = selectable.filter(r => r.sel).length;
  const count = fromFile ? `${plural(rows.length, 'row')}` : `${plural(rows.length, 'result')}`;
  return `<div class="results-head">
      ${checkbox(triState(nSel, selectable.length), `data-act="all" ${selectable.length ? '' : 'disabled'}`, 'Select all')}
      <span>Select all</span><span class="n">${fromFile ? '· ' : ''}${count}${errs.length ? ` · ${errs.length} need attention` : ''}</span>
    </div>
    ${errs.length ? `<div class="attn-summary" role="alert">${errs.length === 1 ? '1 entry needs attention. Update or remove it to add it.' : `${errs.length} entries need attention. Update or remove them to add them.`}</div>` : ''}
    ${errs.map(r => `<div class="err-row">
      <div class="line">
        ${checkbox(false, 'disabled', `Select ${r.raw}`)}
        ${field({ id: `fix-${r.key}`, label: r.row ? `Row ${r.row} · SKU / UPC` : 'SKU / UPC', value: r.raw, error: true, attrs: `data-fix="${esc(r.key)}" enterkeyhint="done"` })}
        <button type="button" class="trash" data-act="trash" data-key="${esc(r.key)}" aria-label="Remove ${esc(r.raw)}">${ICON.trash()}</button>
      </div>
      <div class="line">${stepper(r.qty, r.key, { compact: true })}<span class="msg">${esc(r.error)}</span></div>
    </div>`).join('')}
    <div class="results">${items.map(r => compactCard(product(r.sku), { key: r.key, qty: r.qty, sel: r.sel, detail: `${r.row ? `Row ${r.row} · ` : ''}SKU ${r.sku} · ${product(r.sku).meta}`, trash: true })).join('')}</div>`;
}
function resultsFooter(list, rows) {
  const sel = rows.filter(r => !r.error && r.sel && !product(r.sku).oos);
  const total = sel.reduce((a, r) => a + product(r.sku).price * r.qty, 0);
  return `<button type="button" class="btn btn-secondary btn-block" data-act="to-list" ${sel.length ? '' : 'disabled'}>Add to ${esc(list.name)}</button>
    <button type="button" class="btn btn-primary btn-block" data-act="to-bag" ${sel.length ? '' : 'disabled'}>Add to Bag · ${money(total)}</button>`;
}
function finishResults(a, list, rows) {
  const sel = rows.filter(r => !r.error && r.sel && !product(r.sku).oos).map(r => ({ sku: r.sku, qty: r.qty }));
  if (!sel.length) return;
  if (a === 'to-list') { mergeIntoList(list, sel); commit(); closeSheet({ msg: `${plural(sel.length, 'item')} added to ${list.name}` }); }
  if (a === 'to-bag') { addToBag(sel); closeSheet({ msg: `${plural(sel.length, 'item')} added to your bag`, action: viewBag }); }
}

/* M-8 / M-9 · Bulk Add. The text box is the source of truth; rows are derived from it. */
PAGES['bulk-add'] = () => {
  const list = getList(params.get('list')) || getList('quick-order');
  let text = params.get('q') || '';
  const qty = {}, picked = {}; // results start unselected
  const tokens = () => text.split(/[\s,;]+/).filter(Boolean);
  function rows() {
    const out = new Map();
    tokens().forEach(raw => {
      const r = resolveSku(raw);
      const key = r.sku || 'raw:' + raw.toUpperCase();
      if (out.has(key)) { if (!qty[key]) out.get(key).qty++; return; }
      out.set(key, { key, raw, sku: r.sku, error: r.error, qty: qty[key] || 1, sel: !r.error && !!picked[key] });
    });
    const all = [...out.values()];
    return [...all.filter(r => r.error), ...all.filter(r => !r.error)];
  }
  const sync = () => history.replaceState(null, '', withParams(pageFile() + location.search, { q: text || null }));
  window.rerender = () => {
    const rs = rows();
    mount(sheet(sheetHeader('Bulk Add', `Adding to ${list.name}`),
      `${field({ id: 'bulk', label: 'SKUs or UPCs', placeholder: 'e.g. 486160, 049301, 819886', value: text, clear: true, attrs: 'enterkeyhint="go" autocapitalize="characters"' })}
       <p class="detail" style="margin-top:-8px">${esc(COPY.bulkHint)}</p>
       ${rs.length ? resultsHtml(rs) : `<div class="empty"><span class="circle"></span><b>${esc(COPY.bulkEmptyTitle)}</b>${esc(COPY.bulkEmptyBody)}</div>`}`,
      resultsFooter(list, rs), 'stacked'));
  };
  rerender();
  setTimeout(() => { if (!text) $('#bulk').focus(); }, 210);
  const replaceToken = (from, to) => { text = tokens().map(t => t.toUpperCase() === from.toUpperCase() ? to : t).filter(Boolean).join(', '); };
  const keyRaw = k => k.startsWith('raw:') ? k.slice(4) : null;
  const model = {
    qty: k => rows().find(r => r.key === k).qty,
    setQty: (k, n) => { qty[k] = n; rerender(); },
    toggle: k => { picked[k] = !picked[k]; rerender(); },
    remove: k => {
      const raw = keyRaw(k);
      text = tokens().filter(t => raw ? t.toUpperCase() !== raw : resolveSku(t).sku !== k).join(', ');
      sync(); rerender();
    }
  };
  let timer;
  app().oninput = e => {
    if (e.target.id === 'bulk') { const v = e.target.value; clearTimeout(timer); timer = setTimeout(() => { text = v; sync(); rerender(); }, 300); }
  };
  app().onkeydown = e => {
    if (e.target.id === 'bulk' && e.key === 'Enter') { clearTimeout(timer); text = e.target.value; sync(); rerender(); }
    if (e.target.dataset.fix && e.key === 'Enter') e.target.blur();
  };
  app().onchange = e => {
    if (qtyChange(e, model)) return;
    const k = e.target.dataset.fix;
    if (k) { const v = e.target.value.trim(); replaceToken(keyRaw(k), v); sync(); rerender(); }
  };
  app().onclick = e => {
    const t = e.target.closest('[data-act]');
    if (!t || itemClick(t, model)) return;
    const a = t.dataset.act;
    if (a === 'clear') { text = ''; sync(); rerender(); $('#bulk').focus(); }
    if (a === 'all') { const rs = rows().filter(r => !r.error && !product(r.sku).oos); const on = !rs.every(r => r.sel); rs.forEach(r => { picked[r.key] = on; }); rerender(); }
    if (a === 'to-list' || a === 'to-bag') finishResults(a, list, rows());
  };
};

/* M-10 / M-11 · Upload a file */
PAGES.upload = () => {
  const list = getList(params.get('list')) || getList('quick-order');
  const id = encodeURIComponent(list.id);
  const U = DATA.upload;

  if (params.get('step') !== 'review') {
    let chosen = params.get('file') === '1';
    const draw = () => mount(sheet(sheetHeader('Upload a file', `Adding to ${list.name}`),
      `<div class="req"><b>Before you upload</b><ul>${COPY.uploadRules.map(r => `<li>${esc(r)}</li>`).join('')}</ul><button type="button" class="link-btn" data-act="template">${esc(COPY.templateLink)}</button></div>
       <button type="button" class="drop" data-act="pick">
         ${chosen ? `<b>${esc(U.fileName)}</b><span>${esc(U.fileSize)} · ${U.rows.length} rows</span>` : `<b>Tap to choose a CSV file</b><span>or drag and drop it here</span>`}
       </button>
       ${chosen ? `<button type="button" class="link-btn" style="align-self:center" data-act="unpick">Choose a different file</button>` : ''}`,
      `<button type="button" class="btn btn-secondary" data-act="close">Cancel</button><button type="button" class="btn btn-primary" data-act="upload" ${chosen ? '' : 'disabled'}>Upload</button>`, 'split'));
    draw();
    app().onclick = e => {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const a = t.dataset.act;
      if (a === 'template') toast(COPY.templateToast);
      if (a === 'pick') { chosen = true; history.replaceState(null, '', withParams(pageFile() + location.search, { file: '1' })); draw(); }
      if (a === 'unpick') { chosen = false; history.replaceState(null, '', withParams(pageFile() + location.search, { file: null })); draw(); }
      if (a === 'upload' && chosen) swapSheet(`upload.html?list=${id}&step=review`);
    };
    return;
  }

  /* Review step: rows from the simulated file, numbered from the first data row */
  const rows = U.rows.map(([raw, q], i) => ({ key: 'r' + (i + 1), row: i + 1, raw, qty: q, sel: false }));
  const resolved = () => rows.map(r => { const x = resolveSku(r.raw); return { ...r, sku: x.sku, error: x.error, sel: r.sel && !x.error }; })
    .sort((a, b) => (b.error ? 1 : 0) - (a.error ? 1 : 0) || a.row - b.row);
  const find = k => rows.find(r => r.key === k);
  window.rerender = () => {
    const rs = resolved();
    mount(sheet(sheetHeader('Upload a file', `Adding to ${list.name} · from ${U.fileName}`),
      `<div class="title-row"><span class="file-chip">${esc(U.fileName)} · ${plural(U.rows.length, 'row')}</span><span class="grow"></span><button type="button" class="link-btn" data-act="replace">Replace file</button></div>
       ${rs.length ? resultsHtml(rs, { fromFile: true }) : `<div class="empty"><b>No rows left</b>Replace the file to start again.</div>`}`,
      resultsFooter(list, rs), 'stacked'));
  };
  rerender();
  const model = {
    qty: k => find(k).qty,
    setQty: (k, n) => { find(k).qty = n; rerender(); },
    toggle: k => { find(k).sel = !find(k).sel; rerender(); },
    remove: k => { rows.splice(rows.indexOf(find(k)), 1); rerender(); }
  };
  app().onkeydown = e => { if (e.target.dataset.fix && e.key === 'Enter') e.target.blur(); };
  app().onchange = e => {
    if (qtyChange(e, model)) return;
    const k = e.target.dataset.fix;
    if (k) { const r = find(k); r.raw = e.target.value.trim(); rerender(); }
  };
  app().onclick = e => {
    const t = e.target.closest('[data-act]');
    if (!t || itemClick(t, model)) return;
    const a = t.dataset.act;
    if (a === 'replace') swapSheet(`upload.html?list=${id}&step=choose`);
    if (a === 'all') { const rs = resolved().filter(r => !r.error && !product(r.sku).oos); const on = !rs.every(r => r.sel); rs.forEach(r => { find(r.key).sel = on; }); rerender(); }
    if (a === 'to-list' || a === 'to-bag') finishResults(a, list, resolved());
  };
};

/* M-12 · Filter. Options and counts come from the current list, not the catalog. */
PAGES.filter = () => {
  const target = params.get('list') || 'quick-order';
  const isBA = target === 'buy-again';
  const l = isBA ? null : getList(target);
  if (!isBA && !l) { location.replace('hub.html'); return; }
  const pool = isBA ? buyAgainProducts().map(r => r.sku) : l.items.map(i => i.sku);
  const q = params.get('q') || '';
  const filters = readFilters(params);
  const open = new Set(['brand']);
  let brandQ = '';
  const groups = COPY.filterGroups.map(([key, label]) => ({ key, label, options: facetOptions(pool, key) })).filter(g => g.options.length);
  const count = () => pool.filter(s => matches(product(s), q) && passesFilters(product(s), filters)).length;

  window.rerender = () => {
    const chips = Object.entries(filters).flatMap(([k, vals]) => vals.map(v => `<span class="chip">${esc(filterLabel(k, v))}<button type="button" class="x" data-act="chip" data-k="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(filterLabel(k, v))}">✕</button></span>`)).join('');
    mount(sheet(sheetHeader('Filter', isBA ? COPY.buyAgainTitle : l.name),
      `<section class="sel-filters" aria-label="Selected Filters">
         <div class="head"><span>Selected Filters</span>${filterCount(filters) ? `<button type="button" class="link-btn" data-act="clear-all">Clear all</button>` : ''}</div>
         ${chips ? `<div class="chips-row">${chips}</div>` : `<span class="detail">No filters selected yet.</span>`}
       </section>
       <div>${groups.map(g => {
         const isOpen = open.has(g.key);
         const opts = g.key === 'brand' && brandQ ? g.options.filter(o => o.label.toLowerCase().includes(brandQ.toLowerCase())) : g.options;
         const n = filters[g.key].length;
         return `<div class="acc">
           <button type="button" class="acc-head" data-act="acc" data-k="${g.key}" aria-expanded="${isOpen}" aria-controls="acc-${g.key}">
             <span class="grow">${esc(g.label)}${n ? ` <span class="sum">· ${n} selected</span>` : ''}</span>${isOpen ? ICON.minus() : ICON.plus()}
           </button>
           ${isOpen ? `<div class="acc-body" id="acc-${g.key}">
             ${g.key === 'brand' ? field({ id: 'brand-q', label: 'Brand', placeholder: 'Search a brand', value: brandQ, icon: true, clear: true }) : ''}
             <div class="opt-list">${opts.map(o => `<button type="button" class="opt" role="checkbox" aria-checked="${filters[g.key].includes(o.value)}" data-act="opt" data-k="${g.key}" data-v="${esc(o.value)}"><span class="cb"></span><span class="grow">${esc(o.label)}</span><span class="cnt">${o.count}</span></button>`).join('') || '<span class="detail">No brands match.</span>'}</div>
           </div>` : ''}
         </div>`;
       }).join('')}</div>`,
      `<button type="button" class="btn btn-secondary" data-act="clear-all">Clear all</button><button type="button" class="btn btn-primary" data-act="show">Show ${count()} items</button>`, 'split'));
  };
  rerender();
  app().oninput = e => { if (e.target.id === 'brand-q') { brandQ = e.target.value; rerender(); } };
  app().onclick = e => {
    const t = e.target.closest('[data-act]');
    if (!t) return;
    const a = t.dataset.act, k = t.dataset.k, v = t.dataset.v;
    if (a === 'acc') { open.has(k) ? open.delete(k) : open.add(k); rerender(); }
    if (a === 'opt') { filters[k] = filters[k].includes(v) ? filters[k].filter(x => x !== v) : [...filters[k], v]; rerender(); }
    if (a === 'chip') { filters[k] = filters[k].filter(x => x !== v); rerender(); }
    if (a === 'clear-all') { Object.keys(filters).forEach(key => { filters[key] = []; }); rerender(); }
    if (a === 'clear' && t.dataset.for === 'brand-q') { brandQ = ''; rerender(); $('#brand-q').focus(); }
    if (a === 'show') {
      const tgt = isBA ? 'buy-again' : 'list:' + target;
      try { sessionStorage.setItem(APPLY_KEY, JSON.stringify({ target: tgt, filters })); } catch (err) {}
      if (history.length > 1) closeSheet();
      else closeSheet(null, withParams(params.get('return') || (isBA ? 'buy-again.html' : `list.html?id=${encodeURIComponent(target)}`), filterParams(filters)));
    }
  };
};

/* ---------- Boot ---------- */
(function boot() {
  const page = document.body.dataset.page;
  (PAGES[page] || PAGES.hub)();
  showFlash();
})();
