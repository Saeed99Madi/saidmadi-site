import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import ArrowIcon from '@mui/icons-material/ArrowOutwardRounded'
import { useTranslation } from 'react-i18next'
import { palette, line, fonts } from '../theme'
import type { Painting } from '../paintings'

/** A painting in the gallery: a still of the finished work that links to its own page. */
export default function PaintingCard({ painting }: { painting: Painting }) {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir(i18n.resolvedLanguage ?? i18n.language) === 'rtl'
  const key = `digital.paintings.${painting.slug}` as const

  return (
    <Link
      // Relative, so it is right under any deploy base: /digital/ -> /digital/<slug>/
      href={`${painting.slug}/`}
      underline="none"
      sx={{
        display: 'block',
        color: palette.paper,
        bgcolor: palette.surface,
        border: '1px solid',
        borderColor: line.soft,
        borderRadius: 2,
        overflow: 'hidden',
        transition: 'border-color .3s ease, transform .3s ease',
        '&:hover': { borderColor: palette.signal, transform: 'translateY(-3px)' },
        '&:hover .open': { color: palette.signal },
      }}
    >
      <Box
        component="img"
        src={painting.poster}
        alt={t(`${key}.alt`)}
        loading="lazy"
        sx={{ display: 'block', width: '100%', aspectRatio: '4 / 5', objectFit: 'cover', objectPosition: '50% 62%' }}
      />
      <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Typography component="h2" sx={{ fontSize: '1.15rem', fontWeight: 600, lineHeight: isRtl ? 1.6 : 1.3 }}>
          {t(`${key}.title`)}
        </Typography>
        <Typography sx={{ color: palette.muted, fontSize: 14, mt: 0.75 }}>{t(`${key}.caption`)}</Typography>
        <Box
          className="open"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            mt: 2,
            color: palette.muted,
            fontFamily: isRtl ? fonts.arabic : fonts.mono,
            fontSize: 12.5,
            transition: 'color .3s ease',
          }}
        >
          {t('digital.open')}
          <ArrowIcon sx={{ fontSize: 15, transform: isRtl ? 'scaleX(-1)' : 'none' }} />
        </Box>
      </Box>
    </Link>
  )
}
