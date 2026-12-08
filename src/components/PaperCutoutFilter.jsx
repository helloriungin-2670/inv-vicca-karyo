// One contour rule for every standing paper piece, regardless of image format.
export function PaperCutoutFilter({ id }) {
  return (
    <svg className="paper-filter-definitions" aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        <filter id={id} x="-6%" y="-6%" width="112%" height="112%" colorInterpolationFilters="sRGB">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.6" result="cutline" />
          <feFlood floodColor="#fffefb" result="paper" />
          <feComposite in="paper" in2="cutline" operator="in" result="paperBorder" />
          <feMerge>
            <feMergeNode in="paperBorder" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  )
}
