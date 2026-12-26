import { useState, type ReactNode } from 'react'
import Stack from '@mui/material/Stack'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import ShareIcon from '@mui/icons-material/IosShareRounded'
import LinkIcon from '@mui/icons-material/LinkRounded'
import { useTranslation } from 'react-i18next'
import { palette, line, fonts } from '../theme'

/** The painting's own link, without ?lang or #hash: the canonical address people should share. */
const shareUrl = () => {
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  return url.toString()
}

export default function ShareButtons({ title, extra }: { title: string; extra?: ReactNode }) {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir(i18n.resolvedLanguage ?? i18n.language) === 'rtl'
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      window.prompt(t('digital.copyLink'), shareUrl())
    }
  }

  const share = async () => {
    try {
      await navigator.share({ title, url: shareUrl() })
    } catch {
      /* dismissed */
    }
  }

  const outlined = {
    fontSize: 13,
    color: palette.paper,
    border: '1px solid',
    borderColor: line.medium,
    '&:hover': { borderColor: palette.paper, bgcolor: 'transparent' },
  }

  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', alignItems: 'center', gap: 1.25 }}>
      {typeof navigator !== 'undefined' && 'share' in navigator ? (
        <Button
          onClick={share}
          variant="contained"
          startIcon={<ShareIcon />}
          sx={{ fontSize: 13, bgcolor: palette.signal, color: palette.base, '&:hover': { bgcolor: palette.signalDeep } }}
        >
          {t('digital.share')}
        </Button>
      ) : null}
      <Button onClick={copy} startIcon={<LinkIcon />} sx={outlined}>
        {t('digital.copyLink')}
      </Button>
      {extra}
      <Typography
        role="status"
        aria-live="polite"
        sx={{ color: palette.signal, fontFamily: isRtl ? fonts.arabic : fonts.mono, fontSize: 12.5, minWidth: 90 }}
      >
        {copied ? t('digital.linkCopied') : ''}
      </Typography>
    </Stack>
  )
}
