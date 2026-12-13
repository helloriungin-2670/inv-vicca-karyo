import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal, preload } from 'react-dom'
import { Envelope } from './components/Envelope.jsx'
import { Diorama } from './components/Diorama.jsx'
import { PaperCutoutFilter } from './components/PaperCutoutFilter.jsx'
import { usePaperFold } from './lib/usePaperFold.js'
import { useBackgroundAudio } from './lib/useBackgroundAudio.js'
import { useProtection } from './lib/security.js'
import { atlasStyle } from './lib/atlas.js'
import { fetchRemoteRsvp, readGuestFromUrl, readSavedRsvp, submitRsvpRecord } from './lib/rsvpSheet.js'
import { content, design, music, rsvpEndpoint } from './invitation.js'
import './styles/invitation.css'

function MusicButton({ isPlaying, visible, onToggle }) {
  return (
    <button
      className={`music-toggle${isPlaying ? ' music-toggle--playing' : ''}${visible ? ' music-toggle--visible' : ''}`}
      type="button"
      aria-label={isPlaying ? 'Jeda musik' : 'Putar musik'}
      aria-pressed={isPlaying}
      title={isPlaying ? 'Jeda musik' : 'Putar musik'}
      tabIndex={visible ? 0 : -1}
      onClick={(event) => {
        event.stopPropagation()
        onToggle()
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {isPlaying ? (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
          <rect x="6.5" y="5" width="3.8" height="14" rx="1.4" />
          <rect x="13.7" y="5" width="3.8" height="14" rx="1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
          <path d="M8 5.6c0-1.1 1.2-1.8 2.1-1.2l9.2 5.9c.9.6.9 1.9 0 2.4l-9.2 5.9C9.2 19.2 8 18.5 8 17.4V5.6Z" />
        </svg>
      )}
    </button>
  )
}

function RsvpSection({ visible, copy, guest, remoteRecord, defaultGuest, modalOpen, onModalOpenChange }) {
  const [saved, setSaved] = useState(() => readSavedRsvp(guest.uid))
  const initialPrefill = guest.hasCustomName ? guest.name : ''
  const [attendance, setAttendance] = useState(() => saved?.attendance ?? '')
  const [guestName, setGuestName] = useState(() => saved?.name ?? initialPrefill)
  const [pax, setPax] = useState(() => saved?.pax ?? '1')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const backdropPressedRef = useRef(false)

  useEffect(() => {
    if (!remoteRecord) return
    setSaved(remoteRecord)
    setAttendance(remoteRecord.attendance || '')
    if (remoteRecord.name) setGuestName(remoteRecord.name)
    if (remoteRecord.pax) setPax(remoteRecord.pax)
  }, [remoteRecord])

  const stop = (event) => event.stopPropagation()

  const openModal = (event) => {
    event.stopPropagation()
    if (saved) {
      setAttendance(saved.attendance)
      setGuestName(saved.name || initialPrefill)
      setPax(saved.pax || '1')
    } else if (!guestName && initialPrefill) {
      setGuestName(initialPrefill)
    }
    setError('')
    backdropPressedRef.current = false
    onModalOpenChange(true)
  }

  const closeModal = (event) => {
    event?.stopPropagation()
    backdropPressedRef.current = false
    onModalOpenChange(false)
    setError('')
    try { window.scrollTo(0, 0) } catch {}
  }

  const handleBackdropPointerDown = (event) => {
    event.stopPropagation()
    backdropPressedRef.current = event.target === event.currentTarget
  }

  const handleBackdropClick = (event) => {
    event.stopPropagation()
    if (backdropPressedRef.current && event.target === event.currentTarget) {
      closeModal(event)
    }
    backdropPressedRef.current = false
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!attendance) {
      setError('Mohon pilih Hadir atau Tidak Hadir terlebih dahulu.')
      return
    }
    const cleanName = guestName.trim()
    if (!cleanName) {
      setError('Mohon isi nama Anda terlebih dahulu.')
      return
    }
    setSubmitting(true)
    const effectivePax = attendance === 'hadir' ? pax || '1' : ''
    const notesText = attendance === 'hadir' ? `${effectivePax} Pax` : '-'
    const record = {
      uid: guest.uid || '',
      attendance,
      name: cleanName,
      pax: effectivePax,
      notes: notesText,
      invitedAs: guest.name || defaultGuest,
      submittedAt: new Date().toISOString(),
    }
    await submitRsvpRecord(record, rsvpEndpoint)
    try {
      if (typeof window.ttq?.track === 'function') {
        window.ttq.track('CompleteRegistration', { content_name: 'RSVP' })
      }
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'CompleteRegistration', { content_name: 'RSVP' })
      }
    } catch {
      // Ignore analytics errors from ad blockers.
    }
    setSaved(record)
    setSubmitting(false)
    backdropPressedRef.current = false
    onModalOpenChange(false)
    setError('')
    try { window.scrollTo(0, 0) } catch {}
  }

  return (
    <>
      <div
        className={`rsvp-integrated${visible ? ' rsvp-integrated--visible' : ''}`}
        aria-hidden={!visible}
        onClick={stop}
        onPointerDown={stop}
      >
        {saved ? (
          <div className="rsvp-confirmed-inline" role="status" aria-live="polite">
            <span className="rsvp-confirmed-check" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3.2 8.4 6.5 11.6 12.8 4.6" />
              </svg>
            </span>
            <span className="rsvp-confirmed-label">{copy.confirmedTitle}</span>
            <button
              type="button"
              className="rsvp-inline-change"
              tabIndex={visible ? 0 : -1}
              onClick={openModal}
            >
              {copy.changeLabel}
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="rsvp-integrated-btn"
            tabIndex={visible ? 0 : -1}
            onClick={openModal}
          >
            <span>{copy.triggerLabel}</span>
            <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3.5 8h9M8.8 4.5 12.5 8l-3.7 3.5" />
            </svg>
          </button>
        )}
      </div>

      {modalOpen && visible
        ? createPortal(
            <div
              className="rsvp-modal-backdrop"
              role="dialog"
              aria-modal="true"
              aria-labelledby="rsvp-modal-heading"
              onClick={handleBackdropClick}
              onPointerDown={handleBackdropPointerDown}
              onTouchStart={stop}
            >
              <form
                className="rsvp-modal-card"
                onClick={stop}
                onPointerDown={stop}
                onTouchStart={stop}
                onSubmit={handleSubmit}
                noValidate
              >
                <div className="rsvp-form-head">
                  <h2 id="rsvp-modal-heading" className="rsvp-form-title">{copy.triggerLabel}</h2>
                  <button
                    type="button"
                    className="rsvp-close-btn"
                    aria-label="Tutup"
                    onClick={closeModal}
                  >
                    ×
                  </button>
                </div>

                <div className="rsvp-field">
                  <span className="rsvp-field-label">{copy.question}</span>
                  <div className="rsvp-dock-buttons" role="group" aria-label={copy.question}>
                    <button
                      type="button"
                      className={`rsvp-btn rsvp-btn--yes${attendance === 'hadir' ? ' rsvp-btn--active' : ''}`}
                      aria-pressed={attendance === 'hadir'}
                      onClick={() => { setAttendance('hadir'); setError('') }}
                    >
                      <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3.2 8.4 6.5 11.6 12.8 4.6" />
                      </svg>
                      <span>{copy.yesLabel}</span>
                    </button>
                    <button
                      type="button"
                      className={`rsvp-btn rsvp-btn--no${attendance === 'tidak' ? ' rsvp-btn--active' : ''}`}
                      aria-pressed={attendance === 'tidak'}
                      onClick={() => { setAttendance('tidak'); setError('') }}
                    >
                      <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                        <path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8" />
                      </svg>
                      <span>{copy.noLabel}</span>
                    </button>
                  </div>
                </div>

                <label className="rsvp-field">
                  <span className="rsvp-field-label">{copy.nameLabel}</span>
                  <input
                    type="text"
                    className="rsvp-input"
                    value={guestName}
                    placeholder={copy.namePlaceholder}
                    maxLength={60}
                    autoComplete="name"
                    onChange={(event) => {
                      setGuestName(event.target.value)
                      if (error) setError('')
                    }}
                  />
                </label>

                {attendance !== 'tidak' ? (
                  <div className="rsvp-field">
                    <span className="rsvp-field-label">{copy.paxLabel}</span>
                    <div className="rsvp-pax-row" role="group" aria-label={copy.paxLabel}>
                      {(copy.paxOptions || ['1', '2', '3', '4+']).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`rsvp-chip${pax === opt ? ' rsvp-chip--active' : ''}`}
                          aria-pressed={pax === opt}
                          onClick={() => setPax(opt)}
                        >
                          {opt} Tamu
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {copy.noteText ? <p className="rsvp-note-box">{copy.noteText}</p> : null}

                {error ? <p className="rsvp-error" role="alert">{error}</p> : null}

                <button
                  type="submit"
                  className="rsvp-submit-btn"
                  disabled={submitting}
                >
                  {submitting ? 'Mengirim…' : copy.submitLabel}
                </button>
              </form>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}

export function App() {
  useProtection()
  const paperFilterId = `paper-cutline-${useId()}`
  preload(design.cover.art, { as: 'image' })
  preload(design.cover.grain, { as: 'image' })

  const [modalOpen, setModalOpen] = useState(false)
  const { stageRef, backRef, floorRef, opened, toggle } = usePaperFold({ locked: modalOpen })
  const bgm = useBackgroundAudio()
  const initialGuest = useMemo(
    () => readGuestFromUrl(content.envelope.defaultGuest),
    [],
  )
  const [guest, setGuest] = useState(initialGuest)
  const [remoteRecord, setRemoteRecord] = useState(null)

  useEffect(() => {
    if (!initialGuest.uid || !rsvpEndpoint) return undefined
    let active = true
    fetchRemoteRsvp(initialGuest.uid, rsvpEndpoint).then((res) => {
      if (!active || !res?.found) return
      if (res.guestName) {
        setGuest((prev) => ({ ...prev, name: res.guestName, hasCustomName: true }))
      }
      if (res.record) setRemoteRecord(res.record)
    })
    return () => { active = false }
  }, [initialGuest.uid])

  const label = opened ? content.envelope.closeLabel : content.envelope.openLabel

  const handleToggle = () => {
    if (modalOpen) return
    if (!opened) {
      bgm.play()
    } else {
      bgm.stop()
    }
    toggle()
  }

  return (
    <main
      className="invitation-preview puc-root invitation-preview--harmony-wedding"
      ref={stageRef}
      data-fold="closed"
      data-modal-open={modalOpen ? 'true' : undefined}
      style={{ '--paper-outline-filter': `url("#${paperFilterId}")` }}
    >
      <PaperCutoutFilter id={paperFilterId} />
      <audio ref={bgm.audioRef} src={music.src} loop preload="metadata" playsInline aria-hidden="true" />
      <div className="preview-ambient" style={atlasStyle(design.backdrop.art, design.backdrop.crop)} />
      <Diorama design={design} content={content} open={opened} backRef={backRef} floorRef={floorRef} />
      <Envelope config={design.cover} content={content.envelope} guestName={guest.name} />
      <button
        className="preview-toggle"
        type="button"
        aria-label={label}
        aria-expanded={opened}
        disabled={modalOpen}
        onClick={handleToggle}
      />
      <MusicButton isPlaying={bgm.isPlaying} visible={opened} onToggle={bgm.toggle} />
      <RsvpSection
        visible={opened}
        copy={content.rsvp}
        guest={guest}
        remoteRecord={remoteRecord}
        defaultGuest={content.envelope.defaultGuest}
        modalOpen={modalOpen}
        onModalOpenChange={setModalOpen}
      />
    </main>
  )
}
