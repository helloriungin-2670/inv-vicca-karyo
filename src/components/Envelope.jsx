import '../styles/envelope.css'
import { atlasStyle } from '../lib/atlas.js'

const shapedPanels = ['left', 'right', 'lower', 'upper']
const defaultFrame = [{ x: 2.7, y: 2.7, width: 94.6, height: 94.6, weight: 0.16 }]
const defaultUpper =
  'polygon(0 0, 100% 0, 100% 23.4%, 54.5% 59.3%, 53% 60.2%, 51.5% 60.8%, 50% 61%, 48.5% 60.8%, 47% 60.2%, 45.5% 59.3%, 0 23.4%)'

function paperStyle(config) {
  const tile = config.grainCrop
  const inset = tile ? Math.round(Math.min(tile[2], tile[3]) * 0.04) : 0
  const materialCrop = tile
    ? [tile[0] + inset, tile[1] + inset, tile[2] - inset * 2, tile[3] - inset * 2, tile[4], tile[5]]
    : undefined
  const grain = atlasStyle(config.grain, materialCrop)
  const upperShape = config.upperShape ?? defaultUpper
  const edge = Array.from(upperShape.matchAll(/([\d.]+)%?\s+([\d.]+)%?/g), ([, x, y]) => [Number(x), Number(y)]).slice(2)
  const edgeBand = [...edge, ...edge.slice().reverse().map(([x, y]) => [x, y - 0.22])]
  return {
    '--paper-color': config.color,
    '--grain-art': grain.backgroundImage,
    '--grain-size': grain.backgroundSize ?? '100% 100%',
    '--grain-position': grain.backgroundPosition ?? 'center',
    '--cover-ink': config.foil,
    '--upper-shape': upperShape,
    '--upper-edge-shape': 'polygon(' + edgeBand.map(([x, y]) => x + '% ' + y + '%').join(', ') + ')',
    '--lower-shape': config.lowerShape,
    '--lower-edge-shape': config.lowerEdgeShape,
  }
}

function PaperFrame({ config }) {
  return (
    <svg className="paper-line-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {defaultFrame.map(({ x, y, width, height, weight }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} stroke={config.foil} strokeWidth={weight} fill="none" />
      ))}
    </svg>
  )
}

function UpperAccents({ config }) {
  const accent = config.upperAccent
  if (!accent) return null
  const aspect = accent.crop[2] / accent.crop[3]
  const width = Math.min(16, (22 / (1125 / 1396)) * aspect)
  return [false, true].map((mirrored) => (
    <span
      key={String(mirrored)}
      className="cover-upper-accent"
      style={{
        ...atlasStyle(accent.art, accent.crop),
        left: `${mirrored ? 93 - width : 7}%`,
        top: '7%',
        width: `${width}%`,
        aspectRatio: aspect,
        transform: mirrored ? 'scaleX(-1)' : undefined,
      }}
    />
  ))
}

function CoverPrint({ content, config, side, guestName }) {
  return (
    <>
      {side === 'upper' && content.brand ? (
        <span className="cover-brand">
          <span className="cover-brand-text">{content.brand}</span>
        </span>
      ) : null}
      {side === 'upper' && content.initials ? (
        <span className="cover-initials" style={{ top: `${config.initialsY}%` }}>
          <span className="cover-initials-text">{content.initials}</span>
        </span>
      ) : null}
      {side === 'upper' && content.subtitle ? (
        <span className="cover-subtitle" style={{ top: `${config.subtitleY ?? 44.2}%` }}>
          <span className="cover-subtitle-text">{content.subtitle}</span>
        </span>
      ) : null}
      {side === 'lower' && guestName ? (
        <span
          className={`cover-guest${guestName.length > 36 ? ' cover-guest--long cover-guest--xlong' : guestName.length > 20 ? ' cover-guest--long' : ''}`}
          style={{ top: `${config.guestY ?? 79}%` }}
        >
          {content.guestPrefix ? <span className="cover-guest-prefix">{content.guestPrefix}</span> : null}
          <span className="cover-guest-name">{guestName}</span>
        </span>
      ) : null}
      {side === 'lower' && content.date ? (
        <span className="cover-date" style={{ top: `${config.dateY}%` }}>
          <span className="cover-date-text">{content.date}</span>
        </span>
      ) : null}
      {side === 'upper' && config.seal ? (
        <span
          className="cover-seal"
          style={{
            ...atlasStyle(config.seal, config.sealCrop),
            top: `${config.sealY ?? 52}%`,
            aspectRatio: config.sealCrop[2] / config.sealCrop[3],
          }}
        />
      ) : null}
    </>
  )
}

function PaperSurface({ config, content, side, guestName, inside = false }) {
  return (
    <div className={`paper-material paper-material--${side}`}>
      <PaperFrame config={config} />
      {!inside && side === 'upper' ? <UpperAccents config={config} /> : null}
      {!inside ? <CoverPrint config={config} content={content} side={side} guestName={guestName} /> : null}
    </div>
  )
}

export function Envelope({ config, content, guestName }) {
  return (
    <div className="popup-envelope" aria-hidden="true" style={paperStyle(config)}>
      <div className="envelope-panels">
        {['lower', 'upper'].map((side) => (
          <div className={`panel-shadow panel-shadow--${side}`} key={side}>
            <span />
          </div>
        ))}
        {shapedPanels.map((side) => (
          <div className={`paper-panel paper-panel--${side}`} key={side}>
            <div className="paper-face paper-front">
              <PaperSurface config={config} content={content} side={side} guestName={guestName} />
            </div>
            <div className="paper-face paper-inside">
              <PaperSurface config={config} content={content} side={side} guestName={guestName} inside />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
