import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchImageBlobUrl } from '../lib/drive'

const PRELOAD_RADIUS = 1
const CONTROLS_HIDE_DELAY = 2500
const SWIPE_THRESHOLD = 50

export default function Carousel({ files, accessToken, folderName, onChangeFolder, onLogout, onTokenExpired }) {
  const [index, setIndex] = useState(0)
  const [, forceUpdate] = useState(0)
  const [showControls, setShowControls] = useState(true)
  const cacheRef = useRef(new Map()) // fileId -> blob object URL
  const touchStartX = useRef(null)
  const hideTimerRef = useRef(null)
  const total = files.length

  const goTo = useCallback((next) => setIndex(((next % total) + total) % total), [total])
  const goNext = useCallback(() => goTo(index + 1), [goTo, index])
  const goPrev = useCallback(() => goTo(index - 1), [goTo, index])

  // Keep the current image plus its immediate neighbours downloaded, and
  // evict everything else so memory doesn't grow as the user browses.
  useEffect(() => {
    let cancelled = false
    const wantedIds = new Set()
    for (let d = -PRELOAD_RADIUS; d <= PRELOAD_RADIUS; d++) {
      wantedIds.add(files[((index + d) % total + total) % total].id)
    }

    for (const [id, url] of cacheRef.current) {
      if (!wantedIds.has(id)) {
        URL.revokeObjectURL(url)
        cacheRef.current.delete(id)
      }
    }

    ;(async () => {
      for (const id of wantedIds) {
        if (cacheRef.current.has(id) || cancelled) continue
        try {
          const url = await fetchImageBlobUrl(accessToken, id)
          if (cancelled) {
            URL.revokeObjectURL(url)
            continue
          }
          cacheRef.current.set(id, url)
          forceUpdate((t) => t + 1)
        } catch (err) {
          if (err.message === 'TOKEN_EXPIRED') {
            onTokenExpired()
            return
          }
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [index, files, total, accessToken, onTokenExpired])

  useEffect(() => {
    const cache = cacheRef.current
    return () => {
      for (const url of cache.values()) URL.revokeObjectURL(url)
    }
  }, [])

  const resetHideTimer = useCallback(() => {
    setShowControls(true)
    clearTimeout(hideTimerRef.current)
    hideTimerRef.current = setTimeout(() => setShowControls(false), CONTROLS_HIDE_DELAY)
  }, [])

  useEffect(() => {
    resetHideTimer()
    return () => clearTimeout(hideTimerRef.current)
  }, [resetHideTimer])

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'ArrowRight') goNext()
      else if (e.key === 'ArrowLeft') goPrev()
      else return
      resetHideTimer()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goNext, goPrev, resetHideTimer])

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX
    resetHideTimer()
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return
    const delta = e.changedTouches[0].clientX - touchStartX.current
    if (delta > SWIPE_THRESHOLD) goPrev()
    else if (delta < -SWIPE_THRESHOLD) goNext()
    touchStartX.current = null
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen?.()
    } else {
      document.documentElement.requestFullscreen?.().catch(() => {})
    }
  }

  const currentFile = files[index]
  const currentUrl = cacheRef.current.get(currentFile.id)

  return (
    <div
      className="carousel"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseMove={resetHideTimer}
    >
      {currentUrl ? (
        <img className="carousel-image" src={currentUrl} alt={currentFile.name} />
      ) : (
        <div className="carousel-loading">Cargando…</div>
      )}

      <button
        type="button"
        className={`nav-btn nav-prev ${showControls ? '' : 'is-hidden'}`}
        onClick={goPrev}
        aria-label="Imagen anterior"
      >
        ‹
      </button>
      <button
        type="button"
        className={`nav-btn nav-next ${showControls ? '' : 'is-hidden'}`}
        onClick={goNext}
        aria-label="Imagen siguiente"
      >
        ›
      </button>

      <div className={`carousel-topbar ${showControls ? '' : 'is-hidden'}`}>
        <span className="folder-name" title={folderName}>{folderName}</span>
        <div className="topbar-actions">
          <button type="button" onClick={toggleFullscreen} aria-label="Pantalla completa">⛶</button>
          <button type="button" onClick={onChangeFolder}>Cambiar carpeta</button>
          <button type="button" onClick={onLogout}>Salir</button>
        </div>
      </div>

      <div className={`carousel-footer ${showControls ? '' : 'is-hidden'}`}>
        {index + 1} / {total} — {currentFile.name}
      </div>
    </div>
  )
}
