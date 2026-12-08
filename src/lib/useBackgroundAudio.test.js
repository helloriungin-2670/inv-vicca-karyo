import { describe, expect, test } from 'bun:test'
import { bindAudioLifecycle } from './useBackgroundAudio.js'

function createEmitter() {
  const listeners = new Map()
  return {
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type).add(fn)
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn)
    },
    emit(type) {
      for (const fn of listeners.get(type) ?? []) fn()
    },
  }
}

function createFakeAudio() {
  const emitter = createEmitter()
  const audio = {
    paused: true,
    playCount: 0,
    pauseCount: 0,
    addEventListener: emitter.addEventListener,
    removeEventListener: emitter.removeEventListener,
    play() {
      audio.paused = false
      audio.playCount += 1
      emitter.emit('play')
      return Promise.resolve()
    },
    pause() {
      if (!audio.paused) {
        audio.paused = true
        audio.pauseCount += 1
        emitter.emit('pause')
      }
    },
  }
  return audio
}

describe('bindAudioLifecycle unfocus auto-pause', () => {
  test('auto-pauses on blur and auto-resumes on focus when audio was playing', () => {
    const audio = createFakeAudio()
    const doc = { ...createEmitter(), hidden: false }
    const win = createEmitter()
    let playing = false
    const binding = bindAudioLifecycle(audio, { doc, win, onStateChange: (v) => { playing = v } })

    audio.play()
    expect(playing).toBe(true)

    win.emit('blur')
    expect(audio.paused).toBe(true)
    expect(playing).toBe(false)

    win.emit('focus')
    expect(audio.paused).toBe(false)
    expect(playing).toBe(true)

    binding.cleanup()
  })

  test('auto-pauses when tab becomes hidden and resumes when visible again', () => {
    const audio = createFakeAudio()
    const doc = { ...createEmitter(), hidden: false }
    const win = createEmitter()
    let playing = false
    const binding = bindAudioLifecycle(audio, { doc, win, onStateChange: (v) => { playing = v } })

    audio.play()
    doc.hidden = true
    doc.emit('visibilitychange')
    expect(audio.paused).toBe(true)
    expect(playing).toBe(false)

    // Focus while still hidden must NOT resume
    win.emit('focus')
    expect(audio.paused).toBe(true)

    doc.hidden = false
    doc.emit('visibilitychange')
    expect(audio.paused).toBe(false)
    expect(playing).toBe(true)

    binding.cleanup()
  })

  test('auto-pauses on pagehide and freeze', () => {
    const audio = createFakeAudio()
    const doc = { ...createEmitter(), hidden: false }
    const win = createEmitter()
    const binding = bindAudioLifecycle(audio, { doc, win })

    audio.play()
    win.emit('pagehide')
    expect(audio.paused).toBe(true)

    win.emit('pageshow')
    expect(audio.paused).toBe(false)

    win.emit('freeze')
    expect(audio.paused).toBe(true)

    binding.cleanup()
  })

  test('respects manual pause and never auto-resumes on refocus', () => {
    const audio = createFakeAudio()
    const doc = { ...createEmitter(), hidden: false }
    const win = createEmitter()
    const binding = bindAudioLifecycle(audio, { doc, win })

    audio.play()
    binding.clearUnfocusFlag()
    audio.pause()

    win.emit('blur')
    win.emit('focus')
    expect(audio.paused).toBe(true)

    doc.hidden = true
    doc.emit('visibilitychange')
    doc.hidden = false
    doc.emit('visibilitychange')
    expect(audio.paused).toBe(true)

    binding.cleanup()
  })
})
