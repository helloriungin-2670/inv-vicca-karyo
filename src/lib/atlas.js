// Display an individual generated asset without altering the source atlas pixels.
export function atlasStyle(src, crop) {
  if (!crop) return { backgroundImage: `url("${src}")` }
  const [x, y, width, height, sourceWidth, sourceHeight] = crop
  return {
    backgroundImage: `url("${src}")`,
    backgroundSize: `${sourceWidth / width * 100}% ${sourceHeight / height * 100}%`,
    backgroundPosition: `${sourceWidth === width ? 0 : x / (sourceWidth - width) * 100}% ${sourceHeight === height ? 0 : y / (sourceHeight - height) * 100}%`,
    backgroundRepeat: 'no-repeat',
    clipPath: crop[6],
    WebkitClipPath: crop[6],
  }
}

export function artworkMask(src, crop) {
  const art = atlasStyle(src, crop)
  const size = art.backgroundSize ?? 'contain'
  const position = art.backgroundPosition ?? 'center'
  return {
    maskImage: art.backgroundImage,
    maskSize: size,
    maskPosition: position,
    maskRepeat: 'no-repeat',
    WebkitMaskImage: art.backgroundImage,
    WebkitMaskSize: size,
    WebkitMaskPosition: position,
    WebkitMaskRepeat: 'no-repeat',
    clipPath: art.clipPath,
    WebkitClipPath: art.clipPath,
  }
}
