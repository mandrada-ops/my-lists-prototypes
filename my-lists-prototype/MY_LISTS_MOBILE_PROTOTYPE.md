# My Lists (formerly Quick Order) · Mobile clickable prototype · Handoff for Claude Code

**Project:** CosmoProf web redesign of Quick Order and Lists (UX-1089, discovery).
**What to build:** a clickable, stateful prototype of the **mobile web** experience (390px wide), based on the Figma page **Wireframes V4**.
**Owner:** Mauricio (UX). Stakeholders: Taleah, Sarah.
**Figma file:** https://www.figma.com/design/bl12WmUE7PESqo2xgrPMzt/Quick-Order-Revamp (page "Wireframes V4", section "Mobile · My Lists (390px)" plus section "Buy Again · Past orders…").

> Writing rule for every piece of UI copy and every comment: never use em dashes. Use commas, periods, colons or the middle dot ( · ) instead. Always say "CosmoProf", never "BSG".

---

## 1. Goals of the prototype

1. Let stakeholders tap through every mobile flow end to end on a phone or a desktop browser.
2. Feel real: selections, quantities, totals, hearts, filters, sort and toasts update live.
3. Stay a wireframe: greyscale, no brand colors, no real product photos (grey thumbnails).
4. Be easy to change: all copy and seed data live in one shared data file.

## 2. Tech requirements

- **Multi-page, one HTML file per section.** Each screen or full-screen sheet is its own `.html` file. Shared CSS and JS live in `assets/`. No build step, no frameworks, no external JS libraries (vanilla JS only).
- **File structure:**

```
my-lists-prototype/
  index.html            → redirects to hub.html
  hub.html              → M-1 · My Lists hub
  list.html             → M-2, M-3, M-5 and filtered state M-13 (?id=quick-order | favorites | monthly-stock | weekly-color-bar)
  buy-again.html        → M-4b Past orders (default) and M-4 Products (?view=orders | products)
  list-actions.html     → M-6 (user list) and M-6b (default list) (?id=…)
  selected-actions.html → M-7 · Selected items (?id=…)
  move-copy.html        → list picker for Move / Copy selected (?id=…&mode=move|copy)
  rename-list.html      → rename sheet (?id=…)
  delete-list.html      → delete confirmation sheet (?id=…)
  create-list.html      → stub for the hub "+" (not designed yet)
  bulk-add.html         → M-8 empty and M-9 results (?list=…)
  upload.html           → M-10 upload and M-11 review (?list=…&step=choose|review)
  filter.html           → M-12 · Filter (?list=…)
  assets/
    styles.css          → tokens, layout, all component styles
    data.js             → seed DATA object (section 7) and copy strings
    state.js            → load/save state, selectors (totals, counts, filters)
    components.js       → render helpers: header, sheet header, item cards, inputs, chips, toasts, icons
    app.js              → per-page boot: reads data-page on <body> and wires that page
    icons.svg           → chevron down/up/right, sliders, trash, search, plus
```

- **Each page** loads the same assets (`styles.css`, then `data.js`, `state.js`, `components.js`, `app.js`) and declares itself with `<body data-page="list">`. Keep page markup minimal; render from data so copy stays in one place.
- **Navigation:** plain links and query params between pages. "< Back to My Lists" links to `hub.html`. Closing a sheet (✕, Cancel) returns to the page that opened it: use `history.back()` when there is history, otherwise go to the `return` query param (e.g. `bulk-add.html?list=monthly-stock&return=list.html%3Fid%3Dmonthly-stock`).
- **Shared state across pages:** persist state in `localStorage` (key `mylists-proto-v1`), wrapped in try/catch with an in-memory fallback. Seed from `data.js` on first load. Add a small "Reset prototype" link in the hub footer that clears it.
- **Cross-page toasts:** when an action closes a sheet (e.g. "Add to Bag"), write a one-time flash message to `sessionStorage`; the next page shows it as a toast on load and clears it.
- **Transient UI state** (which order is expanded, search text, sort, filters) lives in the URL query string so it survives refresh and back. Filters reset when leaving the list, per the rules in section 5.
- **Sheet pages** animate in (slide up 200ms) on load and have no site header.
- **Local preview:** opening files directly (`file://`) should work, but recommend `python3 -m http.server` from the project folder since some browsers limit `localStorage` on `file://`.
- **Fonts:** Google Fonts `Jost` (400, 500, 600, 700) for all UI. `Inter` only for glyph icons (♥ ♡ ✕). Fallback: system sans-serif.
- **Viewport:** content is a 390px wide phone column. On wider screens, center it in a light grey page (#EDEDED) with a subtle device outline. On a real phone it fills the screen.
- **No `alert()`, `confirm()` or downloads.** Use toasts and sheet pages instead. "Download the template (CSV)" just shows a toast.
- **Accessibility basics:** real `<button>` and `<a>` elements, visible focus rings, `aria-expanded` on accordions, `aria-pressed` on toggles, inputs with labels, a unique `<title>` per page.

## 3. Visual language (wireframe greyscale)

| Token | Value |
|---|---|
| Ink (text, borders, primary fill) | `#1F1F1F` |
| Secondary text | `#737373` |
| Tertiary text / placeholder | `#8C8C8C` |
| Divider | `#E0E0E0` |
| Card border | `#D9D9D9` |
| Subtle fill (toolbar, striped rows) | `#F2F2F2` / `#F5F5F5` |
| Thumbnail placeholder | `#E0E0E0` |
| Error red | `#D12626` (text and 2px error borders), error card bg `#FFF7F7` |
| Out-of-stock red | `#B31A1A` |
| Radius | 6px controls, 8px cards, 16-18px chips |
| Page padding | 16px left and right |

**Sizes (important, keep consistent):**
- Full-size buttons, inputs, dropdowns, the Filter button and the segmented toggle: **44px** tall.
- Controls inside rows (quantity stepper, trash, ••• buttons): **36px**.
- Checkbox: 20px.

**Header (all list screens and hub):** 56px black bar: hamburger (3 lines) left, "COSMO PROF" wordmark (Jost Bold 18, white), spacer, search icon (circle), "Bag (N)" (white). Bag count reflects items added during the session.

**Full-screen sheets:** mobile web cannot use drawers or bottom sheets. Every overlay (list actions, selected items, Bulk Add, Upload, Filter) is a **full-screen sheet**: white, no site header, Sheet header at top (title, optional subtitle, ✕ on the right, bottom divider), scrollable body, optional sticky footer. Slide up on open (200ms), slide down on close.

## 4. Components to build (mirror the Figma components)

1. **Button/Primary** (black fill, white text) and **Button/Secondary** (white, 1.5px ink border). 44px, radius 6. Disabled = 40% opacity.
2. **Button/Overflow (•••)**: 36px square, 1px border, radius 6.
3. **Button/Filter**: outlined, sliders icon + "Filter", 44px. Shows a black count badge (20px circle, white number) on its top-right corner when filters are applied.
4. **Dropdown (Sort By)**: floating label "Sort By" sitting on the top border, value text, chevron. Use a native `<select>` styled to match, or a full-screen sheet with options.
5. **Input (floating label)**: 44px, 1.5px ink border, radius 6, label sits on the top border (12px, on white). States: Default, Error (2px red border, red label), Placeholder vs Filled. Optional leading search icon and trailing clear ✕.
6. **Segmented control** "Past orders | Products": 44px, ink border, active segment black with white text.
7. **Chip** (removable filter chip): 36px, radius 18, fill `#EDEDED`, label + ✕.
8. **Tag "Default list"**: black fill, white text, 12px, radius 10.
9. **Icon/Chevron**: stroked chevron icon, Down, Up and Right. **Never use text characters for chevrons.**
10. **Item Card/Mobile**: see section 6.
11. **Item Card/Compact**: used inside Bulk Add and Upload results and inside open orders. Checkbox, 48px thumb, brand, name, detail line, heart, stepper (96px), line total.
12. **List Card/Mobile**: hub card. Name + optional Default list tag, meta line, row of four 36px thumbs + "+N", chevron right.
13. **Bulk Add/Error row**: red-bordered card. Checkbox (off), SKU/UPC input in Error state, quantity stepper, trash, red message below.
14. **Order/Date header** and **Order/Header** (open/closed), see Buy Again.
15. **Toast**: black pill at the bottom above the sticky bar, white text, optional action link (e.g. "Undo", "View Bag"), auto-dismiss after 4s.
16. **Sticky bar**: white, top shadow, 16px padding, holds one full-width primary button.

## 5. Screens and routes

Frame IDs below link into Figma: `https://www.figma.com/design/bl12WmUE7PESqo2xgrPMzt/Quick-Order-Revamp?node-id=<id with - instead of :>`

| Page | Screen | Figma frame |
|---|---|---|
| `hub.html` | M-1 · My Lists hub | 138:14784 |
| `list.html?id=quick-order` | M-2 · Quick Order (default list) | 138:14797 |
| `list.html?id=favorites` | M-3 · Favorites (default list) | 138:14825 |
| `buy-again.html` (default `view=orders`) | M-4b · Buy Again · Past orders | 138:15123 |
| `buy-again.html?view=products` | M-4 · Buy Again · Products | 138:14880 |
| `list.html?id=monthly-stock` (and any user list) | M-5 · List detail | 138:14853 |
| `list-actions.html?id=monthly-stock` | M-6 · List actions (user list) | 138:14907 |
| `list-actions.html?id=quick-order` | M-6b · List actions (default list) | 138:15112 |
| `selected-actions.html?id=…` | M-7 · Selected items | 138:14921 |
| `bulk-add.html?list=…` | M-8 / M-9 · Bulk Add (empty, results) | 138:14936, 138:14947 |
| `upload.html?list=…&step=choose` / `step=review` | M-10 / M-11 · Upload a file | 138:14966, 138:14975 |
| `filter.html?list=…` | M-12 · Filter | 138:14992 |
| `list.html?id=monthly-stock&brand=…` | M-13 · Filtered list | 138:15034 |
| `rename-list.html`, `delete-list.html`, `move-copy.html`, `create-list.html` | supporting sheets (see below) | not in Figma |

The Buy Again toggle switches between `?view=orders` and `?view=products` with `location.replace` so it doesn't pile up history. The Filter sheet's "Show N items" returns to `list.html` with the chosen filters in the query string (e.g. `&brand=schwarzkopf-professional,wella`).

### M-1 · My Lists hub
- Breadcrumb "Home / My Lists" (the hub is the only screen with a breadcrumb).
- Title row: "My Lists" (30px Medium) with a **+** button on the right (36px, opens "Create new list", see Open items).
- Subtitle: "Reorder fast from your lists, your past purchases or a file."
- List cards, in this order: Quick Order (Default list, 24 items · Updated Nov 24), Favorites (Default list, 6 items · Updated Nov 24), Buy Again (Default list, 48 items · Last order Nov 3), Monthly Stock (12 items · Updated Nov 3), Weekly Color Bar (8 items · Updated Nov 24).
- Tapping a card opens that list. Buy Again opens **Past orders** first.

### List screens: M-2 Quick Order, M-3 Favorites, M-5 Monthly Stock (and Weekly Color Bar)
Top to bottom:
1. "< Back to My Lists" link (13px, underlined, black). Goes to the hub.
2. Title row: list name (28px Medium), "Default list" tag on default lists, spacer, ••• button (list actions).
3. Meta line: "12 items · Updated Nov 3".
4. Search input, floating label "Search this list", placeholder "Name, SKU or UPC". Filters items live by brand, name or SKU (match every typed word).
5. Row: Sort By dropdown (fills width) + Filter button.
6. Applied filter chips row (only when filters are on): "6 of 12", chips, "Clear all".
7. Selection toolbar (48px, grey fill): tri-state checkbox + "Select all (N)", spacer, "N selected", ••• (selected items actions, disabled when nothing is selected).
8. Item cards.
9. "Show N more items" link (reveals the rest).
10. Sticky bar: "Add selected to Bag · $TOTAL". Disabled when nothing is selected.

**Mobile list screens do NOT show "Upload a file" or "+ Bulk Add" buttons.** Those live in the ••• list actions sheet.

Sort options (list screens): Recently added (default), Name A to Z, Brand A to Z, Price low to high, Price high to low.

### List actions sheets
- **M-6, user-created lists:** title = list name, subtitle "List actions". Options: "+ Bulk Add", "Upload a file", divider, "Rename list", "Delete list" (red).
- **M-6b, default lists (Quick Order, Favorites):** subtitle "List actions · default list". Options: "+ Bulk Add", "Upload a file" only. **Default lists can never be renamed or deleted.**
- Rename: full-screen sheet with a floating-label input prefilled with the name, footer Cancel + Save. Updates title, hub card and breadcrumbs.
- Delete: full-screen confirmation sheet ("Delete Monthly Stock? This can't be undone." Cancel + Delete in red text on secondary button). On delete go to hub and toast "Monthly Stock deleted".
- **Out of MVP, do not build:** Email list, Share list.

### M-7 · Selected items sheet
Title "N items selected". Options: "Move selected ›", "Copy selected ›" (both open a list picker sheet listing the user's other lists plus Quick Order and Favorites; selecting one shows a toast "3 items moved to Weekly Color Bar"), divider, "Remove selected" (red, removes from this list, toast with Undo).

### Buy Again
Segmented control under the subtitle switches views. Both views keep search, Sort By and Filter.

**M-4b · Past orders (default view)**
- Subtitle: "Your past orders. Open an order to reorder its items."
- Search label "Search your orders", placeholder "Order # or product".
- Sort options: Newest first (default), Oldest first, Order total high to low, Order total low to high.
- Orders grouped by date header ("Nov 04, 2026"). Each order is a card: checkbox, "Order #661005699" (underlined), meta "1 item · $35.92", chevron down/up. **No order status.**
- Tapping the order header expands it (accordion). Expanded order lists its items as Item Card/Compact with detail "SKU USA-338313 · Last ordered 1", heart, stepper prefilled with the quantity ordered last time, and line total. "Show 2 more items" reveals the rest.
- Order checkbox selects or clears all items in that order; it shows the indeterminate dash when only some are selected.
- "Load more" at the end.
- Sticky "Add selected to Bag · $48.18" (example state: two items checked in order #661005677).

**M-4 · Products view**
- Subtitle: "Every product you bought in the last 12 months, one row per product."
- Search label "Search your purchases". Sort options: Most recently bought (default), Most often bought, Name A to Z, Price low to high.
- Item cards show an extra line "Last bought Nov 3 · 6×". **No trash icon** on Buy Again (you can't remove purchase history).
- "Select all (48)", "Load more", sticky "Add selected to Bag".

Order data (from production):
- Nov 04, 2026: #661005699, 1 item, $35.92
- Nov 03, 2026: #661005679, 2 items, $62.32
- Nov 03, 2026: #661005677, 6 items, $125.55 (Color Lover Curl Define Conditioner ×1 $23.59, Blondes Wellness Remedy 12 Piece Box ×1 $24.59, FramColor 2001 10.00 Ultra Light Blonde ×3 $32.07, Scalp Therapy Treatment Box ×1 $27.99, plus 2 more)
- Oct 21, 2026: #660998812, 4 items, $88.40

### Bulk Add (M-8 empty, M-9 results)
- Opened from ••• list actions or (future) the hub. Sheet header "Bulk Add", subtitle "Adding to <List name>".
- Input, floating label "SKUs or UPCs", placeholder "e.g. 486160, 049301, 819886", clear ✕ when filled.
- Hint: "Separate SKUs or UPCs with commas or spaces to add several at once."
- Empty state: grey circle, "Your items will show up here", "Enter at least one SKU or UPC to start." Footer buttons disabled.
- On input (debounce 300ms, or on Enter), parse tokens and show results:
  - "Select all" row with "5 results · 2 need attention".
  - Red summary: "2 entries need attention. Update or remove them to add them."
  - Error rows first, then valid items (Item Card/Compact, checked).
- Footer, stacked: secondary "Add to <List name>", primary "Add to Bag · $TOTAL".
  - Add to list: closes, adds items to the list, toast "3 items added to Monthly Stock".
  - Add to Bag: closes, increments Bag count, toast "3 items added to your bag" with "View Bag" action. **Items stay in the list after adding to the bag.**
- Rows with errors are never added until fixed or removed. Editing an error row's SKU re-validates it.

**Production error cases (use these exactly):**
| Input | Message |
|---|---|
| `USA-4860` | Item is not currently available in your location. |
| `USA-549301` | The SKU/UPC is not valid. Update with a valid SKU/UPC. |

Any SKU in the catalog resolves (match with or without the `USA-` prefix, e.g. `486160` = `USA-486160`). Unknown SKUs show the "not valid" message. A shade picker is **out of scope** for the MVP.

### Upload a file (M-10, M-11)
- Sheet header "Upload a file", subtitle "Adding to <List name>".
- "Before you upload" box: CSV file, up to 200 lines and 100 KB; Two columns: SKU or UPC, and Quantity; Keep the header row from the template; link "Download the template (CSV)" (toast only).
- Drop zone (dashed). Tapping it simulates picking `monthly-restock.csv` (1.2 KB · 20 rows) and shows "Choose a different file". Footer: Cancel + Upload (Upload disabled until a file is chosen).
- Upload goes to the review sheet: subtitle "Adding to Monthly Stock · from monthly-restock.csv", file chip "monthly-restock.csv · 20 rows" + "Replace file", "Select all · 20 rows · 2 need attention", error rows labeled "Row 7 · SKU / UPC" and "Row 12 · SKU / UPC" with the same production messages, then items, footer "Add to Monthly Stock" + "Add to Bag · $812.40". Same outcomes and toasts as Bulk Add.

### Filter (M-12) and filtered list (M-13)
- Full-screen sheet, header "Filter" + ✕.
- "Selected Filters" with chips and "Clear all".
- Accordion groups mirroring the PLP: Brand (open), Customer Rating, Product Line, Color, Type, Benefit (closed). Expand/collapse with +/−.
- Brand group: floating-label input "Brand" / "Search a brand" (filters the options), checkbox rows with count badges, alternate rows striped.
- **Options and counts come from the items in the current list, not the catalog.** Hide groups with no matches.
- Sticky footer: "Clear all" (secondary) + "Show N items" (primary, live count). Show closes the sheet and applies.
- Filtered list (M-13): chips row under Sort/Filter, Filter button badge with the count, "Select all (6)", counts and totals recalculated. Removing a chip updates instantly. Filters reset when leaving the list. Search, sort and filters combine.

## 6. Item Card/Mobile (the core component)

Layout (358px wide, 12px padding, 8px radius, 1px border):
- Top row: checkbox · 64px thumb · info column · heart (♥ filled = favorite, ♡ = not).
- Info column: BRAND (11px, caps, grey) · Name (15px Medium, max 2 lines, ellipsis) · Meta "SKU USA-486160 · 4-00 · 60 ml" (12px grey) · Price "$9.20 ea" (13px grey) · optional extra line (Buy Again "Last bought …") · optional "Out of stock" (red).
- Bottom row: stepper (104×36: −, qty, +) on the left · line total (15px SemiBold) and trash (36px) on the right.

Rules:
- **Hearts on every list.** Tapping ♡/♥ toggles favorite anywhere. On non-Favorites lists the item stays. On the Favorites list, unhearting removes the row with a toast "Removed from Favorites" + "Undo".
- **Out of stock:** checkbox disabled and dimmed to 35% (cannot be selected), stepper dimmed to 35% and disabled, red "Out of stock" line. Excluded from "Select all".
- Stepper min 1, max 99. Changing quantity updates the line total, and the sticky bar total if the item is selected.
- Trash removes the item from the list with an "Undo" toast. Not shown on Buy Again.
- "Add selected to Bag" never empties the list (this was a production bug; items must persist).

## 7. Data model (seed)

```js
const DATA = {
  bagCount: 3,
  favorites: ['USA-486160','USA-045020','USA-338313','USA-777104','USA-639202','USA-031483'],
  catalog: {
    'USA-486160': { brand:'SCHWARZKOPF PROFESSIONAL', name:'IGORA Royal Permanent Color Creme', meta:'4-00 · 60 ml', price:9.20 },
    'USA-049301': { brand:'VIRTUE', name:'Recovery Shampoo', meta:'8 fl oz', price:22.00 },
    'USA-819886': { brand:'WELLA', name:'Koleston Perfect 8/03 Light Blonde Natural Gold', meta:'2 oz', price:12.26 },
    'USA-045020': { brand:'OLAPLEX', name:'No. 4 Bond Maintenance Shampoo', meta:'8.5 fl oz', price:12.26 },
    'USA-039129': { brand:'GIBS GROOMING', name:'Styling Texture Powder', meta:'1 oz', price:6.30, oos:true },
    'USA-552210': { brand:'SALON CARE', name:'Embossed Foil Roll 500 ft', meta:'1 roll', price:18.99 },
    'USA-338313': { brand:'FRAMESI', name:'Color Lover Curl Define Conditioner', meta:'1 L', price:23.59 },
    'USA-639202': { brand:'CHI', name:'Luxury Black Seed Gentle Cleansing Shampoo', meta:'12 fl oz', price:9.49, oos:true },
    'USA-015601': { brand:'FRAMESI', name:'FramColor 2001 10.00 Ultra Light Blonde', meta:'2 fl oz', price:10.69 },
    'USA-777104': { brand:'MALIBU C', name:'Blondes Wellness Remedy 12 Piece Box', meta:'12 ct', price:24.59 },
    'USA-777106': { brand:'MALIBU C', name:'Scalp Therapy Treatment Box', meta:'12 ct', price:27.99 },
    // add more filler products so lists reach their stated counts
  },
  errors: {
    'USA-4860': 'Item is not currently available in your location.',
    'USA-549301': 'The SKU/UPC is not valid. Update with a valid SKU/UPC.'
  },
  lists: [
    { id:'quick-order', name:'Quick Order', isDefault:true, updated:'Nov 24', items:[ ['USA-049301',3,true], ['USA-045020',1,true], ['USA-552210',2,true], ['USA-039129',1,false] /* … 24 total */ ] },
    { id:'favorites', name:'Favorites', isDefault:true, items:[ ['USA-486160',6,true], ['USA-045020',2,true], ['USA-338313',1,false], ['USA-639202',1,false] /* … 6 total */ ] },
    { id:'monthly-stock', name:'Monthly Stock', isDefault:false, updated:'Nov 3', items:[ ['USA-486160',6,true], ['USA-049301',3,true], ['USA-819886',2,true], ['USA-039129',1,false] /* … 12 total */ ] },
    { id:'weekly-color-bar', name:'Weekly Color Bar', isDefault:false, updated:'Nov 24', items:[ /* 8 items */ ] }
  ],
  // item tuple: [sku, qty, selected]
  // Buy Again: orders as in section 5, products derived from orders (one row per SKU, lastBought, timesBought)
};
```

Totals must always equal the sum of selected, in-stock line totals. The Favorites list is derived from `favorites`.

## 8. Toasts and confirmations (copy)

- "3 items added to your bag" · action "View Bag"
- "3 items added to Monthly Stock"
- "Removed from Favorites" · "Undo"
- "Added to Favorites"
- "Item removed" · "Undo"
- "3 items moved to Weekly Color Bar" / "3 items copied to Weekly Color Bar"
- "Monthly Stock deleted"
- "Template downloaded" (simulated)

## 9. Open items (stub, don't invent)

- **"+" on the hub (Create new list):** not designed yet. Stub a full-screen sheet "Create a list" with a floating-label "List name" input and Cancel + Create. New list appears on the hub. Mark the sheet with a small grey "Not designed yet" note.
- **Bag page:** out of scope. "View Bag" just shows a toast "Bag is out of scope for this prototype".
- **Hamburger, search icon, PDP:** inert.
- **Item Order tab:** pending Quantum Metric data, not part of this prototype.

## 10. Acceptance checklist

- [ ] Every page in section 5 is its own HTML file, reachable by tapping, and back works (browser back, ✕/Cancel on sheets and "< Back to My Lists").
- [ ] State (selections, quantities, hearts, list contents, bag count) carries across pages and survives a refresh. "Reset prototype" restores the seed.
- [ ] Toasts triggered by closing a sheet appear on the page you land on.
- [ ] No drawers or bottom sheets anywhere. All overlays are full-screen sheets.
- [ ] Mobile list screens have no Upload or Bulk Add buttons. ••• shows them. Default lists show only those two.
- [ ] Email list and Share list do not appear.
- [ ] Hearts toggle on every list. Unhearting on Favorites removes the row with Undo.
- [ ] Out-of-stock items can't be selected and their stepper is dimmed.
- [ ] Select all, "N selected" and the bag total always match the checked items.
- [ ] Adding to the bag never removes items from a list.
- [ ] Bulk Add and Upload show the two production errors and block those rows.
- [ ] Filters: options and counts come from the current list, Filter badge shows the count, chips remove filters, filters reset on leaving.
- [ ] Buy Again opens on Past orders, toggles to Products, sorting works in both views, orders have no status.
- [ ] All chevrons are icons (SVG), not text characters.
- [ ] Sizes: 44px buttons, inputs, dropdowns and toggles; 36px in-row controls.
- [ ] Copy matches this brief exactly, with no em dashes.
