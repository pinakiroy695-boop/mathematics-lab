/**
 * The Mathematics Lab mark: a sigma inside a machined tile. The same geometry
 * is used for the browser favicon so the two never drift apart.
 */
export function BrandMark({ size = 34, className = '' }: { size?: number; className?: string }) {
  return (
    <span
      className={`brand-logo ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" focusable="false">
        <rect x="0" y="0" width="32" height="32" rx="9" fill="var(--brand-tile, #171717)" />
        <rect
          x="2.25"
          y="2.25"
          width="27.5"
          height="27.5"
          rx="6.9"
          fill="none"
          stroke="var(--brand-glyph, #ffffff)"
          strokeOpacity="0.22"
          strokeWidth="0.8"
        />
        <path
          d="M22 8.6H10.4l6.4 7.4-6.4 7.4H22"
          fill="none"
          stroke="var(--brand-glyph, #ffffff)"
          strokeWidth="1.9"
          strokeLinecap="square"
        />
      </svg>
    </span>
  );
}
