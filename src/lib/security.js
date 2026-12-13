import { useEffect } from 'react'

/**
 * Clone-Safe Anti-Inspect & Anti-Copy Guard Rail
 *
 * ENV semantics (VITE_IS_SECURED):
 * - Unset / undefined -> true (active by default for demo & client builds)
 * - "true"            -> true
 * - "false" (exact)   -> false (disables only this frontend guard rail for debugging)
 * - Any other / empty -> true
 */
export function resolveIsSecured(envValue) {
  return envValue !== 'false'
}

const rawEnvSecured =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_IS_SECURED
    : undefined

export const isSecured = resolveIsSecured(rawEnvSecured)

export function isInIframe(win = typeof window !== 'undefined' ? window : undefined) {
  if (!win) return false
  try {
    return win.self !== win.top
  } catch {
    return true
  }
}

export function isMobileDevice(
  nav = typeof navigator !== 'undefined' ? navigator : undefined,
  win = typeof window !== 'undefined' ? window : undefined,
) {
  if (!nav) return false
  const ua = nav.userAgent || ''
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true
  }
  const touchPoints = typeof nav.maxTouchPoints === 'number' ? nav.maxTouchPoints : 0
  if (touchPoints > 1 && /Mac/i.test(ua)) {
    return true
  }
  const innerWidth = win && typeof win.innerWidth === 'number' ? win.innerWidth : 0
  return touchPoints > 1 && innerWidth > 0 && innerWidth <= 1024
}

export function isEditableElement(target) {
  if (!target || typeof target !== 'object') return false
  const tagName = typeof target.tagName === 'string' ? target.tagName.toLowerCase() : ''
  if (tagName === 'input' || tagName === 'textarea' || tagName === 'select') {
    return true
  }
  if (target.isContentEditable === true) {
    return true
  }
  const contentEditableAttr =
    typeof target.getAttribute === 'function' ? target.getAttribute('contenteditable') : null
  if (contentEditableAttr === 'true' || contentEditableAttr === '') {
    return true
  }
  if (typeof target.closest === 'function') {
    return (
      target.closest(
        'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"]',
      ) !== null
    )
  }
  return false
}

export function isAllowedContextTarget(target) {
  if (!target || typeof target !== 'object') return false
  if (isEditableElement(target)) return true
  if (typeof target.closest === 'function') {
    return (
      target.closest(
        'a, button, form, [data-allow-context], [data-copyable], .copyable, .plate-map-link, .leaflet-container, .gm-style',
      ) !== null
    )
  }
  return false
}

export function isBlockedDevToolsShortcut(event, nav = typeof navigator !== 'undefined' ? navigator : undefined) {
  if (!event || isEditableElement(event.target)) return false

  const key = typeof event.key === 'string' ? event.key.toUpperCase() : ''
  const code = typeof event.code === 'string' ? event.code : ''
  const platform = nav ? `${nav.platform || ''} ${nav.userAgent || ''}` : ''
  const isMac = /Mac|iPod|iPhone|iPad/i.test(platform)

  // F12
  if (key === 'F12' || code === 'F12' || event.keyCode === 123) {
    return true
  }

  const isInspectLetter =
    key === 'I' || key === 'J' || key === 'C' || code === 'KeyI' || code === 'KeyJ' || code === 'KeyC'

  // Windows / Linux: Ctrl+Shift+I / J / C
  if (!isMac && event.ctrlKey && event.shiftKey && !event.altKey && isInspectLetter) {
    return true
  }

  // macOS: Cmd+Option+I / J / C
  if (isMac && event.metaKey && event.altKey && isInspectLetter) {
    return true
  }

  // View source: Ctrl+U (Win/Linux) or Cmd+Option+U (macOS)
  const isU = key === 'U' || code === 'KeyU'
  if (!isMac && event.ctrlKey && !event.shiftKey && !event.altKey && isU) {
    return true
  }
  if (isMac && event.metaKey && event.altKey && isU) {
    return true
  }

  return false
}

export function checkDesktopDimensionHeuristic(
  win = typeof window !== 'undefined' ? window : undefined,
  nav = typeof navigator !== 'undefined' ? navigator : undefined,
) {
  if (!win || isInIframe(win) || isMobileDevice(nav, win)) return false
  if (!win.outerWidth || !win.outerHeight || !win.innerWidth || !win.innerHeight) return false

  const widthDiff = win.outerWidth - win.innerWidth > 160
  const heightDiff = win.outerHeight - win.innerHeight > 240

  // Exclude browser zoom where both width and height exceed thresholds together
  if (widthDiff && heightDiff) return false
  return widthDiff || heightDiff
}

export function checkDebuggerTimingDelta(
  perf = typeof performance !== 'undefined' ? performance : undefined,
  runDebugger,
) {
  if (!perf || typeof perf.now !== 'function') return false
  const start = perf.now()
  try {
    if (typeof runDebugger === 'function') {
      runDebugger()
    } else {
      // Dynamic Function preserves debugger statement in production Vite/Oxc/esbuild bundles
      new Function('debugger')()
    }
  } catch {
    // Ignore if host CSP disallows Function constructor
    return false
  }
  return perf.now() - start > 250
}

export function blockInspectionAccess(
  win = typeof window !== 'undefined' ? window : undefined,
  doc = typeof document !== 'undefined' ? document : undefined,
) {
  try {
    if (doc && doc.documentElement) {
      doc.documentElement.innerHTML = ''
    }
  } catch {
    // Ignore DOM cleanup errors
  }
  try {
    if (win && win.location && typeof win.location.replace === 'function') {
      win.location.replace('about:blank')
    }
  } catch {
    // Ignore navigation errors
  }
}

export function checkActiveDevTools({
  enabled = isSecured,
  win = typeof window !== 'undefined' ? window : undefined,
  doc = typeof document !== 'undefined' ? document : undefined,
  nav = typeof navigator !== 'undefined' ? navigator : undefined,
  perf = typeof performance !== 'undefined' ? performance : undefined,
  runDebugger,
  onBlock,
} = {}) {
  if (!enabled || !win || !doc) return false

  if (checkDesktopDimensionHeuristic(win, nav) || checkDebuggerTimingDelta(perf, runDebugger)) {
    if (typeof onBlock === 'function') {
      onBlock()
    } else {
      blockInspectionAccess(win, doc)
    }
    return true
  }

  return false
}

export function setupProtection({
  enabled = isSecured,
  win = typeof window !== 'undefined' ? window : undefined,
  doc = typeof document !== 'undefined' ? document : undefined,
  nav = typeof navigator !== 'undefined' ? navigator : undefined,
  perf = typeof performance !== 'undefined' ? performance : undefined,
  runDebugger,
  onBlock,
  intervalMs = 1500,
} = {}) {
  if (!enabled || !win || !doc) {
    return () => {}
  }

  const runCheck = () =>
    checkActiveDevTools({ enabled, win, doc, nav, perf, runDebugger, onBlock })

  if (runCheck()) {
    return () => {}
  }

  const handleKeyDown = (event) => {
    if (isBlockedDevToolsShortcut(event, nav)) {
      event.preventDefault()
      event.stopPropagation()
    }
  }

  const handleContextMenu = (event) => {
    const target = event.target
    if (isAllowedContextTarget(target)) return

    const selection = typeof win.getSelection === 'function' ? win.getSelection() : null
    if (selection && String(selection.toString() || '').trim().length > 0) {
      return
    }

    event.preventDefault()
  }

  const handleDragStart = (event) => {
    const target = event.target
    if (!target || typeof target !== 'object') return
    if (isAllowedContextTarget(target)) return

    const tagName = typeof target.tagName === 'string' ? target.tagName.toLowerCase() : ''
    const isDecorativeArt =
      tagName === 'img' ||
      (typeof target.closest === 'function' &&
        target.closest('.artwork-sprite, .nameplate-art, .cover-seal, .heading-oval-art') !== null)

    if (isDecorativeArt) {
      event.preventDefault()
    }
  }

  const handleResize = () => {
    runCheck()
  }

  const intervalId = win.setInterval(runCheck, intervalMs)
  win.addEventListener('resize', handleResize, { passive: true })
  win.addEventListener('keydown', handleKeyDown)
  doc.addEventListener('contextmenu', handleContextMenu)
  doc.addEventListener('dragstart', handleDragStart)

  return () => {
    win.clearInterval(intervalId)
    win.removeEventListener('resize', handleResize)
    win.removeEventListener('keydown', handleKeyDown)
    doc.removeEventListener('contextmenu', handleContextMenu)
    doc.removeEventListener('dragstart', handleDragStart)
  }
}

// Early check during client module evaluation to catch pre-opened DevTools before React mounts
if (isSecured && typeof window !== 'undefined' && typeof document !== 'undefined') {
  checkActiveDevTools()
}

export function useProtection() {
  useEffect(() => setupProtection({ enabled: isSecured }), [])
}
