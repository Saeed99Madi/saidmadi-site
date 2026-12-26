import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'
import { useTranslation } from 'react-i18next'
import { useDocumentLanguage } from './i18n/useDocumentLanguage'
import { palette, line, scale } from './theme'
import { paintings } from './paintings'
import PageShell from './components/PageShell'
import PaintingCard from './components/PaintingCard'
import Reveal from './components/Reveal'
import Kicker from './components/Kicker'

/** The gallery at /digital/: every painting as a card, each linking to its own page. */
export default function DigitalApp() {
  useDocumentLanguage({ titleKey: 'digital.metaTitle', descriptionKey: 'digital.metaDescription' })
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir(i18n.resolvedLanguage ?? i18n.language) === 'rtl'

  return (
    <PageShell homeHref="../">
      <Box
        sx={{
          px: { xs: 2, sm: 3, md: 5, lg: 6 },
          pt: { xs: 6, md: 11 },
          pb: { xs: 4, md: 7 },
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(${line.soft} 1px, transparent 1px),
                              linear-gradient(90deg, ${line.soft} 1px, transparent 1px)`,
            backgroundSize: '72px 72px',
            maskImage: 'radial-gradient(ellipse 70% 70% at 30% 0%, #000 20%, transparent 72%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 70% at 30% 0%, #000 20%, transparent 72%)',
            opacity: 0.8,
          }}
        />
        <Box sx={{ maxWidth: 1080, mx: 'auto', position: 'relative' }}>
          <Reveal>
            <Kicker>{t('digital.kicker')}</Kicker>
          </Reveal>
          <Reveal delay={0.06}>
            <Typography
              component="h1"
              sx={{
                fontSize: scale.sectionTitle,
                fontWeight: 600,
                color: palette.paper,
                letterSpacing: isRtl ? 0 : '-0.025em',
                lineHeight: isRtl ? 1.35 : 1.05,
              }}
            >
              {t('digital.title')}
            </Typography>
          </Reveal>
          <Reveal delay={0.12}>
            <Typography sx={{ color: palette.muted, maxWidth: 560, mt: 2.5, fontSize: scale.lead }}>
              {t('digital.intro')}
            </Typography>
          </Reveal>
        </Box>
      </Box>

      <Box sx={{ px: { xs: 2, sm: 3, md: 5, lg: 6 }, pb: { xs: 8, md: 14 } }}>
        <Box
          sx={{
            maxWidth: 1080,
            mx: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
            gap: { xs: 2, md: 3 },
            // Keep a lone card from stretching across the whole row.
            ...(paintings.length < 3 && { gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 340px))' }),
          }}
        >
          {paintings.map((p, i) => (
            <Reveal key={p.slug} delay={0.05 * i}>
              <PaintingCard painting={p} />
            </Reveal>
          ))}
        </Box>
      </Box>
      <Box aria-hidden sx={{ bgcolor: alpha(palette.base, 0) }} />
    </PageShell>
  )
}
