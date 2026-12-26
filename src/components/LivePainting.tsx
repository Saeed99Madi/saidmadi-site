import { useEffect, useRef } from 'react'
import Box from '@mui/material/Box'
import { useTranslation } from 'react-i18next'
import { palette, line } from '../theme'
import type { Painting } from '../paintings'

/**
 * A painting running live. The poster is the finished frame: it shows while the WebGL scene boots,
 * to people who prefer reduced motion (they get the finished painting, not a loop) and where
 * WebGL is unavailable.
 */
export default function LivePainting({ painting, maxVh = 78 }: { painting: Painting; maxVh?: number }) {
  const { t } = useTranslation()
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let stop: (() => void) | undefined
    let cancelled = false
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    painting
      .load()
      .then((start) => {
        if (cancelled) return
        try {
          stop = start(el, reduced ? { fixed: painting.restFrame } : {})
        } catch {
          /* no WebGL: the poster stays */
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
      stop?.()
    }
  }, [painting])

  return (
    <Box
      ref={host}
      role="img"
      aria-label={t(`digital.paintings.${painting.slug}.alt`)}
      sx={{
        position: 'relative',
        aspectRatio: String(painting.ratio),
        width: `min(100%, 560px, calc(${maxVh}svh * ${painting.ratio}))`,
        borderRadius: 2,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: line.soft,
        bgcolor: palette.base,
        backgroundImage: `url(${painting.poster})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
      }}
    />
  )
}
