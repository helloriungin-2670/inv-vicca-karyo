import { useCallback, useEffect, useRef, useState } from 'react'

export function bindAudioLifecycle(audio, { doc = document, win = window, onStateChange } = {}) {
  let pausedByUnfocus = false

  const onPlay = () => onStateChange?.(true)
  const onPause = () => onStateChange?.(false)

  const pauseOnUnfocus = () => {
    if (!audio.paused) {
      pausedByUnfocus = true
      audio.pause()
    }
  }

  const resumeOnFocus = () => {
    if (doc.hidden || !pausedByUnfocus) return
    pausedByUnfocus = false
    const promise = audio.play()
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => onStateChange?.(false))
    }
  }

  const onVisibilityChange = () => {
    if (doc.hidden) {
      pauseOnUnfocus()
    } else {
      resumeOnFocus()
    }
  }

  audio.addEventListener('play', onPlay)
  audio.addEventListener('pause', onPause)
  audio.addEventListener('ended', onPause)
  doc.addEventListener('visibilitychange', onVisibilityChange)
  win.addEventListener('blur', pauseOnUnfocus)
  win.addEventListener('pagehide', pauseOnUnfocus)
  win.addEventListener('freeze', pauseOnUnfocus)
  win.addEventListener('focus', resumeOnFocus)
  win.addEventListener('pageshow', resumeOnFocus)

  return {
    clearUnfocusFlag() {
      pausedByUnfocus = false
    },
    cleanup() {
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      audio.removeEventListener('ended', onPause)
      doc.removeEventListener('visibilitychange', onVisibilityChange)
      win.removeEventListener('blur', pauseOnUnfocus)
      win.removeEventListener('pagehide', pauseOnUnfocus)
      win.removeEventListener('freeze', pauseOnUnfocus)
      win.removeEventListener('focus', resumeOnFocus)
      win.removeEventListener('pageshow', resumeOnFocus)
    },
  }
}

export function useBackgroundAudio() {
  const audioRef = useRef(null)
  const lifecycleRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined
    const binding = bindAudioLifecycle(audio, { onStateChange: setIsPlaying })
    lifecycleRef.current = binding
    return () => {
      binding.cleanup()
      lifecycleRef.current = null
    }
  }, [])

  const play = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    lifecycleRef.current?.clearUnfocusFlag()
    audio.currentTime = 0
    const promise = audio.play()
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => setIsPlaying(false))
    }
  }, [])

  const stop = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    lifecycleRef.current?.clearUnfocusFlag()
    audio.pause()
    audio.currentTime = 0
    setIsPlaying(false)
  }, [])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    lifecycleRef.current?.clearUnfocusFlag()
    if (audio.paused) {
      const promise = audio.play()
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => setIsPlaying(false))
      }
    } else {
      audio.pause()
    }
  }, [])

  return { audioRef, isPlaying, play, stop, toggle }
}
