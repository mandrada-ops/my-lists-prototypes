# CosmoProf My Lists Prototype

This repository contains clickable, greyscale prototypes for the CosmoProf Quick Order and Lists redesign (UX-1089).

## Mobile My Lists

- `index.html`: redirects to the mobile prototype hub
- `my-lists-prototype/hub.html`: My Lists hub
- `my-lists-prototype/MY_LISTS_MOBILE_PROTOTYPE.md`: mobile handoff and specification
- `my-lists-prototype/assets/`: shared styles, seed data, state, components and app behavior

Open the published [mobile prototype](https://mandrada-ops.github.io/my-lists-prototypes/my-lists-prototype/hub.html), or serve the repository root locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/` or `http://localhost:8000/my-lists-prototype/hub.html`.

The prototype is designed around a 390px phone column and also works in a centered desktop frame. It uses plain HTML, CSS and vanilla JavaScript with no build step. State is transient or browser-local, and prototype flows do not submit orders or process payments.

## Desktop My Lists

The desktop views are separate prototype pages that share the mobile prototype's sample data and state:

- `my-lists-prototype/desktop.html`: desktop hub
- `my-lists-prototype/desktop-list.html`: desktop list detail
- `my-lists-prototype/desktop-buy-again.html`: desktop Buy Again

Open the published [desktop hub](https://mandrada-ops.github.io/my-lists-prototypes/my-lists-prototype/desktop.html), or visit `http://localhost:8000/my-lists-prototype/desktop.html` when serving locally.
