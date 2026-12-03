import { useEffect, useState } from '@lynx-js/react'
import { useTranslation } from 'react-i18next'

import { appConfig } from '../../../core/config/app-config.js'
import { useBackHandler } from '../../../shared/nav/use-back-handler.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { ModalMaterial } from '../../../shared/ui/ModalMaterial.js'
import { ModalScrim } from '../../../shared/ui/ModalScrim.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { usePresence } from '../../../shared/ui/usePresence.js'
import { getPlaylistApi, type PlaylistShare } from '../api/index.js'
import '../../../shared/ui/overlay-motion.css'
import '../../player/widgets/SheetShell.css'
import '../../player/widgets/SleepTimerSheet.css'

function publicUrl(token: string): string {
  return `${appConfig.resolvedBaseUrl.replace(/\/$/, '')}/api/v1/public/playlists/${token}`
}

async function copyText(text: string): Promise<boolean> {
  try {
    const nav = globalThis.navigator as { clipboard?: { writeText: (text: string) => Promise<void> } } | undefined
    if (!nav?.clipboard?.writeText) return false
    await nav.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

/**
 * Manage read-only public links for one playlist. The raw token is shown only
 * once, right after creation — the server never returns it again, matching how
 * personal tokens work.
 */
export function PlaylistShareSheet({
  playlistId,
  show,
  onClose,
}: {
  playlistId: number
  show: boolean
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [shares, setShares] = useState<PlaylistShare[]>([])
  const [token, setToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const reload = () => {
    void getPlaylistApi().listPlaylistShares(playlistId)
      .then(setShares)
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : String(e)))
  }

  useEffect(() => {
    if (show) reload()
    else setToken(null)
  }, [show, playlistId])

  useBackHandler(show, () => {
    onClose()
    return true
  })

  const create = () => {
    if (busy) return
    setBusy(true)
    void getPlaylistApi().createPlaylistShare(playlistId, 'read_songs')
      .then((result) => {
        setToken(result.token)
        reload()
        toast.success(t('playlist.shareCreated'))
      })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false))
  }

  const revoke = (id: string) => {
    void getPlaylistApi().revokePlaylistShare(id)
      .then(() => { reload(); toast.success(t('playlist.shareRevoked')) })
      .catch((e: unknown) => toast.error(e instanceof Error ? e.message : String(e)))
  }

  const copy = (value: string) => {
    void copyText(value).then((ok) => {
      toast.success(t(ok ? 'playlist.shareCopied' : 'playlist.shareCopyManual'))
    })
  }

  const { mounted, leaving } = usePresence(show)
  if (!mounted) return null

  const leaveClass = leaving ? ' overlay--leave-fade' : ''
  const panelMotion = leaving ? 'overlay--leave-up' : 'overlay--enter-up'

  return (
    <view className='drawer__root' data-testid='playlist-share-sheet'>
      <ModalScrim className={`drawer__backdrop${leaveClass}`} bindtap={onClose} />
      <view className={`drawer__panel drawer__panel--sleep ${panelMotion}`} catchtap={() => {}}>
        <ModalMaterial shape='sheet' captureTarget='songloft-player-content' />
        <view className='drawer__handle-wrap'>
          <view className='drawer__handle' />
        </view>
        <view className='drawer__header'>
          <text className='drawer__title'>{t('playlist.sharePlaylist')}</text>
        </view>

        <scroll-view className='drawer__list sleep-timer__body' scroll-y>
          {token
            ? (
              <view className='sleep-timer__status' data-testid='playlist-share-token'>
                <text className='sleep-timer__status-text'>{publicUrl(token)}</text>
                <view
                  className='sleep-timer__cancel'
                  bindtap={() => copy(publicUrl(token))}
                  data-testid='playlist-share-copy'
                >
                  <text className='sleep-timer__cancel-text'>{t('playlist.shareCopy')}</text>
                </view>
              </view>
              )
            : null}

          {shares.length === 0
            ? <text className='sleep-timer__section'>{t('playlist.shareEmpty')}</text>
            : shares.map((share) => (
              <view key={share.id} className='drawer__row'>
                <view className='drawer__row-meta'>
                  <text className='drawer__row-title'>{share.scope}</text>
                  <text className='drawer__row-artist'>{share.prefix}… · {share.view_count}</text>
                </view>
                <view
                  className='drawer__row-remove'
                  bindtap={() => revoke(share.id)}
                  accessibility-element={true}
                  accessibility-label={t('playlist.shareRevoke')}
                  data-testid={`playlist-share-revoke-${share.id}`}
                >
                  <Icon name='trash' size={18} color={ICON_COLORS.content2} />
                </view>
              </view>
            ))}

          <view className='sleep-timer__chips'>
            <view
              className='sleep-timer__chip'
              bindtap={busy ? undefined : create}
              data-testid='playlist-share-create'
            >
              <text className='sleep-timer__chip-text'>
                {busy ? t('common.loading') : t('playlist.shareCreate')}
              </text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
  )
}
