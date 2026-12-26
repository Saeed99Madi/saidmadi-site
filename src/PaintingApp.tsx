import { useCallback, useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import FullscreenIcon from '@mui/icons-material/FullscreenRounded'
import Typography from '@mui/material/Typography'
import Link from '@mui/material/Link'
import ArrowIcon from '@mui/icons-material/ArrowBackRounded'
import { useTranslation } from 'react-i18next'
import { useDocumentLanguage } from './i18n/useDocumentLanguage'
import { palette, line, fonts, scale } from './theme'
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

  // Full screen: ask the browser for real fullscreen where it allows it (desktop, Android), and
  // always cover the viewport ourselves, because iPhone Safari only does real fullscreen for video.
  const [full, setFull] = useState(false)
  const enter = useCallback(() => {
    setFull(true)
    document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])
  const leave = useCallback(() => {
    setFull(false)
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  }, [])

  useEffect(() => {
    if (!full) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && leave()
    // Esc in native fullscreen exits it without a keydown; keep our state in step.
    const onFs = () => !document.fullscreenElement && setFull(false)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFs)
    }
  }, [full, leave])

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
              <LivePainting painting={painting} maxVh={72} full={full} onToggleFull={full ? leave : enter} />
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
                  <ShareButtons
                    title={t(`${key}.title`)}
                    extra={
                      <Button
                        onClick={enter}
                        startIcon={<FullscreenIcon />}
                        sx={{
                          fontSize: 13,
                          color: palette.paper,
                          border: '1px solid',
                          borderColor: line.medium,
                          '&:hover': { borderColor: palette.paper, bgcolor: 'transparent' },
                        }}
                      >
                        {t('digital.fullscreen')}
                      </Button>
                    }
                  />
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
