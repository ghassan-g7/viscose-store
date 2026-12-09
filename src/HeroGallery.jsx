import { useEffect, useRef, useState } from 'react'
import { images } from './media'

// The home hero's photo frame: one photo per design, A2 first, then A1, B1 and B2, and round again.
// Each photo stays fully in view for HOLD_MS, then the next fades in over it for FADE_MS (the same
// .35s as the CSS). A2 loads at once; each other photo is requested while the one before it is on
// screen, and the gallery moves on only once that photo has loaded and decoded, so nothing fades
// in half-drawn. Choosing a photo with the dots, or Pause, stops the loop; with reduced motion it
// starts paused.
const HOLD_MS = 2000
const FADE_MS = 350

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

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
      <path d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10.1-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6Z" fill="currentColor" />
    </svg>
  )
}

export default function HeroGallery({ t }) {
  const [selected, setSelected] = useState(0) // the photo the dots mark
  const [shown, setShown] = useState(0) // the photo on screen: catches up with `selected` once it has loaded
  const [playing, setPlaying] = useState(() => !reducedMotion())
  const [requested, setRequested] = useState(() => new Set([0]))
  const [ready, setReady] = useState(() => new Set())
  const [held, setHeld] = useState(-1) // the photo whose time on screen is up
  const timedPhoto = useRef(0)

  const next = (shown + 1) % SLIDES.length
  const shownReady = ready.has(shown)

  // Request the next photo while this one is on screen.
  useEffect(() => {
    if (shownReady) setRequested((set) => withIndex(set, next))
  }, [shownReady, next])

  // A chosen photo replaces the one on screen once it has loaded.
  useEffect(() => {
    if (ready.has(selected)) setShown(selected)
  }, [ready, selected])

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
    if (playing && held === shown && ready.has(next)) {
      setSelected(next)
      setShown(next)
    }
  }, [playing, held, shown, next, ready])

  const markReady = (index) => (event) => {
    const done = () => setReady((set) => withIndex(set, index))
    const image = event.currentTarget
    if (image.decode) image.decode().then(done, done)
    else done()
  }

  const choose = (index) => {
    setPlaying(false)
    setSelected(index)
    setRequested((set) => withIndex(set, index))
  }

  const togglePlaying = () => {
    setHeld(-1)
    setPlaying((value) => !value)
  }

  return (
    <figure className="hero__media hero-gallery" aria-label={t.heroGalleryLabel}>
      <div className="hero-gallery__photos" aria-live={playing ? 'off' : 'polite'}>
        {SLIDES.map((slide, index) => requested.has(index) && (
          <img
            key={slide.code}
            className={`hero-gallery__photo hero-gallery__photo--${slide.code.toLowerCase()}${index === shown ? ' is-shown' : ''}`}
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
          />
        ))}
      </div>
      <div className="hero-gallery__controls">
        <button className="hero-gallery__toggle" type="button" aria-label={playing ? t.heroPause : t.heroPlay} onClick={togglePlaying}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        {SLIDES.map((slide, index) => (
          <button
            key={slide.code}
            className="hero-gallery__dot"
            type="button"
            aria-label={t.heroPhoto(slide.code)}
            aria-current={index === selected}
            onClick={() => choose(index)}
          />
        ))}
      </div>
    </figure>
  )
}
