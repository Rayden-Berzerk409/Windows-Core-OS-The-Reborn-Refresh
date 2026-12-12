import { useEffect, useRef } from 'react'
import { isLocalBootFontReady } from './boot-font.service'

export function WindowsLoadingRing({
  reducedMotion
}: {
  reducedMotion: boolean
}) {
  const glyph = useRef<HTMLSpanElement>(null)
  const arc = useRef<SVGCircleElement>(null)
  const native = isLocalBootFontReady()

  useEffect(() => {
    let request = 0
    const start = performance.now()

    function render(now: number) {
      const frame = reducedMotion
        ? 40
        : Math.floor((now - start) * 30 / 1000) % 119

      if (glyph.current) {
        glyph.current.textContent =
          String.fromCodePoint(0xe100 + frame)
      }

      if (arc.current) {
        const t = frame / 119
        const sweep = 3 + 69 * Math.sin(Math.PI * t) ** 2

        arc.current.setAttribute(
          'stroke-dasharray',
          `${sweep} 100`
        )

        arc.current.setAttribute(
          'transform',
          `rotate(${t * 1440 - 90 - sweep * 1.8} 20 20)`
        )
      }

      if (!reducedMotion) {
        request = requestAnimationFrame(render)
      }
    }

    render(start)

    return () => cancelAnimationFrame(request)
  }, [reducedMotion, native])

  return (
    <div className="wcos-boot-ring" aria-hidden="true">
      {native ? (
        <span
          ref={glyph}
          className="wcos-boot-native-ring"
        >
          {String.fromCodePoint(0xe100)}
        </span>
      ) : (
        <svg viewBox="0 0 40 40" width="32" height="32">
          <circle
            ref={arc}
            cx="20"
            cy="20"
            r="17"
            pathLength="100"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray="3 100"
          />
        </svg>
      )}
    </div>
  )
}