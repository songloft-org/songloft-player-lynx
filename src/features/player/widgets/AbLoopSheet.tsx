import { useTranslation } from 'react-i18next'

import { useBackHandler } from '../../../shared/nav/use-back-handler.js'
import { ModalMaterial } from '../../../shared/ui/ModalMaterial.js'
import { ModalScrim } from '../../../shared/ui/ModalScrim.js'
import { toast } from '../../../shared/ui/toast-store.js'
import { usePresence } from '../../../shared/ui/usePresence.js'
import { formatDuration } from '../../library/data/format.js'
import { usePlayerStore } from '../store/player-store.js'
import '../../../shared/ui/overlay-motion.css'
import './SheetShell.css'
import './SleepTimerSheet.css'

function formatMarker(ms: number): string {
  const tenths = Math.floor(ms / 100)
  return `${formatDuration(Math.floor(tenths / 10))}.${tenths % 10}`
}

export function AbLoopSheet({ show, onClose }: { show: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const loop = usePlayerStore((s) => s.abLoop)
  useBackHandler(show, () => { onClose(); return true })
  const { mounted, leaving } = usePresence(show)
  if (!mounted) return null

  return (
    <view className='drawer__root' data-testid='ab-loop-sheet'>
      <ModalScrim className={`drawer__backdrop${leaving ? ' overlay--leave-fade' : ''}`} bindtap={onClose} />
      <view
        className={`drawer__panel drawer__panel--sleep ${leaving ? 'overlay--leave-up' : 'overlay--enter-up'}`}
        flatten={false}
        catchtap={() => {}}
      >
        <ModalMaterial shape='sheet' captureTarget='songloft-player-content' />
        <view className='drawer__handle-wrap'><view className='drawer__handle' /></view>
        <view className='drawer__header'>
          <text className='drawer__title'>{t('player.abLoop')}</text>
          <view className='drawer__action' bindtap={onClose} data-testid='ab-loop-close'>
            <text className='drawer__action-label'>{t('common.close')}</text>
          </view>
        </view>
        <view className='sleep-timer__body'>
          <view className='sleep-timer__chips'>
            <view className='sleep-timer__chip' data-testid='ab-loop-a'
              bindtap={() => usePlayerStore.getState().markAbLoopStart()}>
              <text className='sleep-timer__chip-text'>
                {loop ? t('player.abMarkerA', { time: formatMarker(loop.startMs) }) : t('player.abSetA')}
              </text>
            </view>
            {loop && (
              <view className='sleep-timer__chip' data-testid='ab-loop-b' bindtap={() => {
                if (!usePlayerStore.getState().markAbLoopEnd()) toast.error(t('player.abInvalidEnd'))
              }}>
                <text className='sleep-timer__chip-text'>
                  {loop.endMs === undefined ? t('player.abSetB') : t('player.abMarkerB', { time: formatMarker(loop.endMs) })}
                </text>
              </view>
            )}
            {loop && (
              <view className='sleep-timer__chip' data-testid='ab-loop-clear'
                bindtap={() => usePlayerStore.getState().clearAbLoop()}>
                <text className='sleep-timer__chip-text'>{t('player.abClear')}</text>
              </view>
            )}
          </view>
        </view>
      </view>
    </view>
  )
}
