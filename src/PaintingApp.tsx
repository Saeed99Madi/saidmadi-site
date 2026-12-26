import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Link from '@mui/material/Link'
import ArrowIcon from '@mui/icons-material/ArrowBackRounded'
import { useTranslation } from 'react-i18next'
import { useDocumentLanguage } from './i18n/useDocumentLanguage'
import { palette, fonts, scale } from './theme'
import { findPainting } from './paintings'
import PageShell from './components/PageShell'
import LivePainting from './components/LivePainting'
import ShareButtons from './components/ShareButtons'
import Reveal from './components/Reveal'
import Kicker from './components/Kicker'

/** One painting at /digital/<slug>/. The slug comes from the page's own HTML (data-painting on #root). */
export default function PaintingApp() {
  const painting = findPainting(document.getElementById('root')?.dataset.painting)
  if (!painting) return null
  return <Page slug={painting.slug} />
}

function Page({ slug }: { slug: NonNullable<ReturnType<typeof findPainting>>['slug'] }) {
  const painting = findPainting(slug)!
  const key = `digital.paintings.${slug}` as const
  useDocumentLanguage({ titleKey: `${key}.metaTitle`, descriptionKey: `${key}.metaDescription` })
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir(i18n.resolvedLanguage ?? i18n.language) === 'rtl'
  const mono = isRtl ? fonts.arabic : fonts.mono

  return (
    <PageShell homeHref="../../">
      <Box sx={{ px: { xs: 2, sm: 3, md: 5, lg: 6 }, pt: { xs: 3, md: 5 }, pb: { xs: 8, md: 12 } }}>
        <Box sx={{ maxWidth: 1080, mx: 'auto' }}>
          <Link
            href="../"
            underline="none"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              color: palette.muted,
              fontFamily: mono,
              fontSize: 13,
              mb: { xs: 3, md: 4 },
              transition: 'color .3s ease',
              '&:hover': { color: palette.paper },
            }}
          >
            <ArrowIcon sx={{ fontSize: 17, transform: isRtl ? 'scaleX(-1)' : 'none' }} />
            {t('digital.allPaintings')}
          </Link>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'auto minmax(0, 1fr)' },
              gap: { xs: 4, md: 8 },
              alignItems: 'center',
            }}
          >
            {/* The painting first on every screen: it is the point of the page. */}
            {/* An explicit width: a percentage inside an auto grid column collapses to zero. */}
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                width: { xs: '100%', md: `min(560px, calc(72svh * ${painting.ratio}))` },
              }}
            >
              <LivePainting painting={painting} maxVh={72} />
            </Box>

            <Box>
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
                    lineHeight: isRtl ? 1.35 : 1.08,
                  }}
                >
                  {t(`${key}.title`)}
                </Typography>
              </Reveal>
              <Reveal delay={0.12}>
                <Typography sx={{ color: palette.muted, maxWidth: 480, mt: 2.5, fontSize: scale.lead }}>
                  {t(`${key}.description`)}
                </Typography>
              </Reveal>
              <Reveal delay={0.18}>
                <Box sx={{ mt: { xs: 3, md: 4 } }}>
                  <ShareButtons title={t(`${key}.title`)} />
                </Box>
              </Reveal>
              <Reveal delay={0.22}>
                <Typography sx={{ color: palette.faint, fontFamily: mono, fontSize: 12.5, mt: 3 }}>
                  {t('digital.replay')}
                </Typography>
              </Reveal>
            </Box>
          </Box>
        </Box>
      </Box>
    </PageShell>
  )
}
