import { images, videos } from './media'

export const standardSizes = ['50', '52', '54', '56', '57']

// Product fields:
// price in OMR.
// shayla: { price, detail?, size? }: an optional shayla for `price` OMR. With `detail` ('color' or
//   'fabric'; labels in copy.*.shaylaDetails) the customer can describe it once it is selected;
//   `size` names a fixed shayla size (labels in copy.*.shaylaSizes). The two can be combined (A2).
// colorOnRequest: show the "color can be changed on request" note under the garment color.
// gallery: real photos of the garment; the first is the photo used on cards and collection strips.
//   `view` picks each photo's alt text from copy.*.galleryAlt.
// views: the product page gallery, in order. The first view is the fullest view of the garment.
//   `view` names the view option (copy.*.viewLabels) and `alt` the photo's alt text
//   (copy.*.galleryAlt). On short phones the photo box is shorter than the 4:5 photos, so each view
//   can set its crop (`position`, CSS object-position) and, for full-length shots that `cover`
//   would cut, `fit: 'contain'`.
// video: offered as the last view on the product page, loaded only when the shopper reaches it and
//   played silently on a loop without browser controls (the files have no audio track).
export const products = [
  {
    code: 'A1',
    category: 'occasion',
    price: 36,
    shayla: { price: 2, detail: 'color' },
    colorOnRequest: true,
    gallery: [
      { view: 'main', image: images.a1Main },
      { view: 'fit', image: images.a1Fit },
      { view: 'detail', image: images.a1Detail },
    ],
    views: [
      { view: 'full', alt: 'door', image: images.a1Door, position: '50% 45%' },
      { view: 'worn', alt: 'fit', image: images.a1Fit, fit: 'contain' },
      { view: 'closeup', alt: 'detail', image: images.a1Detail },
    ],
    video: videos.a1,
  },
  {
    code: 'A2',
    category: 'occasion',
    price: 48,
    shayla: { price: 3, size: 'liso', detail: 'color' },
    colorOnRequest: true,
    gallery: [
      { view: 'main', image: images.a2Main },
      { view: 'detail', image: images.a2Detail },
      { view: 'full', image: images.a2Door },
    ],
    views: [
      { view: 'full', alt: 'full', image: images.a2Door, position: '50% 100%' },
      { view: 'bodice', alt: 'main', image: images.a2Main, position: '50% 30%' },
      { view: 'closeup', alt: 'detail', image: images.a2Detail },
    ],
    video: videos.a2,
  },
  {
    code: 'B1',
    category: 'occasion',
    price: 43,
    shayla: { price: 2, detail: 'fabric' },
    colorOnRequest: true,
    gallery: [
      { view: 'main', image: images.b1Main },
      { view: 'front', image: images.b1Front },
      { view: 'detail', image: images.b1Detail },
    ],
    // No full-length photo of B1 yet: the seated photo shows the most of the garment.
    views: [
      { view: 'worn', alt: 'main', image: images.b1Main, position: '50% 40%' },
      { view: 'front', alt: 'front', image: images.b1Front, position: '50% 35%' },
      { view: 'closeup', alt: 'detail', image: images.b1Detail },
    ],
  },
  {
    code: 'B2',
    category: 'everyday',
    price: 32,
    shayla: { price: 2, detail: 'color' },
    colorOnRequest: true,
    gallery: [
      { view: 'main', image: images.b2Main },
      { view: 'detail', image: images.b2Detail },
    ],
    views: [
      { view: 'full', alt: 'main', image: images.b2Main, fit: 'contain' },
      { view: 'closeup', alt: 'detail', image: images.b2Detail },
    ],
    video: videos.b2,
  },
]

export const productByCode = (code) => products.find((product) => product.code === code)

// Each product page has its own address: /a1, /a2, /b1 and /b2 (public/404.html lists them too).
export const productRoute = (product) => product.code.toLowerCase()
export const productByRoute = (route) => products.find((product) => productRoute(product) === route)
