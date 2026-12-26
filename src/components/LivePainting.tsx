import { useEffect, useRef } from 'react'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import FullscreenIcon from '@mui/icons-material/FullscreenRounded'
import CloseIcon from '@mui/icons-material/CloseRounded'
import { useTranslation } from 'react-i18next'
import { palette, line } from '../theme'
import type { Painting } from '../paintings'

/**
 * A painting running live. The poster is the finished frame: it shows while the WebGL scene boots,
 * to people who prefer reduced motion (they get the finished painting, not a loop) and where
 * WebGL is unavailable.
 */
export default function LivePainting({
  painting,
  maxVh = 78,
  full = false,
  onToggleFull,
}: {
  painting: Painting
  maxVh?: number
  /** Cover the whole screen. The scene resizes itself to its host, so nothing is remounted. */
  full?: boolean
  onToggleFull?: () => void
}) {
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

  const cornerButton = {
    position: 'absolute',
    zIndex: 2,
    color: palette.paper,
    bgcolor: 'rgba(14,16,19,0.62)',
    backdropFilter: 'blur(6px)',
    border: '1px solid',
    borderColor: line.medium,
    '&:hover': { bgcolor: 'rgba(14,16,19,0.85)', borderColor: palette.signal },
  } as const

  return (
    <Box
      ref={host}
      role="img"
      aria-label={t(`digital.paintings.${painting.slug}.alt`)}
      sx={{
        position: full ? 'fixed' : 'relative',
        ...(full && { inset: 0, zIndex: 1400 }),
        aspectRatio: full ? 'auto' : String(painting.ratio),
        width: full ? '100vw' : `min(100%, 560px, calc(${maxVh}svh * ${painting.ratio}))`,
        height: full ? '100dvh' : 'auto',
        borderRadius: full ? 0 : 2,
        overflow: 'hidden',
        border: full ? 0 : '1px solid',
        borderColor: line.soft,
        bgcolor: palette.base,
        backgroundImage: `url(${painting.poster})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
      }}
    >
      {onToggleFull ? (
        <IconButton
          // The painting replays on click; a button press must not restart it.
          onClick={(e) => {
            e.stopPropagation()
            onToggleFull()
          }}
          aria-label={t(full ? 'digital.exitFullscreen' : 'digital.fullscreen')}
          sx={{
            ...cornerButton,
            ...(full
              ? { top: 'calc(14px + env(safe-area-inset-top, 0px))', insetInlineEnd: 14 }
              : { bottom: 10, insetInlineEnd: 10 }),
          }}
        >
          {full ? <CloseIcon /> : <FullscreenIcon />}
        </IconButton>
      ) : null}
    </Box>
  )
}
