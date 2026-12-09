import { useEffect, useMemo, useRef, useState } from 'react'
import LOGO_DATA_URL from './logoData'
import { hashForCleanLocation } from './clean-routing'
import { copy } from './copy'
import { images } from './media'
import {
  ORDER_STORAGE_KEY,
  addLine,
  categoryShort,
  changeQuantity,
  formatPrice,
  itemCount,
  itemsSubtotal,
  lineDetails,
  orderMessage,
  readSavedOrder,
  saveOrder,
} from './order'
import ProductPage from './ProductPage'
import { productByCode, productByRoute, productRoute, products } from './products'
import { whatsAppOrderUrl } from './whatsapp'

const WHATSAPP_NUMBER = '96892708027'
const INSTAGRAM_URL = 'https://www.instagram.com/viscose_design'
// The six pages in the header. Each design also has its own page at /a1, /a2, /b1 and /b2.
const routes = ['home', 'new', 'collections', 'about', 'fabrics', 'contact']

// The route as '#/route?query'. A first visit to a clean address such as /a2 normally arrives
// through public/404.html with the hash already set; servers that answer every path with the app
// (local dev) send it without one, and the path names the route instead.
const routeHash = () => (window.location.hash.startsWith('#/') ? window.location.hash : hashForCleanLocation())

function getRoute() {
  const raw = routeHash().replace(/^#\/?/, '').split('?')[0].toLowerCase()
  return routes.includes(raw) || productByRoute(raw) ? raw : 'home'
}

const getQuery = () => new URLSearchParams(routeHash().split('?')[1] || '')
const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

function Logo({ compact = false }) {
  return (
    <img
      className={`brand-logo${compact ? ' brand-logo--compact' : ''}`}
      src={LOGO_DATA_URL}
      alt="Viscose Design"
    />
  )
}

function Arrow() {
  return <span className="arrow" aria-hidden="true">↗</span>
}

function BagIcon() {
  return (
    <svg className="bag-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d="M6 8h12l-1 12H7L6 8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

// Three lines while the menu is closed, a cross while it is open.
function MenuIcon({ open }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        d={open ? 'M6.5 6.5l11 11M17.5 6.5l-11 11' : 'M4.5 7h15M4.5 12h15M4.5 17h15'}
        fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
      />
    </svg>
  )
}

// Responsive photo: every processed width is in srcSet, and `sizes` describes the slot it fills.
function Picture({ image, alt, sizes, className, eager = false }) {
  return (
    <img
      className={className}
      src={image.src}
      srcSet={image.srcSet}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
    />
  )
}

// Each card links to its design's page.
function ProductCard({ product, t }) {
  const main = product.gallery[0]
  const price = product.price == null ? t.priceSoon : formatPrice(product.price)
  return (
    <article className="product-card">
      <a className="product-card__link" href={`#/${productRoute(product)}`} aria-label={t.cardLabel(product.code, price)}>
        <span className="product-card__media">
          <Picture
            image={main.image}
            alt={t.galleryAlt[product.code].main}
            sizes="(max-width: 979px) 46vw, 290px"
          />
          {product.video && (
            <span className="product-card__badge"><span aria-hidden="true">▶</span> {t.videoBadge}</span>
          )}
        </span>
        <span className="product-card__meta">
          <span className="product-card__category">{product.category === 'occasion' ? t.occasion : t.everyday}</span>
          <span className="product-card__code">{product.code}</span>
          {product.price == null
            ? <span className="product-card__price">{t.priceSoon}</span>
            : <bdi className="product-card__price">{formatPrice(product.price)}</bdi>}
        </span>
      </a>
    </article>
  )
}

function ProductGrid({ items, t }) {
  return (
    <div className="product-grid">
      {items.map((product) => <ProductCard key={product.code} product={product} t={t} />)}
    </div>
  )
}

// Close-up tiles; each opens its design's page on the close-up view.
function DetailTiles({ codes, t }) {
  return (
    <div className="detail-grid">
      {codes.map((code) => {
        const product = productByCode(code)
        const closeup = product.views.find((item) => item.view === 'closeup')
        return (
          <figure className="detail-tile" key={code}>
            <a className="detail-tile__media" href={`#/${productRoute(product)}?view=closeup`} aria-label={t.viewProduct(code)}>
              <Picture
                image={closeup.image}
                alt={t.galleryAlt[code][closeup.alt]}
                sizes="(max-width: 699px) 78vw, (max-width: 1099px) 46vw, 400px"
              />
            </a>
            <figcaption><span className="detail-tile__code">{code}</span>{t.detailCaptions[code]}</figcaption>
          </figure>
        )
      })}
    </div>
  )
}

function OrderSteps({ t, onStart, showHeading = true }) {
  return (
    <section className="band band--cream">
      <div className={`shell order${showHeading ? '' : ' order--steps-only'}`}>
        {showHeading && (
          <div className="order__heading">
            <p className="eyebrow">{t.orderEyebrow}</p>
            <h2>{t.orderTitle}</h2>
          </div>
        )}
        <ol className="order__steps">
          {t.orderSteps.map(([number, title, text]) => (
            <li key={number}>
              <span>{number}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </li>
          ))}
        </ol>
        <button className="button button--primary order__button" type="button" onClick={onStart}>{t.orderButton}</button>
      </div>
    </section>
  )
}

function InstagramBand({ t }) {
  return (
    <section className="band band--plum">
      <div className="shell instagram">
        <div>
          <p className="eyebrow">{t.instagramEyebrow}</p>
          <h2>{t.instagramTitle}</h2>
          <p>{t.instagramText}</p>
        </div>
        <a className="button button--light" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">{t.instagram} <Arrow /></a>
      </div>
    </section>
  )
}

// The whole card is one link. Desktop shows a strip of the collection's photos beside the copy; on
// phones and tablets the card is one compact row, and the photo with a `phone` crop stands in for the
// collection (a taller crop swapped in by <picture>) while the rest of the strip is hidden.
function CollectionCard({ href, number, title, text, pictures, t }) {
  return (
    <a className="collection-card" href={href}>
      <span className={`collection-card__media collection-card__media--${pictures.length}`}>
        {pictures.map(({ image, alt, phone }) => {
          const photo = <Picture key={image.src} image={image} alt={alt} sizes="(max-width: 899px) 31vw, 250px" />
          if (!phone) return photo
          return (
            <picture key={image.src} className="collection-card__cover">
              <source
                media="(max-width: 899px)"
                srcSet={phone.srcSet}
                sizes="(max-width: 329px) 112px, (max-width: 505px) 34vw, 172px"
                width={phone.width}
                height={phone.height}
              />
              {photo}
            </picture>
          )
        })}
      </span>
      <span className="collection-card__body">
        <span className="collection-card__number">{number}</span>
        <span className="collection-card__title">{title}</span>
        <span className="collection-card__text">{text}</span>
        <span className="text-link">{t.viewCollection} <Arrow /></span>
      </span>
    </a>
  )
}

// One line of the order: the shopper's choices with the current price, in the current language.
function OrderLine({ item, t, onQuantity, onRemove }) {
  const product = productByCode(item.code)
  const thumb = product.views[0].image
  return (
    <article className="order-line">
      <img src={thumb.src} srcSet={thumb.srcSet} sizes="72px" width={thumb.width} height={thumb.height} alt="" loading="lazy" decoding="async" />
      <div>
        <p className="order-line__title">{t.productName(item.code)} · {categoryShort(product, t)}</p>
        <ul>
          {lineDetails(item, t).map(([label, value, kind]) => (
            <li key={label}>{label}: {kind === 'price' ? <bdi>{value}</bdi> : value}</li>
          ))}
        </ul>
        <div className="order-line__actions">
          <div className="quantity-controls" role="group" aria-label={t.quantity}>
            <button type="button" onClick={() => onQuantity(-1)}>−</button>
            <span>{item.quantity}</span>
            <button type="button" onClick={() => onQuantity(1)}>+</button>
          </div>
          <button className="remove-button" type="button" onClick={onRemove}>{t.remove}</button>
        </div>
      </div>
    </article>
  )
}

function App() {
  const [lang, setLang] = useState('ar')
  const [page, setPage] = useState(getRoute)
  const [collectionFilter, setCollectionFilter] = useState(() => getQuery().get('collection'))
  const [viewParam, setViewParam] = useState(() => getQuery().get('view'))
  // The order is shared by every page and kept in this browser (see order.js).
  const [order, setOrder] = useState(readSavedOrder)
  const [cartOpen, setCartOpen] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const previewRef = useRef(null)
  const headerRef = useRef(null)
  const menuButtonRef = useRef(null)

  const t = copy[lang]
  const rtl = lang === 'ar'
  const pageProduct = productByRoute(page)
  const cartCount = useMemo(() => itemCount(order), [order])
  const subtotal = useMemo(() => itemsSubtotal(order), [order])

  useEffect(() => {
    const onHashChange = () => {
      setPage(getRoute())
      setCollectionFilter(getQuery().get('collection'))
      setViewParam(getQuery().get('view'))
      setMenuOpen(false)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', onHashChange)
    if (!window.location.hash) window.location.hash = hashForCleanLocation()
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const pageName = pageProduct ? t.productName(pageProduct.code) : t.nav[routes.indexOf(page)] || 'Viscose Design'
    document.title = `${pageName} — Viscose Design`
  }, [page, pageProduct, t])

  // Product pages keep focused fields clear of the order bar (see product-page.css).
  useEffect(() => {
    document.documentElement.classList.toggle('viscose-product-page', Boolean(pageProduct))
  }, [pageProduct])

  useEffect(() => {
    saveOrder(order)
  }, [order])

  // Another tab changed the order (for example a design opened from a shared link): follow it.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === ORDER_STORAGE_KEY || event.key === null) setOrder(readSavedOrder())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (previewOpen) previewRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }, [previewOpen])

  // The page menu on phone-width product pages closes with Escape (focus returns to its button),
  // with a tap anywhere outside the header (the tap still does its own job, such as choosing a
  // view), when the page changes, and when the screen widens to the desktop header.
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButtonRef.current?.focus()
    }
    const onPointerDown = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false)
    }
    const desktop = window.matchMedia('(min-width: 900px)')
    const onWidth = () => {
      if (desktop.matches) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    desktop.addEventListener('change', onWidth)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
      desktop.removeEventListener('change', onWidth)
    }
  }, [menuOpen])

  const openCart = () => {
    setMenuOpen(false)
    setPreviewOpen(false)
    setCartOpen(true)
  }

  const addToOrder = (choice) => {
    setOrder((current) => addLine(current, choice))
    openCart()
  }

  const showPreview = () => {
    if (previewOpen) previewRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
    else setPreviewOpen(true)
  }

  // The message and the device-specific link come straight from the current order and language,
  // so both stay correct after quantity, item or language changes.
  const message = useMemo(() => orderMessage(order, t), [order, t])
  const whatsappUrl = useMemo(() => whatsAppOrderUrl(WHATSAPP_NUMBER, message), [message])

  const activeFilter = collectionFilter === 'occasion' || collectionFilter === 'everyday' ? collectionFilter : null
  const filteredProducts = activeFilter ? products.filter((item) => item.category === activeFilter) : products

  const renderPage = () => {
    if (pageProduct) {
      return (
        <ProductPage
          key={`${pageProduct.code}-${viewParam || ''}`}
          product={pageProduct}
          t={t}
          lang={lang}
          initialView={viewParam}
          onAdd={addToOrder}
          moreDesigns={(
            <section className="section shell product-more" aria-labelledby="more-designs-title">
              <div className="section-heading section-heading--small">
                <div><h2 id="more-designs-title">{t.otherDesigns}</h2></div>
                <a className="text-link" href="#/new">{t.seeAll} <Arrow /></a>
              </div>
              <ProductGrid items={products.filter((item) => item !== pageProduct)} t={t} />
            </section>
          )}
        />
      )
    }

    if (page === 'home') {
      return (
        <main className="page page--home">
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero__card shell">
              <div className="hero__copy">
                <h1 id="hero-title">{t.heroTitle}</h1>
                <p className="hero__line">{t.heroText}</p>
                <a className="button button--primary hero__button" href="#/new">{t.explore}</a>
              </div>
              <figure className="hero__media">
                <Picture image={images.heroA2} alt={t.heroAlt} sizes="(max-width: 899px) 88vw, 46vw" eager />
              </figure>
            </div>
          </section>

          <section className="values shell" aria-label={t.valuesLabel}>
            {t.values.map((value) => <span key={value}>{value}</span>)}
          </section>

          <section className="section shell" aria-labelledby="home-collection-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.newEyebrow}</p>
                <h2 id="home-collection-title">{t.homeCollectionTitle}</h2>
                <p>{t.homeCollectionText}</p>
              </div>
              <a className="text-link" href="#/new">{t.seeAll} <Arrow /></a>
            </div>
            <ProductGrid items={products} t={t} />
          </section>

          <section className="section section--flush-top shell" aria-labelledby="home-details-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.detailsEyebrow}</p>
                <h2 id="home-details-title">{t.detailsTitle}</h2>
                <p>{t.detailsText}</p>
              </div>
              <a className="text-link" href="#/fabrics">{t.detailsLink} <Arrow /></a>
            </div>
            <DetailTiles codes={['A2', 'B1', 'B2']} t={t} />
          </section>

          <OrderSteps t={t} onStart={openCart} />
          <InstagramBand t={t} />
        </main>
      )
    }

    if (page === 'new') {
      const filterTitle = activeFilter === 'occasion' ? t.occasionTitle : activeFilter === 'everyday' ? t.everydayTitle : t.newTitle
      const filters = [[null, t.filterAll, '#/new'], ['occasion', t.occasion, '#/new?collection=occasion'], ['everyday', t.everyday, '#/new?collection=everyday']]
      return (
        <main className="page">
          <header className="page-intro shell">
            <p className="eyebrow">{t.newEyebrow}</p>
            <h1>{filterTitle}</h1>
            <p>{t.newText}</p>
          </header>
          <nav className="filters shell" aria-label={t.filterLabel}>
            {filters.map(([key, label, href]) => (
              <a key={href} href={href} className={activeFilter === key ? 'active' : ''} aria-current={activeFilter === key ? 'page' : undefined}>{label}</a>
            ))}
          </nav>
          <section className="section section--tight shell">
            <ProductGrid items={filteredProducts} t={t} />
          </section>
        </main>
      )
    }

    if (page === 'collections') {
      const occasionPictures = products
        .filter((product) => product.category === 'occasion')
        .map((product) => ({
          image: product.gallery[0].image,
          alt: t.galleryAlt[product.code].main,
          phone: product.code === 'A2' ? images.a2Cover : null,
        }))
      const b2 = productByCode('B2')
      const everydayPictures = b2.gallery.map((item) => ({
        image: item.image,
        alt: t.galleryAlt.B2[item.view],
        phone: item.view === 'main' ? images.b2Cover : null,
      }))
      return (
        <main className="page page--collections">
          <header className="page-intro shell">
            <p className="eyebrow">{t.collectionsEyebrow}</p>
            <h1>{t.collectionsTitle}</h1>
          </header>
          <section className="section section--tight shell collections">
            <CollectionCard href="#/new?collection=occasion" number="01" title={t.occasionTitle} text={t.occasionText} pictures={occasionPictures} t={t} />
            <CollectionCard href="#/new?collection=everyday" number="02" title={t.everydayTitle} text={t.everydayText} pictures={everydayPictures} t={t} />
          </section>
        </main>
      )
    }

    if (page === 'about') {
      return (
        <main className="page">
          <section className="about shell">
            <figure className="about__media">
              <Picture image={images.a1Door} alt={t.aboutAlt} sizes="(max-width: 899px) 100vw, 44vw" eager />
            </figure>
            <div className="about__copy">
              <p className="eyebrow">{t.aboutEyebrow}</p>
              <h1>{t.aboutTitle}</h1>
              <p className="lead">{t.aboutText}</p>
              <p className="signature">Viscose Design</p>
              <a className="button button--ghost" href="#/fabrics">{t.nav[4]} <Arrow /></a>
            </div>
          </section>
        </main>
      )
    }

    if (page === 'fabrics') {
      return (
        <main className="page">
          <header className="page-intro shell">
            <p className="eyebrow">{t.fabricEyebrow}</p>
            <h1>{t.fabricTitle}</h1>
            <p>{t.fabricText}</p>
          </header>
          <section className="section section--tight shell" aria-labelledby="close-ups-title">
            <div className="section-heading section-heading--small">
              <div>
                <h2 id="close-ups-title">{t.closeUpsTitle}</h2>
                <p>{t.closeUpsText}</p>
              </div>
            </div>
            <DetailTiles codes={['A1', 'A2', 'B1', 'B2']} t={t} />
          </section>
          <section className="section section--flush-top shell">
            <div className="feature-grid">
              {t.fabricCards.map(([title, text], index) => (
                <article key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{text}</p></article>
              ))}
            </div>
          </section>
          <section className="section section--flush-top shell" aria-labelledby="why-title">
            <div className="section-heading">
              <div>
                <p className="eyebrow">{t.whyEyebrow}</p>
                <h2 id="why-title">{t.whyTitle}</h2>
              </div>
            </div>
            <div className="feature-grid feature-grid--four">
              {t.whyItems.map(([number, title, text]) => (
                <article key={number}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>
              ))}
            </div>
          </section>
        </main>
      )
    }

    return (
      <main className="page">
        <header className="page-intro shell">
          <p className="eyebrow">{t.orderEyebrow}</p>
          <h1>{t.orderTitle}</h1>
        </header>
        <OrderSteps t={t} onStart={openCart} showHeading={false} />
        <InstagramBand t={t} />
      </main>
    )
  }

  return (
    <div className={`app ${rtl ? 'rtl' : 'ltr'}${pageProduct ? ' app--product' : ''}`} dir={rtl ? 'rtl' : 'ltr'} lang={lang}>
      <div className="announcement">
        <span>{t.announcement}</span>
        <span className="announcement-dot" aria-hidden="true" />
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">@viscose_design</a>
      </div>

      <header className={`site-header${menuOpen ? ' site-header--menu-open' : ''}`} ref={headerRef}>
        <div className="site-header__inner shell">
          <a className="brand-link" href="#/home" aria-label={t.homeLabel}>
            <Logo compact />
            <span className="brand-link__name">Viscose Design</span>
          </a>

          {/* Product pages below 900 px keep the photo on the first screen, so the six page links
              move behind this button (product-page.css). It comes just before the links, so Tab
              moves from it into the open menu. */}
          {pageProduct && (
            <button
              ref={menuButtonRef}
              className="menu-button"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MenuIcon open={menuOpen} /><span>{t.menu}</span>
            </button>
          )}

          <nav className="nav" id="site-nav" aria-label={t.navLabel}>
            {routes.map((route, index) => (
              <a className={page === route ? 'active' : ''} aria-current={page === route ? 'page' : undefined} key={route} href={`#/${route}`}>{t.nav[index]}</a>
            ))}
          </nav>

          <div className="header-actions">
            <button className="language-button" type="button" lang={rtl ? 'en' : 'ar'} aria-label={t.languageName} onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{t.language}</button>
            <button className="bag-button" type="button" onClick={openCart} aria-label={t.bag}>
              <BagIcon /><span>{t.bag}</span><b>{cartCount}</b>
            </button>
          </div>
        </div>
      </header>

      {renderPage()}

      <footer className="site-footer">
        <div className="shell site-footer__inner">
          <div className="footer-brand"><Logo compact /><span>{t.footer}</span></div>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">@viscose_design</a>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </footer>

      {/* The order: lines, the items subtotal, what the store still confirms, and a preview of the
          WhatsApp message before WhatsApp opens. Nothing is sent until the shopper presses Send in
          WhatsApp itself. */}
      <aside className={`cart-drawer ${cartOpen ? 'cart-drawer--open' : ''}`} aria-hidden={!cartOpen} aria-label={t.bag}>
        <div className="cart-header"><div><p className="eyebrow">Viscose Design</p><h2>{t.bag} <sup>{cartCount}</sup></h2></div><button type="button" onClick={() => setCartOpen(false)} aria-label={t.close}>×</button></div>
        <div className="cart-body">
          {order.length === 0 ? (
            <div className="empty-cart"><Logo compact /><p>{t.emptyBag}</p><a href="#/new" onClick={() => setCartOpen(false)}>{t.explore}</a></div>
          ) : (
            <>
              {order.map((item) => (
                <OrderLine
                  key={item.key}
                  item={item}
                  t={t}
                  onQuantity={(amount) => setOrder((current) => changeQuantity(current, item.key, amount))}
                  onRemove={() => setOrder((current) => current.filter((line) => line.key !== item.key))}
                />
              ))}
              <dl className="order-totals">
                {subtotal != null && <div className="order-totals__subtotal"><dt>{t.itemsSubtotal}</dt><dd><bdi>{formatPrice(subtotal)}</bdi></dd></div>}
                <div><dt>{t.delivery}</dt><dd><span className="pending">{t.pending}</span></dd></div>
                <div><dt>{t.makingTime}</dt><dd><span className="pending">{t.pending}</span></dd></div>
                <div><dt>{t.finalPrice}</dt><dd><span className="pending">{t.finalPricePending}</span></dd></div>
              </dl>
              <p className="order-hint">{t.subtotalNote}</p>
              <button className="button button--primary button--full" type="button" aria-expanded={previewOpen} aria-controls="message-preview" onClick={showPreview}>{t.previewMessage}</button>
              {previewOpen && (
                <section className="message-preview" id="message-preview" ref={previewRef} aria-labelledby="message-preview-title">
                  <h3 id="message-preview-title">{t.messagePreviewTitle}</h3>
                  <p className="order-hint">{t.messagePreviewNote}</p>
                  <div className="message-bubble"><p>{message}</p></div>
                  <a className="button button--primary button--full" href={whatsappUrl} target="_blank" rel="noreferrer">{t.sendOrder}</a>
                </section>
              )}
            </>
          )}
        </div>
        <div className="cart-footer">
          {order.length > 0
            ? <button className="button button--ghost button--full" type="button" onClick={() => setCartOpen(false)}>{t.continueShopping}</button>
            : <p>{t.orderNote}</p>}
        </div>
      </aside>

      {cartOpen && <button className="drawer-backdrop" type="button" onClick={() => setCartOpen(false)} aria-label={t.close} />}
    </div>
  )
}

export default App
