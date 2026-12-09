import { useEffect, useRef, useState } from 'react'
import { images } from './media'

// The home hero's photo frame turns through one photo per design on its own: A2 first, then A1, B1
// and B2, and round again. Each photo stays fully in view for HOLD_MS, then the next fades in over
// it for FADE_MS (the same .35s as the CSS). A2 loads at once; each other photo is requested while
// the one before it is on screen, and comes in once it has loaded and decoded, so nothing fades in
// half-drawn. A photo that fails to load is hidden and passed over, and one still loading
// PATIENCE_MS after its turn (FIRST_PATIENCE_MS for A2) is passed over until it arrives, so the
// loop never stalls. A text button under the frame pauses and resumes the photos; with reduced
// motion they start paused.
const HOLD_MS = 2000
const FADE_MS = 350
const PATIENCE_MS = 6000
// A2 loads along with the rest of the page, so on a slow connection it is given longer.
const FIRST_PATIENCE_MS = 12000
// decode() can wait for the page to be drawn (in a background tab, say); a loaded photo waits no longer.
const DECODE_WAIT_MS = 1000
const PHOTOS_ID = 'hero-photos'

// Each photo is framed on the garment and its embroidery, the same way on phones and desktop:
// `focus` is the point of the photo that stays put in the frame, `zoom` how far it is enlarged
// around it (A1 hangs small in its doorway, B2 stands back from the camera).
const SLIDES = [
  { code: 'A2', image: images.heroA2, focus: '50% 40%', zoom: 1, alt: (t) => t.heroAlt },
  { code: 'A1', image: images.a1Door, focus: '50% 22%', zoom: 1.35, alt: (t) => t.heroAltA1 },
  { code: 'B1', image: images.b1Front, focus: '50% 40%', zoom: 1, alt: (t) => t.galleryAlt.B1.front },
  { code: 'B2', image: images.b2Main, focus: '62% 26%', zoom: 1.22, alt: (t) => t.galleryAlt.B2.main },
]

// The frame is 88vw wide on phones and about 46vw beside the copy; an enlarged photo needs as much
// more width to stay sharp.
const sizes = (zoom) => `(max-width: 899px) ${Math.round(88 * zoom)}vw, ${Math.round(46 * zoom)}vw`

const reducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

const withIndex = (set, index) => (set.has(index) ? set : new Set(set).add(index))

// A photo's state, once it has one: 'ready' (loaded and decoded), 'failed' (could not load) or
// 'late' (still loading PATIENCE_MS after it was due, or FIRST_PATIENCE_MS for A2). The loop
// passes over failed and late photos.
const passedOver = (state) => state === 'failed' || state === 'late'

// The photo after `from` that the loop can show next, or -1 if there is none.
const nextPhoto = (from, status) => {
  for (let step = 1; step < SLIDES.length; step += 1) {
    const index = (from + step) % SLIDES.length
    if (!passedOver(status[index])) return index
  }
  return -1
}

export default function HeroGallery({ t }) {
  const [shown, setShown] = useState(0) // the photo on screen
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [requested, setRequested] = useState(() => new Set([0]))
  const [status, setStatus] = useState({}) // photo index -> 'ready', 'failed' or 'late'
  const [held, setHeld] = useState(-1) // the photo whose time on screen is up
  const timedPhoto = useRef(0)

  const next = nextPhoto(shown, status)
  const shownReady = status[shown] === 'ready'
  // The photo on screen failed or is late: move on as soon as there is another, playing or not.
  const shownGone = passedOver(status[shown])
  const due = shownGone || (playing && held === shown)
  // The photo the gallery is waiting for: the one on screen until it loads (only ever A2, at first),
  // then the next once it is due.
  const awaited = status[shown] === undefined ? shown : due && next !== -1 && status[next] !== 'ready' ? next : -1
  const patience = awaited === shown ? FIRST_PATIENCE_MS : PATIENCE_MS

  const mark = (index, state) => setStatus((current) => (current[index] === state ? current : { ...current, [index]: state }))

  // Request the next photo while this one is on screen (at once, if this one is gone).
  useEffect(() => {
    if (next !== -1 && (shownGone || (playing && shownReady))) setRequested((set) => withIndex(set, next))
  }, [next, shownGone, playing, shownReady])

  // Time each photo on screen: its fade, if it has just faded in, then the hold.
  useEffect(() => {
    const fading = timedPhoto.current !== shown
    timedPhoto.current = shown
    if (!playing || !shownReady) return undefined
    const timer = setTimeout(() => setHeld(shown), (fading ? FADE_MS : 0) + HOLD_MS)
    return () => clearTimeout(timer)
  }, [playing, shown, shownReady])

  // Then move on, as soon as the next photo is ready.
  useEffect(() => {
    if (due && next !== -1 && status[next] === 'ready') setShown(next)
  }, [due, next, status])

  // Stop waiting for a photo still loading after that long; it rejoins the loop once it has loaded.
  useEffect(() => {
    if (awaited === -1) return undefined
    const timer = setTimeout(() => {
      setStatus((current) => (current[awaited] ? current : { ...current, [awaited]: 'late' }))
    }, patience)
    return () => clearTimeout(timer)
  }, [awaited, patience])

  const markReady = (index) => (event) => {
    const image = event.currentTarget
    const done = () => mark(index, 'ready')
    if (!image.decode) {
      done()
      return
    }
    const wait = new Promise((resolve) => { setTimeout(resolve, DECODE_WAIT_MS) })
    Promise.race([image.decode(), wait]).then(done, done)
  }

  const togglePlaying = () => {
    setHeld(-1)
    setPlaying((value) => !value)
  }

  return (
    <figure className="hero__media hero-gallery" aria-label={t.heroGalleryLabel}>
      <div className="hero-gallery__photos" id={PHOTOS_ID}>
        {SLIDES.map((slide, index) => requested.has(index) && (
          <img
            key={slide.code}
            className={`hero-gallery__photo hero-gallery__photo--${slide.code.toLowerCase()}${index === shown ? ' is-shown' : ''}${status[index] === 'failed' ? ' is-failed' : ''}`}
            src={slide.image.src}
            srcSet={slide.image.srcSet}
            sizes={sizes(slide.zoom)}
            width={slide.image.width}
            height={slide.image.height}
            style={{ '--focus': slide.focus, '--zoom': slide.zoom }}
            alt={slide.alt(t)}
            aria-hidden={index === shown ? undefined : true}
            loading="eager"
            fetchPriority={index === 0 ? 'high' : 'low'}
            decoding="async"
            onLoad={markReady(index)}
            onError={() => mark(index, 'failed')}
          />
        ))}
      </div>
      <button className="hero-gallery__toggle" type="button" aria-controls={PHOTOS_ID} onClick={togglePlaying}>
        {playing ? t.heroPause : t.heroPlay}
      </button>
    </figure>
  )
}
