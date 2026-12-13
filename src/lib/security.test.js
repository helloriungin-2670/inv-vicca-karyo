import { describe, expect, test } from 'bun:test'
import {
  checkActiveDevTools,
  checkDesktopDimensionHeuristic,
  isBlockedDevToolsShortcut,
  isEditableElement,
  resolveIsSecured,
  setupProtection,
} from './security.js'

function createTarget(tagName = 'div', extra = {}) {
  return {
    tagName,
    isContentEditable: false,
    getAttribute: () => null,
    closest: () => null,
    ...extra,
  }
}

function createFakeHost({ outerWidth = 1440, outerHeight = 900, innerWidth = 1440, innerHeight = 820, inIframe = false } = {}) {
  const winListeners = new Map()
  const docListeners = new Map()
  const intervals = new Set()
  let nextIntervalId = 1

  const add = (map) => (type, fn) => {
    if (!map.has(type)) map.set(type, new Set())
    map.get(type).add(fn)
  }
  const remove = (map) => (type, fn) => {
    map.get(type)?.delete(fn)
  }
  const emit = (map) => (type, event) => {
    for (const fn of map.get(type) ?? []) fn(event)
  }

  const win = {
    outerWidth,
    outerHeight,
    innerWidth,
    innerHeight,
    getSelection: () => ({ toString: () => '' }),
    location: { replace: () => {} },
    addEventListener: add(winListeners),
    removeEventListener: remove(winListeners),
    setInterval: (fn) => {
      const id = nextIntervalId++
      intervals.add(id)
      return id
    },
    clearInterval: (id) => {
      intervals.delete(id)
    },
  }
  win.self = win
  win.top = inIframe ? {} : win

  const doc = {
    documentElement: { innerHTML: '<div>ok</div>' },
    addEventListener: add(docListeners),
    removeEventListener: remove(docListeners),
  }

  return {
    win,
    doc,
    winListeners,
    docListeners,
    intervals,
    emitWin: emit(winListeners),
    emitDoc: emit(docListeners),
  }
}

describe('resolveIsSecured flag semantics', () => {
  test('defaults to true unless env string is strictly "false"', () => {
    expect(resolveIsSecured(undefined)).toBe(true)
    expect(resolveIsSecured(null)).toBe(true)
    expect(resolveIsSecured('')).toBe(true)
    expect(resolveIsSecured('true')).toBe(true)
    expect(resolveIsSecured('FALSE')).toBe(true)
    expect(resolveIsSecured('0')).toBe(true)
    expect(resolveIsSecured('false')).toBe(false)
  })
})

describe('editable elements & keyboard shortcuts', () => {
  test('detects input, textarea, select, and contenteditable targets', () => {
    expect(isEditableElement(createTarget('input'))).toBe(true)
    expect(isEditableElement(createTarget('TEXTAREA'))).toBe(true)
    expect(isEditableElement(createTarget('select'))).toBe(true)
    expect(isEditableElement(createTarget('div', { isContentEditable: true }))).toBe(true)
    expect(isEditableElement(createTarget('span', { closest: () => ({}) }))).toBe(true)
    expect(isEditableElement(createTarget('div'))).toBe(false)
  })

  test('blocks common DevTools shortcuts outside editable elements but allows normal shortcuts', () => {
    const winNav = { platform: 'Win32', userAgent: 'Windows' }
    const macNav = { platform: 'MacIntel', userAgent: 'Macintosh' }
    const body = createTarget('div')
    const input = createTarget('input')

    expect(isBlockedDevToolsShortcut({ key: 'F12', code: 'F12', target: body }, winNav)).toBe(true)
    expect(isBlockedDevToolsShortcut({ key: 'I', ctrlKey: true, shiftKey: true, target: body }, winNav)).toBe(true)
    expect(isBlockedDevToolsShortcut({ key: 'J', ctrlKey: true, shiftKey: true, target: body }, winNav)).toBe(true)
    expect(isBlockedDevToolsShortcut({ key: 'C', ctrlKey: true, shiftKey: true, target: body }, winNav)).toBe(true)
    expect(isBlockedDevToolsShortcut({ key: 'u', ctrlKey: true, target: body }, winNav)).toBe(true)
    expect(isBlockedDevToolsShortcut({ key: 'I', metaKey: true, altKey: true, target: body }, macNav)).toBe(true)
    expect(isBlockedDevToolsShortcut({ key: 'U', metaKey: true, altKey: true, target: body }, macNav)).toBe(true)

    // Never block inside editable input
    expect(isBlockedDevToolsShortcut({ key: 'F12', target: input }, winNav)).toBe(false)
    expect(isBlockedDevToolsShortcut({ key: 'I', ctrlKey: true, shiftKey: true, target: input }, winNav)).toBe(false)

    // Never block regular copy/paste/save/print/tab/escape
    expect(isBlockedDevToolsShortcut({ key: 'c', ctrlKey: true, target: body }, winNav)).toBe(false)
    expect(isBlockedDevToolsShortcut({ key: 'v', ctrlKey: true, target: body }, winNav)).toBe(false)
    expect(isBlockedDevToolsShortcut({ key: 's', ctrlKey: true, target: body }, winNav)).toBe(false)
    expect(isBlockedDevToolsShortcut({ key: 'p', ctrlKey: true, target: body }, winNav)).toBe(false)
    expect(isBlockedDevToolsShortcut({ key: 'Tab', target: body }, winNav)).toBe(false)
    expect(isBlockedDevToolsShortcut({ key: 'Escape', target: body }, winNav)).toBe(false)
  })
})

describe('iframe-safe DevTools detection & lifecycle cleanup', () => {
  test('skips desktop dimension heuristic inside iframe and mobile, excludes zoom, catches docked DevTools', () => {
    const deskNav = { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    const mobNav = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' }

    // Docked side DevTools on desktop top-level -> detected
    const docked = createFakeHost({ outerWidth: 1440, innerWidth: 1000, outerHeight: 900, innerHeight: 820 })
    expect(checkDesktopDimensionHeuristic(docked.win, deskNav)).toBe(true)

    // Same dimensions inside riungin.id catalog iframe -> safe (false)
    const framed = createFakeHost({ outerWidth: 1440, innerWidth: 1000, outerHeight: 900, innerHeight: 820, inIframe: true })
    expect(checkDesktopDimensionHeuristic(framed.win, deskNav)).toBe(false)

    // Mobile device -> safe (false)
    expect(checkDesktopDimensionHeuristic(docked.win, mobNav)).toBe(false)

    // Browser zoom (both width and height exceed threshold) -> excluded (false)
    const zoomed = createFakeHost({ outerWidth: 1440, innerWidth: 1100, outerHeight: 900, innerHeight: 550 })
    expect(checkDesktopDimensionHeuristic(zoomed.win, deskNav)).toBe(false)
  })

  test('triggers block on debugger timing delta > 250ms', () => {
    const host = createFakeHost()
    let now = 0
    const perf = { now: () => now }
    let blocked = 0

    const detected = checkActiveDevTools({
      enabled: true,
      win: host.win,
      doc: host.doc,
      nav: { userAgent: 'Windows' },
      perf,
      runDebugger: () => { now += 300 },
      onBlock: () => { blocked += 1 },
    })

    expect(detected).toBe(true)
    expect(blocked).toBe(1)
  })

  test('attaches zero listeners when enabled=false and cleans up all listeners/intervals on unmount', () => {
    const disabledHost = createFakeHost()
    const disabledCleanup = setupProtection({
      enabled: false,
      win: disabledHost.win,
      doc: disabledHost.doc,
      nav: { userAgent: 'Windows' },
      perf: { now: () => 0 },
      runDebugger: () => {},
    })
    expect(disabledHost.winListeners.size).toBe(0)
    expect(disabledHost.docListeners.size).toBe(0)
    expect(disabledHost.intervals.size).toBe(0)
    disabledCleanup()

    const activeHost = createFakeHost()
    const cleanup = setupProtection({
      enabled: true,
      win: activeHost.win,
      doc: activeHost.doc,
      nav: { platform: 'Win32', userAgent: 'Windows' },
      perf: { now: () => 0 },
      runDebugger: () => {},
    })

    expect(activeHost.winListeners.get('keydown').size).toBe(1)
    expect(activeHost.winListeners.get('resize').size).toBe(1)
    expect(activeHost.docListeners.get('contextmenu').size).toBe(1)
    expect(activeHost.docListeners.get('dragstart').size).toBe(1)
    expect(activeHost.intervals.size).toBe(1)

    // Context menu prevented on decorative div, allowed on link & input
    let divPrevented = false
    activeHost.emitDoc('contextmenu', { target: createTarget('div'), preventDefault: () => { divPrevented = true } })
    expect(divPrevented).toBe(true)

    let inputPrevented = false
    activeHost.emitDoc('contextmenu', { target: createTarget('input'), preventDefault: () => { inputPrevented = true } })
    expect(inputPrevented).toBe(false)

    // Cleanup removes all listeners and timers cleanly
    cleanup()
    expect(activeHost.winListeners.get('keydown').size).toBe(0)
    expect(activeHost.winListeners.get('resize').size).toBe(0)
    expect(activeHost.docListeners.get('contextmenu').size).toBe(0)
    expect(activeHost.docListeners.get('dragstart').size).toBe(0)
    expect(activeHost.intervals.size).toBe(0)
  })
})
