import type { ReactNode } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Link from '@mui/material/Link'
import ArrowIcon from '@mui/icons-material/ArrowBackRounded'
import { alpha } from '@mui/material/styles'
import { useTranslation } from 'react-i18next'
import { palette, line, fonts } from '../theme'
import { profile } from '../config'
import LanguageSwitcher from './LanguageSwitcher'
import SkipLink from './SkipLink'

/**
 * Header and footer shared by the Digital Painting pages. `homeHref` is relative on purpose, so
 * the links are right under any deploy base: '../' from /digital/, '../../' from /digital/<slug>/.
 */
export default function PageShell({ children, homeHref }: { children: ReactNode; homeHref: string }) {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir(i18n.resolvedLanguage ?? i18n.language) === 'rtl'
  const mono = isRtl ? fonts.arabic : fonts.mono

  return (
    <Box sx={{ position: 'relative', minHeight: '100svh' }}>
      <SkipLink />

      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 1200,
          bgcolor: alpha(palette.base, 0.9),
          backdropFilter: 'saturate(180%) blur(12px)',
          borderBottom: '1px solid',
          borderColor: line.soft,
          pt: 'env(safe-area-inset-top, 0px)',
        }}
      >
        <Box
          sx={{
            maxWidth: 1080,
            mx: 'auto',
            px: { xs: 2, sm: 3, md: 5, lg: 6 },
            height: { xs: 62, md: 72 },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Link
            href={homeHref}
            underline="none"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 1,
              color: palette.muted,
              fontFamily: mono,
              fontSize: 13,
              transition: 'color .3s ease',
              '&:hover': { color: palette.paper },
            }}
          >
            <ArrowIcon sx={{ fontSize: 17, transform: isRtl ? 'scaleX(-1)' : 'none' }} />
            {isRtl ? profile.nameAr : profile.name}
          </Link>
          <LanguageSwitcher />
        </Box>
      </Box>

      <Box component="main" id="main">
        {children}
      </Box>

      <Box
        component="footer"
        sx={{
          borderTop: '1px solid',
          borderColor: line.soft,
          px: { xs: 2, sm: 3, md: 5, lg: 6 },
          py: 3,
          pb: 'calc(24px + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <Box
          sx={{
            maxWidth: 1080,
            mx: 'auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 1.5,
          }}
        >
          <Typography sx={{ fontFamily: mono, fontSize: 12, color: palette.faint }}>
            © {new Date().getFullYear()} {isRtl ? profile.nameAr : profile.name}
          </Typography>
          <Link href={homeHref} underline="hover" sx={{ fontFamily: mono, fontSize: 12, color: palette.faint }}>
            {t('digital.backHome')}
          </Link>
        </Box>
      </Box>
    </Box>
  )
}
