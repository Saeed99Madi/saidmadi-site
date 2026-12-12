import { useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import ZoomIcon from '@mui/icons-material/ZoomInRounded'
import { alpha } from '@mui/material/styles'
import { useTranslation } from 'react-i18next'
import { palette, line, fonts, monoOrArabic } from '../theme'
import { recognitionItems } from '../recognition'
import Reveal from './Reveal'
import Kicker from './Kicker'
import Section from './Section'
import Lightbox from './Lightbox'

interface Item {
  title: string
  issuer: string
  date: string
  note: string
  alt: string
}

export default function Recognition() {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir(i18n.resolvedLanguage ?? i18n.language) === 'rtl'
  const items = t('recognition.items', { returnObjects: true }) as Item[]
  const [viewer, setViewer] = useState<number | null>(null)

  return (
    <Section id="recognition" labelledBy="recognition-title" sx={{ py: { xs: 5, sm: 6, md: 8 } }}>
      <Reveal>
        <Kicker>{t('recognition.kicker')}</Kicker>
      </Reveal>
      <Reveal delay={0.06}>
        <Typography
          id="recognition-title"
          variant="h2"
          sx={{ fontSize: { xs: '1.35rem', md: '1.75rem' }, color: palette.paper, mb: { xs: 2.5, md: 3 } }}
        >
          {t('recognition.title')}
        </Typography>
      </Reveal>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
          gap: { xs: 1.5, md: 2 },
        }}
      >
        {recognitionItems.map((image, i) => {
          const item = items[i]
          return (
            <Reveal key={image.src} delay={0.06 * i} sx={{ display: 'flex' }}>
              <Box
                component="button"
                type="button"
                onClick={() => setViewer(i)}
                aria-label={`${t('recognition.view')}: ${item.title}`}
                sx={{
                  all: 'unset',
                  boxSizing: 'border-box',
                  width: '100%',
                  cursor: 'zoom-in',
                  display: 'flex',
                  gap: { xs: 2, md: 2.5 },
                  alignItems: 'center',
                  p: { xs: 1.5, md: 2 },
                  bgcolor: palette.surface,
                  border: '1px solid',
                  borderColor: line.soft,
                  borderRadius: 1,
                  textAlign: 'start',
                  transition: 'border-color .35s ease',
                  '@media (hover: hover)': { '&:hover': { borderColor: alpha(palette.signal, 0.4) } },
                  '&:focus-visible': { outline: `2px solid ${palette.signal}`, outlineOffset: 2 },
                }}
              >
                <Box
                  component="img"
                  src={image.src}
                  alt=""
                  width={image.width}
                  height={image.height}
                  loading="lazy"
                  decoding="async"
                  sx={{
                    // Both pieces are boxed to the same height so the row
                    // reads as a pair even though one is square, one landscape.
                    height: { xs: 76, md: 96 },
                    width: 'auto',
                    flexShrink: 0,
                    borderRadius: 0.5,
                    border: '1px solid',
                    borderColor: line.soft,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 600, color: palette.paper, fontSize: '0.98rem', lineHeight: 1.35 }}>
                    {item.title}
                  </Typography>
                  <Typography sx={{ color: palette.muted, fontSize: '0.86rem', mt: 0.5 }}>
                    {item.issuer}
                  </Typography>
                  <Typography sx={{ color: palette.muted, fontSize: '0.86rem', mt: 1, lineHeight: 1.6 }}>
                    {item.note}
                  </Typography>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mt: 1.25 }}>
                    <Typography
                      sx={{
                        fontFamily: monoOrArabic(isRtl),
                        fontSize: 11.5,
                        color: palette.faint,
                      }}
                    >
                      {item.date}
                    </Typography>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: palette.signal }}>
                      <ZoomIcon sx={{ fontSize: 15 }} />
                      <Typography sx={{ fontFamily: isRtl ? fonts.arabic : fonts.mono, fontSize: 11.5 }}>
                        {t('recognition.view')}
                      </Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Box>
            </Reveal>
          )
        })}
      </Box>

      <Lightbox
        images={recognitionItems}
        index={viewer}
        alt={viewer === null ? '' : items[viewer].alt}
        onClose={() => setViewer(null)}
        onNavigate={setViewer}
      />
    </Section>
  )
}
