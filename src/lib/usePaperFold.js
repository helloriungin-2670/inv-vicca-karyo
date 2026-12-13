import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { clamp, between, smooth, paperRiseAt, createPaperMotion, backdropOpenAt, createBackdropMotion } from './foldMotion.js'

const radians = Math.PI / 180

function setVar(style, cache, name, value) {
  if (cache[name] === value) return
  cache[name] = value
  style.setProperty(name, value)
}

function paintShadow(style, cache, name, angle, direction, strength) {
  const lift = Math.sin(angle * radians)
  const length = Math.max(.06, Math.cos(angle * radians) + .16 * lift)
  const tx = (2 + 13 * lift).toFixed(2)
  const ty = (direction * (3 + 14 * lift)).toFixed(2)
  const shade = (strength * (1 - smooth(between(angle, 16, 104)))).toFixed(3)
  setVar(style, cache, `--${name}-cast`, `translate3d(${tx}px, ${ty}px, 0) scaleY(${length.toFixed(3)})`)
  setVar(style, cache, `--${name}-shade`, shade)
}

function paint(stage, cache, progress, paperAngle, backAngle) {
  const style = stage.style
  const upper = 126 * smooth(between(progress, 0, .145))
  const lower = 128 * smooth(between(progress, .145, .4))
  const side = 128 * smooth(between(progress, .4, .91))
  const popup = backdropOpenAt(progress)
  // Reveal paper lying toward the front/bottom of the card before lifting it.
  // Its top edge crosses the edge-on pose while the bottom hinge stays fixed.
  const artRise = paperRiseAt(progress)
  const angle = paperAngle * radians

  const nextFold = progress === 0 ? 'closed' : progress === 1 ? 'open' : 'unfolding'
  if (stage.dataset.fold !== nextFold) stage.dataset.fold = nextFold
  const isFront = progress === 1
  if (stage.hasAttribute('data-popup-in-front') !== isFront) {
    stage.toggleAttribute('data-popup-in-front', isFront)
  }

  setVar(style, cache, '--open', popup.toFixed(4))
  setVar(style, cache, '--hinge-angle', `${backAngle.toFixed(2)}deg`)
  setVar(style, cache, '--art-rise', artRise.toFixed(4))
  setVar(style, cache, '--art-hinge-angle', `${paperAngle.toFixed(2)}deg`)
  setVar(style, cache, '--paper-upright', (1 - Math.abs(paperAngle) / 90).toFixed(4))
  setVar(style, cache, '--paper-shadow-stretch', (-Math.sin(angle) + .22 * Math.cos(angle)).toFixed(3))
  setVar(style, cache, '--scene-opacity', between(progress, .4, .52).toFixed(3))
  setVar(style, cache, '--upper-angle', `${upper.toFixed(2)}deg`)
  setVar(style, cache, '--lower-angle', `${(-lower).toFixed(2)}deg`)
  setVar(style, cache, '--side-angle', `${side.toFixed(2)}deg`)
  setVar(style, cache, '--panels-opacity', (1 - smooth(between(progress, .86, 1))).toFixed(3))
  paintShadow(style, cache, 'upper', upper, 1, .46)
  paintShadow(style, cache, 'lower', lower, -1, .25)
}

function readInset(computed, name) {
  return Number.parseFloat(computed.getPropertyValue(name)) || 0
}

function fit(stage, back, floor, current) {
  const rect = stage.getBoundingClientRect()
  const vv = window.visualViewport
  const width = vv && vv.scale === 1 ? Math.min(rect.width, vv.width) : rect.width
  const height = vv && vv.scale === 1 ? Math.min(rect.height, vv.height) : rect.height
  const top = rect.top
  if (!width || !height) return

  // Full-bleed envelope applies to portrait phones; diorama always contain-fits
  // inside the safe viewport so neither the top bow/heading nor bottom floor clips.
  const portraitPhone = width / height <= .8
  if (stage.hasAttribute('data-full-bleed') !== portraitPhone) {
    stage.toggleAttribute('data-full-bleed', portraitPhone)
  }

  const computed = getComputedStyle(stage)
  const safeTop = readInset(computed, '--safe-top')
  const safeBottom = readInset(computed, '--safe-bottom')
  const safeLeft = readInset(computed, '--safe-left')
  const safeRight = readInset(computed, '--safe-right')

  const style = stage.style
  style.setProperty('--card-width', '360px')
  style.setProperty('--camera-scale', '1')
  style.setProperty('--camera-y', '0px')
  style.setProperty('--open', '1')
  style.setProperty('--hinge-angle', '0deg')

  const backBox = back.getBoundingClientRect()
  const floorBox = floor.getBoundingClientRect()
  const sceneTop = Math.min(backBox.top, floorBox.top)
  const sceneBottom = Math.max(backBox.bottom, floorBox.bottom)
  const sceneHeight = sceneBottom - sceneTop
  const sceneWidth = Math.max(backBox.right, floorBox.right) - Math.min(backBox.left, floorBox.left)
  const center = top + height / 2
  const sceneMid = (sceneTop + sceneBottom) / 2

  let scale
  let offset
  if (portraitPhone) {
    // True full-screen edge-to-edge on portrait phones without clipping top or bottom:
    // scale matches 100% viewport height, while card width adapts cleanly to cover full screen width.
    scale = height / sceneHeight
    const perspRatio = backBox.width / 360 || 1
    const cardWidth = Math.min(560, Math.max(360, Math.ceil((width + 12) / (scale * perspRatio))))
    style.setProperty('--card-width', `${cardWidth}px`)
    offset = -(sceneMid - center) * scale
  } else {
    const padX = Math.max(20, safeLeft + 12, safeRight + 12)
    const padTop = Math.max(19, safeTop + 12)
    const padBottom = Math.max(19, safeBottom + 12)
    const availWidth = Math.max(120, width - padX * 2)
    const availHeight = Math.max(200, height - padTop - padBottom)
    scale = Math.min(availWidth / sceneWidth, availHeight / sceneHeight)
    const targetCenter = top + padTop + availHeight / 2
    offset = (targetCenter - center) - (sceneMid - center) * scale
  }

  style.setProperty('--camera-scale', scale.toFixed(4))
  style.setProperty('--camera-y', `${offset.toFixed(2)}px`)
  // Invalidate cached --open/--hinge-angle since fit temporarily measured upright pose.
  delete current.cache['--open']
  delete current.cache['--hinge-angle']
  paint(stage, current.cache, current.progress, current.paperAngle, current.backAngle)
}

function isTextInputFocused() {
  const active = document.activeElement
  if (!active) return false
  const tag = active.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || active.isContentEditable
}

export function usePaperFold({ locked = false } = {}) {
  const stageRef = useRef(null)
  const backRef = useRef(null)
  const floorRef = useRef(null)
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  const animation = useRef({ progress: 0, paperAngle: -90, backAngle: 90, target: 0, frame: null, cache: {} })
  const [opened, setOpened] = useState(false)

  useLayoutEffect(() => {
    const stage = stageRef.current
    const pendingFit = { needed: false }
    const measure = () => {
      // Freeze diorama layout when RSVP modal is open or mobile keyboard is active so typing never triggers resize glitches.
      if (lockedRef.current || isTextInputFocused()) return
      const current = animation.current
      // Avoid layout-thrashing fit() while a 3D fold animation is actively running on mobile Safari.
      if (current.frame !== null) {
        pendingFit.needed = true
        return
      }
      pendingFit.needed = false
      if (!Number.isFinite(current.backAngle)) current.backAngle = 90 * (1 - backdropOpenAt(current.progress))
      fit(stage, backRef.current, floorRef.current, current)
    }
    animation.current.onIdleFit = () => {
      if (pendingFit.needed) measure()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage)
    const vv = window.visualViewport
    vv?.addEventListener('resize', measure)
    window.addEventListener('orientationchange', measure)
    measure()
    return () => {
      observer.disconnect()
      vv?.removeEventListener('resize', measure)
      window.removeEventListener('orientationchange', measure)
      cancelAnimationFrame(animation.current.frame)
    }
  }, [])

  const toggle = useCallback(() => {
    const current = animation.current
    const stage = stageRef.current
    cancelAnimationFrame(current.frame)
    const from = current.progress
    const target = 1 - current.target
    current.target = target
    stage.dataset.dir = target ? 'open' : 'close'
    if (!Number.isFinite(current.backAngle)) current.backAngle = 90 * (1 - backdropOpenAt(from))
    // Closed paper must reopen from the front, including an existing hot-reloaded preview.
    if (target === 1 && from === 0) current.paperAngle = -90
    if (target === 1 && from === 0) current.backAngle = 90
    const angleAt = createPaperMotion(from, current.paperAngle, target)
    const backAngleAt = createBackdropMotion(from, current.backAngle, target)
    setOpened(Boolean(target))

    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.progress = target
      current.paperAngle = target === 1 ? 0 : -90
      current.backAngle = target === 1 ? 0 : -90
      paint(stage, current.cache, target, current.paperAngle, current.backAngle)
      return
    }

    const start = performance.now()
    const duration = (target === 1 ? 2200 : 1800) * Math.max(.25, Math.abs(target - from))
    function tick(now) {
      const elapsed = clamp((now - start) / duration)
      // Each hinge already has its own easing; keep the shared clock linear.
      current.progress = elapsed === 1 ? target : from + (target - from) * elapsed
      current.paperAngle = angleAt(current.progress)
      current.backAngle = backAngleAt(current.progress)
      paint(stage, current.cache, current.progress, current.paperAngle, current.backAngle)
      current.frame = elapsed < 1 ? requestAnimationFrame(tick) : null
      if (!current.frame) current.onIdleFit?.()
    }
    current.frame = requestAnimationFrame(tick)
  }, [])

  return { stageRef, backRef, floorRef, opened, toggle }
}
