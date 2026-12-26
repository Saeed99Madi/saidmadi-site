import { useEffect, useRef } from 'react'
import Box from '@mui/material/Box'
import { useTranslation } from 'react-i18next'
import { palette, line } from '../theme'
import poster from '../assets/digital/bouquet-poster.jpg'
import { startBouquet } from '../bouquet'

/**
 * The live painting. The poster is the final frame of the animation: it is what
 * shows while the WebGL scene boots, to people who prefer reduced motion
 * (they get the finished painting, not a loop) and where WebGL is unavailable.
 */
export default function BouquetPainting() {
  const { t } = useTranslation()
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    try {
      return startBouquet(el, reduced ? { fixed: 12.5 } : {})
    } catch {
      return undefined // no WebGL: the poster stays
    }
  }, [])

  return (
    <Box
      ref={host}
      role="img"
      aria-label={t('digital.alt')}
      sx={{
        position: 'relative',
        mx: 'auto',
        aspectRatio: '9 / 16',
        width: 'min(100%, 560px, calc(78svh * 9 / 16))',
        borderRadius: 2,
        overflow: 'hidden',
        border: '1px solid',
        borderColor: line.soft,
        bgcolor: palette.base,
        backgroundImage: `url(${poster})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        cursor: 'pointer',
        touchAction: 'manipulation',
      }}
    />
  )
}
