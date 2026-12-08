function hashString(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function shuffledRanks(count, seedKey) {
  const order = Array.from({ length: count }, (_, index) => index)
  let state = hashString(seedKey) || 1
  for (let i = count - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = state % (i + 1)
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  const ranks = new Array(count)
  order.forEach((slot, rank) => {
    ranks[slot] = rank
  })
  return ranks
}

export function ClarifyLine({ text, anim, delay = 0, seed = '' }) {
  const chars = Array.from(String(text))
  const dur = anim?.dur ?? 1850
  const intensity = anim?.intensity ?? 0.5

  if (anim?.type !== 'clarify') {
    return (
      <span className="cnv-line" style={{ '--anim-delay': `${delay}ms` }}>
        {text}
      </span>
    )
  }

  const visibleIndices = []
  chars.forEach((ch, index) => {
    if (!/\s/.test(ch)) visibleIndices.push(index)
  })
  const ranks = shuffledRanks(visibleIndices.length, `${seed}:${text}`)
  const rankByIndex = new Map()
  visibleIndices.forEach((charIndex, idx) => {
    rankByIndex.set(charIndex, ranks[idx])
  })

  const spread = dur * (0.44 + 0.28 * intensity)
  const charDur = Math.round(dur * 0.42)
  const denom = Math.max(1, visibleIndices.length - 1)

  return (
    <span className="cnv-line" style={{ '--anim-delay': `${delay}ms` }}>
      {chars.map((ch, index) => {
        if (/\s/.test(ch)) return ch
        const rank = rankByIndex.get(index) ?? 0
        const charDelay = Math.round(delay + (rank / denom) * spread)
        return (
          <span
            key={index}
            className={/[0-9]/.test(ch) ? 'cnv-char cnv-char--num' : 'cnv-char'}
            style={{
              '--char-delay': `${charDelay}ms`,
              '--char-dur': `${charDur}ms`,
            }}
          >
            {ch}
          </span>
        )
      })}
    </span>
  )
}
