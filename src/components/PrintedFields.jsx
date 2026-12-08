import { ClarifyLine, shuffledRanks } from './ClarifyText.jsx'

const fallbackPalette = {
  'soft pink': '#f4c2cf',
  'blush pink': '#f2c5cf',
  'pastel pink': '#f6cbd6',
  pink: '#f2b8c6',
  'sage green': '#a8c1a0',
  sage: '#a8c1a0',
  'butter yellow': '#f7e29c',
  'pastel yellow': '#f8e6a8',
  yellow: '#f5dc8c',
  'dusty rose': '#d18e9f',
  ivory: '#faf6ec',
  cream: '#f7f0df',
  white: '#ffffff',
  lavender: '#cbb8df',
  'baby blue': '#b8d4e8',
  champagne: '#ebd7b7',
  gold: '#d8b773',
  terracotta: '#c98266',
  beige: '#e6d6be',
}

function resolveSwatchColor(token, palette) {
  const cleaned = token.trim()
  if (/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(cleaned)) return cleaned
  const key = cleaned.toLowerCase()
  return palette?.[key] ?? fallbackPalette[key] ?? cleaned
}

function animAttrs(anim, delayMs) {
  if (!anim) return {}
  return {
    'data-anim': anim.type,
    'data-anim-dur': String(anim.dur),
    'data-anim-intensity': String(anim.intensity),
    style: {
      '--anim-dur': `${anim.dur}ms`,
      '--anim-intensity': anim.intensity,
      '--anim-delay': `${delayMs}ms`,
    },
  }
}

export function PrintedFields({ fields, content, width, textAnim }) {
  return fields.map(({ key, kind, mapKey, label, palette, y, size, ink, font, tracking }, index) => {
    const value = content?.[key]
    if (!value) return null

    const delayMs = 220 + index * 95
    const anim = animAttrs(textAnim, delayMs)
    const baseStyle = {
      top: `${y}%`,
      fontSize: `${width * size}px`,
      color: ink,
      letterSpacing: tracking,
      ...anim.style,
    }

    if (kind === 'location') {
      const mapUrl = mapKey ? content?.[mapKey] : null
      return (
        <div
          key={key}
          className={`plate-field plate-field--location plate-field--${font}`}
          data-anim={anim['data-anim']}
          data-anim-dur={anim['data-anim-dur']}
          data-anim-intensity={anim['data-anim-intensity']}
          style={baseStyle}
        >
          <span className="plate-location-row">
            {textAnim ? (
              <ClarifyLine text={String(value)} anim={textAnim} delay={delayMs} seed={`${key}-loc`} />
            ) : (
              <span>{value}</span>
            )}
            {mapUrl ? (
              <a
                className="plate-map-link"
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka lokasi di Google Maps"
                aria-label={`Buka ${value} di Google Maps`}
                onClick={(event) => event.stopPropagation()}
                onPointerDown={(event) => event.stopPropagation()}
              >
                <svg viewBox="0 0 16 16" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 14s4.2-3.6 4.2-7.2A4.2 4.2 0 0 0 3.8 6.8C3.8 10.4 8 14 8 14Z" />
                  <circle cx="8" cy="6.8" r="1.4" />
                </svg>
                <span>Maps</span>
                <svg viewBox="0 0 16 16" width="8" height="8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6.2 3.5h6.3v6.3M12.5 3.5 5.2 10.8" />
                </svg>
              </a>
            ) : null}
          </span>
        </div>
      )
    }

    if (kind === 'swatches') {
      const tokens = value.split(/[/,|·]+/).map((item) => item.trim()).filter(Boolean)
      if (!tokens.length) return null

      const isClarify = textAnim?.type === 'clarify'
      const dur = textAnim?.dur ?? 1850
      const intensity = textAnim?.intensity ?? 0.5
      const labelChars = label ? Array.from(label) : []
      const visibleLabelCount = labelChars.filter((ch) => !/\s/.test(ch)).length
      const totalItems = visibleLabelCount + tokens.length
      const ranks = isClarify ? shuffledRanks(totalItems, `${key}:${label ?? ''}:${value}`) : []
      const spread = dur * (0.44 + 0.28 * intensity)
      const charDur = Math.round(dur * 0.42)
      const denom = Math.max(1, totalItems - 1)
      let cursor = 0

      return (
        <div
          key={key}
          className={`plate-field plate-field--swatches plate-field--${font}`}
          data-anim={anim['data-anim']}
          data-anim-dur={anim['data-anim-dur']}
          data-anim-intensity={anim['data-anim-intensity']}
          style={baseStyle}
          aria-label={`${label ? `${label}: ` : ''}${value}`}
        >
          <span
            className={textAnim ? 'cnv-line plate-swatch-line' : 'plate-swatch-line'}
            style={textAnim ? { '--anim-delay': `${delayMs}ms` } : undefined}
          >
            {label ? (
              <span className="plate-swatch-label">
                {isClarify ? labelChars.map((ch, i) => {
                  if (/\s/.test(ch)) return ch
                  const rank = ranks[cursor++] ?? 0
                  const charDelay = Math.round(delayMs + (rank / denom) * spread)
                  return (
                    <span key={i} className="cnv-char" style={{ '--char-delay': `${charDelay}ms`, '--char-dur': `${charDur}ms` }}>
                      {ch}
                    </span>
                  )
                }) : label}
              </span>
            ) : null}
            <span className="plate-swatch-row">
              {tokens.map((token, i) => {
                const dotStyle = { backgroundColor: resolveSwatchColor(token, palette) }
                if (isClarify) {
                  const rank = ranks[cursor++] ?? 0
                  dotStyle['--char-delay'] = `${Math.round(delayMs + (rank / denom) * spread)}ms`
                  dotStyle['--char-dur'] = `${charDur}ms`
                }
                return (
                  <span
                    key={`${token}-${i}`}
                    className={isClarify ? 'plate-swatch-dot cnv-char' : 'plate-swatch-dot'}
                    title={token}
                    style={dotStyle}
                  />
                )
              })}
            </span>
          </span>
        </div>
      )
    }

    if (textAnim) {
      const lines = String(value).split('\n')
      return (
        <div
          key={key}
          className={`plate-field plate-field--${font}`}
          data-anim={anim['data-anim']}
          data-anim-dur={anim['data-anim-dur']}
          data-anim-intensity={anim['data-anim-intensity']}
          style={baseStyle}
        >
          {lines.map((line, i) => (
            <ClarifyLine
              key={i}
              text={line}
              anim={textAnim}
              delay={delayMs + i * 90}
              seed={`${key}-${i}`}
            />
          ))}
        </div>
      )
    }

    return (
      <p key={key} className={`plate-field plate-field--${font}`} style={baseStyle}>{value}</p>
    )
  })
}
