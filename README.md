# CosmoProf My Lists Prototypes

This repository contains two clickable, greyscale prototypes for the CosmoProf Quick Order and Lists redesign (UX-1089).

## Prototypes

### Desktop Quick Order

- `index.html`: desktop Quick Order hub and list experience
- `quick-order.html`: alternate Quick Order entry point
- `QUICK_ORDER_PROTOTYPE.md`: prototype brief and interaction model

Open `index.html` directly in a browser, or serve the repository root:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000/`.

### Mobile My Lists

- `my-lists-prototype/index.html`: redirects to the mobile prototype hub
- `my-lists-prototype/hub.html`: My Lists hub
- `my-lists-prototype/MY_LISTS_MOBILE_PROTOTYPE.md`: mobile handoff and specification
- `my-lists-prototype/assets/`: shared styles, seed data, state, components and app behavior

Serve the repository root and visit:

`http://localhost:8000/my-lists-prototype/hub.html`

The mobile prototype is designed around a 390px phone column and also works in a centered desktop frame.

## Shared behavior

Both prototypes use plain HTML, CSS and vanilla JavaScript with no build step. State is transient or browser-local, and prototype flows do not submit orders or process payments.
