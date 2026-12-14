// The small Share button: copies the link of the shortcut on screen.
import { css } from '@linaria/core'
import { type FC, useEffect, useState } from 'react'
import { useAppParams, useAppQuery } from '../features/useAppParams'
import { useDataset } from '../hooks/useDataset'
import { shareLink } from '../shareLink'
import { Button } from './Button'

const copyLinkClass = css`
  align-self: flex-start;
  font-size: 12px;
`

const COPIED_MS = 1500

export const CopyLinkButton: FC = () => {
  const params = useAppParams()
  const { helper } = useDataset()
  // The dataset's own ids: the address may use an alias, and there is no page for one
  const screenData = helper?.resolveScreen(params.screen)
  const screen = screenData?.id
  const activity = screenData && helper?.resolveActivityForScreen(screenData, params.activity)?.id
  const { key } = useAppQuery()
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(null), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  // Inside a host app (iframe) the clipboard is usually refused, and the link is not one to share
  if (!screen || !activity || window.parent !== window) return null
  const link = shareLink(screen, activity, key)

  const copy = () => {
    navigator.clipboard
      .writeText(link)
      .then(() => setCopied(link))
      .catch(() => window.prompt('Copy this link', link))
  }

  return (
    <Button className={copyLinkClass} type="button" onClick={copy}>
      {copied === link ? 'Link copied' : 'Share'}
    </Button>
  )
}
