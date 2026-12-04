# CosmoProf Quick Order Revamp: Clickable Prototype Brief

Context file for Claude Code. It describes the clickable prototype in `index.html` (attached alongside this file), the design decisions behind it, and how to keep iterating on it.

## 1. Background

- **Product:** CosmoProf (B2B beauty supply for salon professionals), web experience.
- **Story:** UX-1089, discovery for Quick Order / Reorder and Lists.
- **Problem found in discovery:**
  - On web, Quick Order and Lists are two separate, disconnected experiences.
  - The Quick Order list can't be saved and disappears after "Add All to Bag".
  - Lists live only under My Account and are hard to find, name and manage.
  - "Add All Items to Bag" empties the list.
  - "Save for Later" is a confusing link plus dropdown that actually moves items between lists.
- **North Star:** the CosmoProf mobile app, which already unifies Quick Order and Lists. Its patterns include select all, bulk add to bag, lists that stay full after adding to bag, and toasts with a "Go to bag" link.
- **Goal of the prototype:** a clickable, greyscale, wireframe-fidelity version of the redesigned web Quick Order section, for stakeholder review and an unmoderated usability test.

## 2. Files

| File | What it is |
|---|---|
| `index.html` | The whole prototype: one self-contained HTML file with inline CSS and vanilla JS. No build step, no dependencies except the Jost font from Google Fonts. |
| `QUICK_ORDER_PROTOTYPE.md` | This brief. |

**To run:** open `index.html` in a browser, or serve the folder (for example `npx serve .`).

## 3. Constraints to keep

- **Single file, vanilla JS, no framework, no build.** The file is also published as a hosted page that runs in a sandboxed frame.
- **Sandbox rules:**
  - No downloads started by the page.
  - No `alert` / `confirm` / `prompt`.
  - No external fetches.
  - Routing uses plain hash names only (`#hub`, `#bulk`, `#list-monthly-stock`), never `#/path`.
- **Wireframe fidelity:**
  - Greyscale only. Red (`#b31a1a`) is used solely for errors and out-of-stock.
  - Font: Jost.
  - No real product images; grey placeholders show brand initials.
- **State is in memory and resets on reload.** The only persisted value is the Buy Again list/table view choice, kept in `localStorage` with try/catch.
- **Copy:** use "CosmoProf" (never "BSG"). Avoid em dashes in UI copy.

## 4. Screens and routes

| Route | Screen |
|---|---|
| `#hub` | Quick Order hub (default) |
| `#list-<id>` | List detail, e.g. `#list-monthly-stock`, `#list-quick-order`, `#list-favorites` |
| `#bulk` | Bulk Add (also shows file upload results) |
| `#buy-again` | Buy Again, list or table view |
| `#bag` | Simple shopping bag (end of the prototype; checkout disabled) |

The upload flow, Add items flow, create, rename and delete list flows, and clear list are modals, not routes.

### 4.1 Hub (`#hub`)

- **Breadcrumb, title, subtitle.**
- **Three entry tiles:** Bulk Add, Buy Again, Upload a File.
  - This is Option A. Option B, two tiles with "Upload a file" inside Bulk Add, exists in the Figma file but isn't built.
- **"My Lists" section** with "+ Create New List" (modal with name validation: required, unique, up to 40 characters).
- **List cards:**
  - Each card shows name, a "Default list" badge for Quick Order and Favorites, item count, up to 5 thumbnails plus a "+N" tile, "Updated" date, and "Add all to Bag".
  - Adding to the bag never empties the list.
  - Clicking a card opens the list.

### 4.2 List detail (`#list-<id>`)

- **Title row:**
  - List name and a "Default list" badge if it's a system list.
  - A ••• button with Rename list and Delete list (red, with a confirmation modal). Both are disabled for default lists, with an explanation.
  - "+ Add items" button on the right.
- **Meta line:** "N items · N units · Updated X".
- **Controls row:**
  - "Search this list by name, SKU or UPC" (matches each word separately).
  - Sort dropdown, 36px: Recently added, Name A to Z, Brand A to Z, Price low to high.
  - Filter icon button, 36px, with an "In stock only" popover.
- **Selection bar:**
  - Select all is tri-state (off / partial / on) and only counts in-stock items.
  - "N selected" text.
  - A ••• menu for selected items: Move to another list ›, Copy to another list ›, Remove from list (red, with undo). The submenus list the other lists plus "+ New list".
- **Item rows:**
  - Checkbox, image placeholder, brand (small caps), product name with ♥ if it's in Favorites.
  - "SKU · variant" line and stock status.
  - Unit price, quantity stepper, line total, and a trash icon (with undo).
- **Out of stock:** checkbox and stepper disabled and faded, red "Out of stock" label. The item can still be removed.
- **Sticky bottom bar:** "N items selected · N units · $total", the helper "Items stay in this list after you add them to the bag.", and the primary "Add selected to Bag" button.
- **Empty states:** one for an empty list (with "+ Add items") and one for no search matches.

### 4.3 Add items modal (from List detail)

- **Title:** "Add items to [List name]".
- **Search tab:**
  - Searches by name, SKU, UPC or variant (minimum 2 characters).
  - Each result has a checkbox, thumbnail, brand, name, "SKU · size", price and stepper. The stepper only turns on once the item is checked.
  - Items already in the list show an "Already in list" tag with a disabled checkbox.
  - Out-of-stock items can still be saved, with the note "Out of stock · you can still save it to the list".
- **Buy Again tab:** past purchases, same row pattern.
- **Paste SKUs tab:**
  - Textarea. Tokens are separated by commas, spaces or new lines, and an optional quantity follows a colon (`USA-049301:3`).
  - Unknown SKUs and color-line SKUs are reported inline.
- **Upload a file tab:** hands off to the Upload modal, targeted at this list.
- **Footer:** "N selected · N units", "Items are added to the list, not the bag.", Cancel, and "Add N items to list".

### 4.4 Bulk Add (`#bulk`)

- **"Add to:" dropdown** to pick the destination list (defaults to Quick Order).
- **Entry panel:**
  - "Product name, SKU or UPC" field, Qty field and Add button.
  - Suggestions appear as you type, with arrow-key and Enter support. They show exact shades and sizes with SKU, size and price, plus one "(all shades)" option for the color line.
  - Links: "Paste a list" (expands a textarea) and "Upload a file".
- **Lookup rules** (in `findSku`):
  - Exact SKU, then UPC (digits only), then the color-line SKU (`USA-M-…`), then the SKU without its prefix (`049301` becomes `USA-049301`).
- **Needs attention section** (red-bordered rows):
  - **SKU not found:** editable field, Retry, trash.
  - **Color line matched (e.g. USA-M-484010):** shade or size dropdown (out-of-stock options disabled), Add, trash. This fixes the app bug where a shade SKU resolved to the parent product at $0.00.
  - **Quantity 0 (from a file):** stepper, Add (disabled at 0), trash.
  - Rows that came from a file show "Row N ·" first.
- **Destination list section:**
  - "In your [List] list (N)" plus "Clear list" (confirmation modal, with undo).
  - Select all, item rows and a sticky "Add selected to Bag" bar. The bar notes how many items need attention.
  - Newly added in-stock items are selected automatically.

### 4.5 Upload a file (modal)

- **Requirements box:**
  - CSV only, up to 200 lines and 100 KB, two columns (SKU or UPC, and Quantity), use full SKUs for shades and sizes.
  - "Show the template" reveals the template text with a Copy button, since downloads are blocked in the sandbox.
- **"Add items to:" dropdown.**
- **Drop zone:** drag and drop or browse. It validates the extension and size and shows inline errors. "Use a sample file" loads a built-in demo CSV that includes good rows, a bad SKU, a color line and a zero quantity.
- **Upload button:** disabled until a file is chosen.
- **On upload:**
  - The CSV is parsed (rows without a numeric quantity are skipped, so the template's header rows are ignored).
  - Valid rows merge into the destination list.
  - Problems go to Needs attention.
  - The user lands on `#bulk` with an inline summary banner ("file.csv: X of Y rows added to List. N rows need attention…") instead of a blocking success modal.

### 4.6 Buy Again (`#buy-again`)

- **Controls:**
  - "Search your purchases by name, SKU or UPC" field and Filter (in stock only).
  - List/Table toggle (two joined 36px icon buttons).
  - Sort dropdown in **list view only**: Most recently bought, Most often bought, Name A to Z, Price low to high.
- **Selection bar:** tri-state select all, "N selected", and a ••• menu with "Add to a list ›" and "Add to a new list".
- **List view:** item rows with "Last bought Mon D · Bought N times". No trash icon, since these are purchase history, not a list.
- **Table view** (for high-volume pro buyers):
  - Columns: checkbox, Product (thumbnail, name, ♥, out-of-stock note), Brand, SKU, Variant (shade or size), Last bought, Bought (N×), Price, Qty, Total.
  - **Sorting is done only by clicking column headers.** The table view has no sort dropdown, by design. Clicking toggles ascending/descending, and the active column shows a chevron.
- **Sticky bar:** summary plus "Add selected to Bag", with the helper "Use ••• to save selected items to a list instead."

### 4.7 Bag (`#bag`)

- A simple list of what was added, with steppers and trash icons, a subtotal, and a disabled Checkout button. It's only there so testers see the result of their actions.

## 5. Shared patterns (keep consistent)

- **Sizes:**
  - Full-size buttons and main inputs: **44px**.
  - In-row controls (dropdowns, icon buttons, steppers, inline fields, Retry/Add in error rows): **36px**.
- **Buttons:** primary is black fill with white text; secondary is a white fill with a black 1px border.
- **Dropdowns:** real `<select>` styled with a chevron icon. Never a "▾" text character.
- **Checkboxes:** custom `.cb` with three states (`on`, `mid`, off). Disabled for out-of-stock items.
- **Overflow menus:** ••• icon button opening a popover. Destructive items are red and separated by a divider. Submenus replace the popover content.
- **Toasts:** top-right, auto-dismiss after 6 seconds, always offering the next step ("View Bag", "Undo", "Open list").
- **Counts:** always show items (product lines) and units separately, e.g. "3 items selected · 11 units · $145.72". The current web site counts units as "items", which is wrong.
- **Hearts:** show Favorites status only and aren't clickable, per Taleah's direction for Bulk Add and Buy Again. Toggling favorites is an open question (see section 8).
- **Default lists:** Quick Order and Favorites can't be renamed or deleted.
- **Adding to the bag never removes items from a list.**

## 6. Data model (in `index.html`)

- `P`: the product catalog. Each product has `{sku, brand, name, variant, price, stock, master, upc}`. About 22 sample products from real CosmoProf brands (Schwarzkopf IGORA Royal, Wella Koleston Perfect, Virtue, Olaplex, Framesi, Malibu C, Matrix, GIBS, CHI, Gamma+). Prices are sample values.
- `M`: color lines and multi-size products (`USA-M-484010` IGORA Royal, `USA-M-819800` Koleston Perfect, `USA-M-310000` Virtue Recovery Shampoo), with `kind: 'shade' | 'size'`.
- `S.lists`: `{id, name, sys, upd, items:[{sku, qty, added}]}`. Two system lists plus Monthly Stock, Weekly Color Bar and Retail Shelf.
- `S.buys`: purchase history `{sku, last (ISO date), times, qty}`.
- `S.bag`, `S.sel` (list and Bulk Add selection), `S.baSel` (Buy Again selection), `S.issues` (Needs attention rows), `S.upload` (last upload summary).
- **Helpers:**
  - `hit()`: multi-word search.
  - `findSku()`: SKU, UPC and color-line lookup.
  - `parseSkus()`: pasted lists.
  - `mergeInto()`: adds to a list, summing quantities.
  - `addToBag()`: skips out-of-stock items and offers undo.
- **Rendering:** each view has a `render*()` function that rebuilds `#app` with template strings. Events are handled with one `onclick` per view using `data-*` attributes. All dynamic text goes through `esc()`.

## 7. Known simplifications

- No real images, header search, mega menu, account, checkout or authentication.
- Filters are only "In stock only". The Figma wireframes also floated Category and Brand filters, which aren't built.
- The Favorites heart can't be toggled.
- No mobile-specific layout beyond basic wrapping. The Figma file has a 390px hub (screen 1M) that isn't built here.
- "Notify me when available" for out-of-stock items isn't built (it was removed from the wireframes).

## 8. Open questions for stakeholders (Sarah, Taleah, Craig, Lisa)

1. Should out-of-stock items be allowed into lists? The prototype allows it.
2. Should Favorites be toggled from Bulk Add and Buy Again, or only from the Favorites list? If toggling, use a toast with Undo.
3. Three entry tiles (Option A) vs two (Option B, upload inside Bulk Add).
4. Is there a maximum number of lists, or a rule on duplicate names? The prototype blocks duplicates.
5. Are lists shared across users on the same salon account?
6. Should Buy Again cover 12 months or the full history?
7. What happens to a list item when the product is discontinued?
8. Functional requirements and use cases from Madhavi's PO team before hi-fi.

## 9. Suggested next steps for Claude Code

- Build the mobile web layout (390px), following the Figma 1M hub and the app patterns.
- Add Option B of the hub behind a toggle (e.g. `#hub-b`) for A/B testing.
- Add a short task script for an unmoderated UserTesting.com study. Candidate tasks:
  - Reorder your Monthly Stock.
  - Add a specific shade by SKU.
  - Fix an upload error.
  - Find and reorder a product bought in October.
  - Save two past purchases to a new list.
- When moving to hi-fi: swap the greyscale tokens for the Black Label Foundations library (CosmoProf's design system; not Dye, which is Sally Beauty's).
