export const clamp = (value) => Math.min(1, Math.max(0, value))
export const between = (value, start, end) => clamp((value - start) / (end - start))
export const smooth = (value) => value * value * (3 - 2 * value)
export const paperRiseAt = (progress) => smooth(between(progress, .6, 1))
export const backdropOpenAt = (progress) => {
  const rise = between(progress, .4, 1)
  return rise * (1.42 - .42 * rise)
}

// The title sheet keeps its existing opening path, but closes toward the front.
export function createBackdropMotion(fromProgress, fromAngle, target) {
  const initialOpen = backdropOpenAt(fromProgress)
  return (progress) => {
    const open = backdropOpenAt(progress)
    if (target === 1) {
      const fraction = initialOpen < 1 ? clamp((open - initialOpen) / (1 - initialOpen)) : 1
      return fraction === 1 ? 0 : fromAngle * (1 - fraction)
    }
    const fraction = initialOpen > 0
      ? clamp((initialOpen - open) / initialOpen)
      : fromProgress > 0 ? clamp((fromProgress - progress) / fromProgress) : 1
    return fromAngle + (-90 - fromAngle) * fraction
  }
}

// Closing retraces the same front fold as opening: upright -> -90deg.
// A reversal starts at the actual current angle, avoiding a mid-fold jump.
export function createPaperMotion(fromProgress, fromAngle, target) {
  const initialRise = paperRiseAt(fromProgress)
  return (progress) => {
    const rise = paperRiseAt(progress)
    if (target === 1) {
      const fraction = initialRise < 1 ? clamp((rise - initialRise) / (1 - initialRise)) : 1
      return fraction === 1 ? 0 : fromAngle * (1 - fraction)
    }
    const fraction = initialRise > 0
      ? clamp((initialRise - rise) / initialRise)
      : fromProgress > 0 ? clamp((fromProgress - progress) / fromProgress) : 1
    return fromAngle + (-90 - fromAngle) * fraction
  }
}
