import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { formatPrice, shaylaSizeLabel, unitPrice } from './order'
import { standardSizes } from './products'

/* One page per design (/a1, /a2, /b1, /b2), all from this layout. On a phone the first screen holds
   the product name, the embroidery shortcut, the photo, every view and the order bar. The shopper
   chooses the size deliberately (none is preselected); a custom size goes through an explicit
   "confirm my measurements on WhatsApp" step until the store publishes its measurement needs.
   Facts the store has not confirmed (size chart, fabric, length, making and delivery, final price)
   are marked as pending, never filled in. */

// Read live, so a change to the system setting applies the next time it matters.
const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
const scrollBehavior = () => (reducedMotion() ? 'auto' : 'smooth')

// A short sideways nudge that draws the eye to what still needs an answer; none with reduced motion.
function nudge(element) {
  if (!element?.animate || reducedMotion()) return
  element.animate(
    [
      { transform: 'none' },
      { transform: 'translateX(-4px)', offset: 0.3 },
      { transform: 'translateX(4px)', offset: 0.6 },
      { transform: 'none' },
    ],
    { duration: 450, easing: 'ease' },
  )
}

function Pending({ children }) {
  return <span className="pending">{children}</span>
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

export default function ProductPage({ product, t, lang, initialView, onAdd, moreDesigns }) {
  const items = useMemo(() => [...product.views, ...(product.video ? [{ view: 'video' }] : [])], [product])
  const [current, setCurrent] = useState(() => (items.some((item) => item.view === initialView) ? initialView : items[0].view))
  const [videoPlaying, setVideoPlaying] = useState(false)
  const [size, setSize] = useState(null)
  const [customConfirmed, setCustomConfirmed] = useState(false)
  const [color, setColor] = useState('')
  const [withShayla, setWithShayla] = useState(false)
  const [shaylaDetail, setShaylaDetail] = useState('')
  const [sizeError, setSizeError] = useState(false)
  const [customError, setCustomError] = useState(false)

  const trackRef = useRef(null)
  const optionRefs = useRef({})
  const currentRef = useRef(current)
  const videoRef = useRef(null)
  const sizeGroupRef = useRef(null)
  const customPathRef = useRef(null)
  const customConfirmRef = useRef(null)
  const sizeGuideRef = useRef(null)
  const sizeGuideOpenerRef = useRef(null)

  const shaylaCopy = product.shayla?.detail ? t.shaylaDetails[product.shayla.detail] : null
  const price = unitPrice(product, withShayla)
  const step = !size ? 'size' : size === 'custom' && !customConfirmed ? 'custom' : 'add'
  const position = items.findIndex((item) => item.view === current) + 1

  // Scrolls the gallery only; the page stays where the shopper is. Slides are one track-width apart,
  // and in right-to-left layouts scrollLeft runs from 0 into negative values.
  const go = (view, behavior = scrollBehavior()) => {
    const track = trackRef.current
    const index = items.findIndex((item) => item.view === view)
    if (!track || index < 0) return
    const direction = getComputedStyle(track).direction === 'rtl' ? -1 : 1
    track.scrollTo({ left: direction * index * track.clientWidth, behavior })
  }

  // Show the current view when the page opens (a link can name one: ?view=closeup) and keep it in
  // place when the language, and with it the scroll direction, changes.
  useLayoutEffect(() => {
    go(currentRef.current, 'auto')
  }, [lang])

  // The view counts as current once most of it is in the frame, however the shopper got there.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) setCurrent(entry.target.dataset.view)
      }
    }, { root: track, threshold: [0.6] })
    track.querySelectorAll('[data-view]').forEach((slide) => observer.observe(slide))
    return () => observer.disconnect()
  }, [items])

  useEffect(() => {
    currentRef.current = current
    if (current !== 'video') setVideoPlaying(false)
    else if (videoRef.current && !reducedMotion()) videoRef.current.play().catch(() => setVideoPlaying(false))
  }, [current])

  const toggleVideo = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) video.play().catch(() => setVideoPlaying(false))
    else video.pause()
  }

  const showCloseup = () => {
    go('closeup')
    // Keyboard focus stays with the gallery, on the matching view option.
    optionRefs.current.closeup?.focus({ preventScroll: true })
  }

  const chooseSize = (value) => {
    setSize(value)
    setSizeError(false)
    if (value !== 'custom') setCustomError(false)
  }

  // Brings what still needs an answer into view, moves focus there and says why.
  const guideTo = (container, focusTarget) => {
    if (!container) return
    focusTarget?.focus({ preventScroll: true })
    container.scrollIntoView({ behavior: scrollBehavior(), block: 'center' })
    nudge(container)
  }

  const onBarAction = () => {
    if (step === 'size') {
      setSizeError(true)
      guideTo(sizeGroupRef.current, sizeGroupRef.current?.querySelector('input'))
      return
    }
    if (step === 'custom') {
      setCustomError(true)
      guideTo(customPathRef.current, customConfirmRef.current)
      return
    }
    onAdd({
      code: product.code,
      size,
      color,
      shayla: withShayla,
      shaylaDetail: withShayla && shaylaCopy ? shaylaDetail : null,
    })
  }

  const openSizeGuide = (event) => {
    sizeGuideOpenerRef.current = event.currentTarget
    sizeGuideRef.current?.showModal()
  }
  const closeSizeGuide = () => sizeGuideRef.current?.close()

  const colorHint = product.colorOnRequest ? `${t.colorOnRequest}. ${t.colorBlankHint}` : t.colorBlankHint

  return (
    <main className="page page--product">
      <div className="product-layout">
        {/* The name and the embroidery shortcut share one row above the photo, so both are on the
            first screen and nothing covers the garment. */}
        <div className="product-head">
          <h1>{t.productWord} <bdi className="product-head__code">{product.code}</bdi></h1>
          <button className="closeup-link" type="button" aria-controls="product-track" onClick={showCloseup}>
            <SearchIcon />
            <span>{t.closeupAction}</span>
          </button>
        </div>

        <div className="product-gallery">
          <div className="product-gallery__frame">
            <div
              className="product-gallery__track"
              id="product-track"
              ref={trackRef}
              role="region"
              aria-label={t.galleryTrackLabel(product.code)}
              tabIndex={0}
            >
              {items.map((item, index) => (item.view === 'video' ? (
                <figure key="video" className="product-slide product-slide--video" data-view="video">
                  {current === 'video' ? (
                    // Mounted only when the shopper reaches the video, so nothing downloads before
                    // then. Silent and looping, without browser controls; with reduced motion it
                    // waits for Play.
                    <video
                      ref={videoRef}
                      src={product.video.src}
                      poster={product.video.poster}
                      width={product.video.width}
                      height={product.video.height}
                      aria-label={t.productVideo(product.code)}
                      autoPlay={!reducedMotion()}
                      muted
                      loop
                      playsInline
                      disableRemotePlayback
                      preload="auto"
                      onPlay={() => setVideoPlaying(true)}
                      onPause={() => setVideoPlaying(false)}
                    />
                  ) : (
                    <>
                      <img
                        className="product-slide__poster"
                        src={product.video.poster}
                        width={product.video.width}
                        height={product.video.height}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="play-badge" aria-hidden="true"><span>▶</span> {t.viewLabels.video}</span>
                    </>
                  )}
                </figure>
              ) : (
                <figure key={item.view} className="product-slide" data-view={item.view} style={{ '--fit': item.fit, '--pos': item.position }}>
                  <img
                    src={item.image.src}
                    srcSet={item.image.srcSet}
                    sizes="(min-width: 900px) 560px, 100vw"
                    width={item.image.width}
                    height={item.image.height}
                    alt={t.galleryAlt[product.code][item.alt]}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined}
                    decoding="async"
                  />
                </figure>
              )))}
            </div>
            <p className="product-gallery__count" aria-live="polite"><bdi>{t.viewCount(position, items.length)}</bdi></p>
            {current === 'video' && (
              // The control always names what it does next: pause while the clip plays, play while paused.
              <button className="video-toggle" type="button" onClick={toggleVideo}>
                <span className="video-toggle__icon" aria-hidden="true">{videoPlaying ? '❚❚' : '▶'}</span>
                <span>{videoPlaying ? t.videoPause : t.videoPlay}</span>
              </button>
            )}
          </div>

          {/* Every view in one row of equal buttons: nothing to scroll sideways to find. */}
          <div className="product-views" role="group" aria-label={t.viewOptionsLabel} style={{ '--views': items.length }}>
            {items.map((item) => (
              <button
                key={item.view}
                type="button"
                ref={(element) => { optionRefs.current[item.view] = element }}
                aria-current={current === item.view}
                aria-controls="product-track"
                onClick={() => go(item.view)}
              >
                {item.view === 'video' ? <><span aria-hidden="true">▶</span> {t.viewLabels.video}</> : t.viewLabels[item.view]}
              </button>
            ))}
          </div>
        </div>

        <div className="product-details">
          <section className="product-info" aria-label={t.productInfoLabel}>
            <p className="eyebrow">{product.category === 'occasion' ? t.occasionTitle : t.everydayTitle}</p>
            <p className="product-price">
              <span>{t.unitPrice}</span>
              <bdi aria-live="polite">{formatPrice(price)}</bdi>
            </p>
            <p className="product-price-note"><Pending>{t.finalPriceNote}</Pending></p>
            <dl className="product-facts">
              <div><dt>{t.facts.embroidery}</dt><dd>{t.detailCaptions[product.code]}</dd></div>
              <div><dt>{t.facts.color}</dt><dd>{product.colorOnRequest ? t.colorChangeable : <Pending>{t.pending}</Pending>}</dd></div>
              <div><dt>{t.facts.fabric}</dt><dd><Pending>{t.pending}</Pending></dd></div>
              <div><dt>{t.facts.length}</dt><dd><Pending>{t.pending}</Pending></dd></div>
              <div><dt>{t.facts.delivery}</dt><dd><Pending>{t.pending}</Pending></dd></div>
            </dl>
          </section>

          <div className="product-form">
            <fieldset
              className={`size-picker${sizeError ? ' has-error' : ''}`}
              ref={sizeGroupRef}
              aria-describedby={sizeError ? 'product-size-help product-size-error' : 'product-size-help'}
            >
              <legend className="visually-hidden">{t.size}</legend>
              <div className="size-picker__head">
                <span className="size-picker__title" aria-hidden="true">{t.size}</span>
                <button type="button" className="guide-link" onClick={openSizeGuide}>{t.sizeGuide}</button>
              </div>
              <p className="form-hint" id="product-size-help">{t.sizeHelp}</p>
              <div className="size-options">
                {standardSizes.map((value) => (
                  <label key={value}>
                    <input type="radio" name="product-size" value={value} checked={size === value} onChange={() => chooseSize(value)} />
                    <span>{value}</span>
                  </label>
                ))}
                <label className="size-options__custom">
                  <input type="radio" name="product-size" value="custom" checked={size === 'custom'} onChange={() => chooseSize('custom')} />
                  <span>{t.customSize}</span>
                </label>
              </div>
              {sizeError && <p className="form-error" id="product-size-error">{t.sizeError}</p>}
            </fieldset>

            {size === 'custom' && (
              <div className={`custom-path${customError ? ' has-error' : ''}`} ref={customPathRef}>
                <p>{t.customPathBefore}<Pending>{t.customPathPending}</Pending>{t.customPathAfter}</p>
                <label className="check">
                  <input
                    type="checkbox"
                    ref={customConfirmRef}
                    checked={customConfirmed}
                    onChange={(event) => {
                      setCustomConfirmed(event.target.checked)
                      if (event.target.checked) setCustomError(false)
                    }}
                    aria-describedby={customError ? 'product-custom-error' : undefined}
                  />
                  <span>{t.customConfirm}</span>
                </label>
                {customError && <p className="form-error" id="product-custom-error">{t.customError}</p>}
              </div>
            )}

            <div className="text-field">
              <label htmlFor="product-color">{t.color}</label>
              <input
                className="text-input"
                id="product-color"
                type="text"
                autoComplete="off"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                placeholder={t.colorExample(product.code)}
                aria-describedby="product-color-hint"
              />
              <p className="form-hint" id="product-color-hint">{colorHint}</p>
            </div>

            {product.shayla && (
              <label className="check check--card">
                <input type="checkbox" checked={withShayla} onChange={(event) => setWithShayla(event.target.checked)} />
                <span>{t.shaylaOption(product.shayla.price, shaylaSizeLabel(t, product.shayla.size))}</span>
              </label>
            )}
            {withShayla && shaylaCopy && (
              <div className="text-field">
                <label htmlFor="product-shayla-detail">{shaylaCopy.label}</label>
                <input
                  className="text-input"
                  id="product-shayla-detail"
                  type="text"
                  autoComplete="off"
                  value={shaylaDetail}
                  onChange={(event) => setShaylaDetail(event.target.value)}
                  placeholder={t.confirmOnWhatsApp}
                  aria-describedby={shaylaCopy.note ? 'product-shayla-note' : undefined}
                />
                {shaylaCopy.note && <p className="form-hint" id="product-shayla-note">{shaylaCopy.note}</p>}
              </div>
            )}
          </div>
        </div>
      </div>

      {moreDesigns}

      {/* Sticks to the bottom of the screen while the page scrolls, and comes to rest above the
          footer, so it never covers the form for good. */}
      <div className="order-bar" role="region" aria-label={t.orderBarLabel}>
        <div className="order-bar__inner">
          <p className="order-bar__price"><span>{t.unitPrice}</span><bdi>{formatPrice(price)}</bdi></p>
          <button className="order-bar__action" type="button" data-state={step === 'add' ? 'add' : 'guide'} onClick={onBarAction}>
            {step === 'size' ? t.chooseSize : step === 'custom' ? t.confirmMeasuring : t.addToBag}
          </button>
        </div>
      </div>

      <dialog
        className="sheet"
        ref={sizeGuideRef}
        aria-labelledby="size-guide-title"
        onClick={(event) => { if (event.target === event.currentTarget) closeSizeGuide() }}
        onClose={() => sizeGuideOpenerRef.current?.focus({ preventScroll: true })}
      >
        <div className="sheet__head">
          <h2 id="size-guide-title">{t.sizeGuide}</h2>
          <button type="button" className="sheet__close" aria-label={t.close} onClick={closeSizeGuide}>×</button>
        </div>
        <div className="sheet__body">
          <p>{t.sizeGuideIntro}</p>
          <ul className="guide-rows">
            {standardSizes.map((value) => <li key={value}><bdi>{value}</bdi><Pending>{t.pending}</Pending></li>)}
          </ul>
          <p className="form-hint">{t.sizeGuideNote}</p>
          <button type="button" className="button button--ghost button--full" onClick={closeSizeGuide}>{t.sizeGuideBack}</button>
        </div>
      </dialog>
    </main>
  )
}
