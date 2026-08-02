/**
 * Icon — references a symbol defined by <IconSprite /> via <use href="#i-name" />.
 * Mirrors the prototype's `icon(name, className)` helper in app.js.
 * Stroke/fill/size come from CSS (see .icon-button svg, .field svg, etc.).
 */
export function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg className={className} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  )
}
