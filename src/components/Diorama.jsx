import { PrintedFields } from './PrintedFields.jsx'
import { ClarifyLine } from './ClarifyText.jsx'
import { atlasStyle, artworkMask } from '../lib/atlas.js'

function AnimatedBlock({ text, anim, delay, seed, className }) {
  if (!text) return null
  const lines = String(text).split('\n')
  return (
    <div
      className={className}
      data-anim={anim.type}
      data-anim-dur={String(anim.dur)}
      data-anim-intensity={String(anim.intensity)}
      style={{ '--anim-dur': `${anim.dur}ms`, '--anim-intensity': anim.intensity, '--anim-delay': `${delay}ms` }}
    >
      {lines.map((line, i) => (
        <ClarifyLine key={i} text={line} anim={anim} delay={delay + i * 75} seed={`${seed}-${i}`} />
      ))}
    </div>
  )
}

function Heading({ config, content, textAnim }) {
  return (
    <div
      className="invitation-heading"
      style={{
        '--title-ink': config.titleInk,
        '--name-ink': config.nameInk,
        '--parent-ink': config.parentInk,
        '--accent-ink': config.accentInk,
      }}
    >
      <div className="heading-oval-card">
        {config.oval && (
          <span
            className="heading-oval-art"
            style={atlasStyle(config.oval.art, config.oval.crop)}
            aria-hidden="true"
          />
        )}
        <div className="heading-oval-copy">
          <div
            className="invitation-heading-title"
            role="heading"
            aria-level={1}
            data-anim={textAnim.type}
            data-anim-dur={String(textAnim.dur)}
            data-anim-intensity={String(textAnim.intensity)}
            style={{ '--anim-dur': `${textAnim.dur}ms`, '--anim-intensity': textAnim.intensity, '--anim-delay': '0ms' }}
          >
            <ClarifyLine text={content.title} anim={textAnim} delay={0} seed="heading-title" />
          </div>

          <span className="heading-rule" aria-hidden="true" />

          <div className="heading-person">
            <AnimatedBlock
              text={content.brideName}
              anim={textAnim}
              delay={120}
              seed="bride-name"
              className="heading-person-name"
            />
            <AnimatedBlock
              text={content.brideParents}
              anim={textAnim}
              delay={200}
              seed="bride-parents"
              className="heading-person-parents"
            />
          </div>

          <div
            className="heading-conjunction"
            data-anim={textAnim.type}
            data-anim-dur={String(textAnim.dur)}
            data-anim-intensity={String(textAnim.intensity)}
            style={{ '--anim-dur': `${textAnim.dur}ms`, '--anim-intensity': textAnim.intensity, '--anim-delay': '290ms' }}
          >
            <ClarifyLine text={content.conjunction || '&'} anim={textAnim} delay={290} seed="conjunction" />
          </div>

          <div className="heading-person">
            <AnimatedBlock
              text={content.groomName}
              anim={textAnim}
              delay={350}
              seed="groom-name"
              className="heading-person-name"
            />
            <AnimatedBlock
              text={content.groomParents}
              anim={textAnim}
              delay={430}
              seed="groom-parents"
              className="heading-person-parents"
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function Nameplate({ config, content, textAnim }) {
  return (
    <div className="nameplate" style={{ '--plate-width': `${config.width}px`, height: `${config.height}px` }}>
      <span className="nameplate-art" style={atlasStyle(config.art, config.crop)} />
      <PrintedFields fields={config.fields} content={content} width={config.width} textAnim={textAnim} />
    </div>
  )
}

function ArtworkLayer({ layer }) {
  const style = {
    '--art-width': `${layer.width}px`,
    '--art-height': `${layer.height}px`,
    '--art-depth': `${layer.depth}px`,
    '--art-x': `${layer.x}px`,
    '--art-mirror': layer.mirrored ? -1 : 1,
  }

  return (
    <>
      <span className="artwork-cast-shadow" style={style}>
        <span style={artworkMask(layer.src, layer.crop)} />
      </span>
      <span className="artwork-shadow" style={style} />
      <div className="diorama-layer" style={style}>
        <div className="paper-hinge">
          <div className={`artwork${layer.mirrored ? ' artwork--mirrored' : ''}`}>
            <span className="artwork-back" aria-hidden="true">
              <span className="artwork-back-print" style={artworkMask(layer.src, layer.crop)} />
            </span>
            <div className="artwork-front">
              <span
                className={`artwork-sprite${layer.sway ? ' artwork-sway' : ''}`}
                style={{
                  ...atlasStyle(layer.src, layer.crop),
                  '--ornament-angle': layer.sway ? `${layer.sway}deg` : undefined,
                  '--ornament-delay': layer.mirrored ? '-1.7s' : '0s',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export function Diorama({ design, content, open, backRef, floorRef }) {
  return (
    <div className="scene-camera" aria-hidden={!open}>
      <article className="scene-world" aria-label={content.envelope.initials}>
        <div className="scene-back" ref={backRef}>
          <div className="scene-background" style={atlasStyle(design.backdrop.art, design.backdrop.crop)} />
          <Heading config={design.backdrop} content={content.heading} textAnim={design.textAnim} />
        </div>
        <div className="scene-floor" ref={floorRef}>
          <div className="floor-art" style={atlasStyle(design.floor.art, design.floor.crop)} />
          <Nameplate config={design.nameplate} content={content.nameplate} textAnim={design.textAnim} />
        </div>
        {design.layers.map((layer) => (
          <ArtworkLayer key={`${layer.id}-${layer.x}`} layer={layer} />
        ))}
      </article>
    </div>
  )
}
