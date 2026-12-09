# Viscose Design

Front-end storefront for **Viscose Design**, focused on occasion and everyday mukhawars.

## Current scope

- Arabic / English interface, mirrored layouts for right-to-left and left-to-right
- Real garment photography and short product videos; the brand's plum, gold, ivory, cream and sand palette for everything else
- Home hero: one photo of each design in the same frame, turning on its own, A2, A1, B1, B2 and round
  again, each fully in view for 2 s with a 350 ms crossfade between them (`src/HeroGallery.jsx`). A2
  shows at once and each next photo loads while the one before it is on screen; a photo that fails to
  load, or is still loading 6 s after its turn (12 s for A2, which loads with the page), is passed
  over, so the loop never stalls. A small text button under the photo pauses and plays it. With
  reduced motion it starts paused
- Occasion collection: A1 (36 OMR), A2 (48 OMR), B1 (43 OMR)
- Everyday collection: B2 (32 OMR)
- Sizes: 50, 52, 54, 56, 57 + custom size
- Customer-entered preferred color, with optional shayla per product
- A page per design at its own shareable address: `/a1`, `/a2`, `/b1` and `/b2` (`?view=closeup`
  opens on the embroidery close-up; the close-up tiles link there). All four use one template
  (`src/ProductPage.jsx`, `src/product-page.css`). On a phone the first screen holds the name, a
  "see the embroidery" shortcut, the photo, every view and a pinned order bar; on desktop the photo
  sits beside the details. Product cards open these pages, and each page links the other designs.
  `public/404.html` and `src/clean-routing.js` list the same addresses
- Views: A1 full piece, on the model, close-up, video; A2 full piece, bodice and sleeves, close-up,
  video; B1 on the model (the seated photo, until a full-length photo is available), front, close-up;
  B2 full piece, close-up, video. A video plays silently on a loop once its view is open, with a
  pause / play button and no browser controls; with reduced motion it waits for Play
- No size is preselected: the order bar guides the shopper to the sizes first, and a custom size
  asks them to confirm they will send their measurements on WhatsApp
- Product details list the embroidery, the color, the fabric and "Made to order. Delivery
  available." Each piece's fabric, as the store confirmed it, is in `confirmedFabric` in
  `src/copy.js`; a piece without one shows no fabric row. There is no length row, since each piece
  is made to order. What the store has not confirmed (such as the size chart) is shown as
  pending, never filled in
- One order for the whole site, kept in this browser (`src/order.js`, localStorage key
  `viscose-order`): it survives a reload and stays in step across open tabs. The order panel shows
  each line, the items subtotal (pieces and shaylas), a note that delivery is available and that
  the tailoring time, delivery fee and order total are confirmed on WhatsApp, and a preview of the
  WhatsApp message, which ends by asking the store to confirm those three. Nothing is sent until the
  shopper presses Send in WhatsApp
- Instagram link
- Responsive layout for desktop and mobile; on phones and tablets the header keeps the logo,
  language switch and order bag on one row, with all six page links in a three-by-two grid below
  (on product pages below 900 px the links wait behind a Menu button in that row, so the photo
  keeps the first screen; they open as a panel over the page and close with the button, Escape,
  a tap outside, the order bag or a page change)
- Touch feedback (`src/press-feedback.js`): the moment a finger touches a product, collection or
  close-up card, a header page link or a filter chip, it lifts slightly with a soft gold glow, which
  clears on release or as soon as the touch becomes a scroll; the glow alone with reduced motion,
  and the same glow with an outline for keyboard focus on cards

## Run locally

```bash
npm install
npm run dev
```

The Content Security Policy in `index.html` blocks the inline styles Vite injects in development, so
check layout with a production build:

```bash
npm run build
npm run preview
```

## Media

Product media lives in `src/assets/media/` and is listed in `src/media.js`; `src/products.js` assigns
it to each product. All files were made from copies of the original shoot files:

- Photos: 4:5 crops, colour checked against neutral surfaces in each scene, Display P3 colour kept,
  WebP at 240, 640 and 1080 px wide (served through `srcset`), with EXIF and GPS removed.
- Videos: H.264, 720 × 900, 30 fps, no audio track, fast-start MP4; poster is the clip's first frame.

| Product | Main photo | Other photos | Video |
|---|---|---|---|
| A1 | IMG_2710 (seated) | IMG_2714 (full length), IMG_2710 (bodice and cuffs close-up) | IMG_2703 (0–5.3 s) |
| A2 | IMG_2724 frame at 1.35 s (replaces the A2.PNG screenshot) | IMG_2726 (yoke close-up), IMG_2722 frame at 0.5 s (full length) | IMG_2724 (1–11 s) |
| B1 | B1.HEIC (seated) | IMG_2668 (front), IMG_2668 (rope-cord yoke close-up) | — |
| B2 | B2.HEIC (at the door) | IMG_2778 (panel, cuffs and lace) | IMG_2784 (0–4.45 s) |

Editorial photos: the home hero gallery opens on the IMG_2724 frame at 1.35 s (`hero-a2`, A2 on its
hanger at the carved arch: the beaded yoke, sleeves and scalloped cuffs), then shows A1 on its hanger
in a doorway (IMG_2666, `a1-door`), B1 from the front (`b1-front`) and B2 at the door (`b2-main`),
A1 and B2 enlarged around the bodice so the embroidery reads as clearly as A2's. The About page
uses IMG_2666 (`a1-door`) too.

On phones and tablets each Collections card is one frosted-glass row (like the home hero card) with a
single photo, a taller 2:3 crop at 320 and 480 px wide: `a2-cover` (the IMG_2724 frame, hanger to below the cuffs) for Occasion and
`b2-cover` (B2.HEIC, closer on the garment, from the scarf to below the knee) for Everyday. Desktop
keeps the full photo strips.

Favicons (`public/favicon.ico` with 16, 32 and 48 px, `favicon-16x16.png`, `favicon-32x32.png`) show
the plum monogram from the header logo (`src/logoData.js`) on the brand's gold, so the icon stays
visible on light and dark browser tabs. The lettering is left out at these sizes, and the strokes it
interrupted are reconnected along their own direction and weight (straight for the arms and the
crossing stroke, a matching curve for the swash), so the monogram reads as one continuous shape;
the 16 px icon uses slightly heavier strokes so the thin ones hold up. `apple-touch-icon.png`
(180 px) carries the full mark with the lettering.

The site is intentionally front-end only. Orders are passed to WhatsApp rather than stored in a backend database.
