import { useState } from '@lynx-js/react'
import { useTranslation } from 'react-i18next'

import { useBackHandler } from '../../../shared/nav/use-back-handler.js'
import { Icon, ICON_COLORS } from '../../../shared/ui/Icon.js'
import { ModalMaterial } from '../../../shared/ui/ModalMaterial.js'
import { ModalScrim } from '../../../shared/ui/ModalScrim.js'
import { usePresence } from '../../../shared/ui/usePresence.js'
import { formatAbPoint } from '../domain/ab-loop.js'
import { usePlayerStore } from '../store/index.js'
import '../../../shared/ui/overlay-motion.css'
import './SheetShell.css'
import './SleepTimerSheet.css'

/**
 * A→B segment loop sheet. Uses the same shell/classes as the sleep-timer sheet
 * so both overlays behave identically on every Lynx host.
 *
 * Two taps set the segment: "set A" snapshots the current position locally,
 * "set B" commits both points to the store. Keeping the pending A outside the
 * store means an unfinished setup never leaves a half-loop behind.
 */
export function AbLoopSheet({ show, onClose }: { show: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const loop = usePlayerStore((s) => s.abLoop)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const [pendingA, setPendingA] = useState<number | null>(null)

  useBackHandler(show, () => {
    onClose()
    return true
  })

  const setA = () => setPendingA(Math.max(0, Math.round(currentTime)))
  const setB = () => {
    const a = pendingA ?? Math.max(0, Math.round(currentTime) - 10_000)
    const ok = usePlayerStore.getState().setABLoop(a, Math.round(currentTime))
    setPendingA(null)
    if (ok) onClose()
  }
  const clear = () => {
    setPendingA(null)
    usePlayerStore.getState().clearABLoop()
    onClose()
  }

  const { mounted, leaving } = usePresence(show)
  if (!mounted) return null

  const leaveClass = leaving ? ' overlay--leave-fade' : ''
  const panelMotion = leaving ? 'overlay--leave-up' : 'overlay--enter-up'
  const canSet = duration > 0

  return (
    <view className='drawer__root' data-testid='ab-loop-sheet'>
      <ModalScrim className={`drawer__backdrop${leaveClass}`} bindtap={onClose} />
      <view className={`drawer__panel drawer__panel--sleep ${panelMotion}`} catchtap={() => {}}>
        <ModalMaterial shape='sheet' captureTarget='songloft-player-content' />
        <view className='drawer__handle-wrap'>
          <view className='drawer__handle' />
        </view>
        <view className='drawer__header'>
          <text className='drawer__title'>{t('player.abLoop')}</text>
        </view>

        <scroll-view className='drawer__list sleep-timer__body' scroll-y>
          {loop
            ? (
              <view className='sleep-timer__status'>
                <Icon name='repeat' size={18} color={ICON_COLORS.primary} />
                <text className='sleep-timer__status-text'>
                  {formatAbPoint(loop.aMs)} → {formatAbPoint(loop.bMs)}
                </text>
                <view
                  className='sleep-timer__cancel'
                  bindtap={clear}
                  data-testid='ab-loop-clear'
                >
                  <text className='sleep-timer__cancel-text'>{t('player.abLoopOff')}</text>
                </view>
              </view>
              )
            : null}

          <view className='sleep-timer__chips'>
            <view
              className={pendingA == null
                ? 'sleep-timer__chip'
                : 'sleep-timer__chip sleep-timer__chip--active'}
              bindtap={canSet ? setA : undefined}
              data-testid='ab-loop-set-a'
            >
              <text className='sleep-timer__chip-text'>
                {pendingA == null
                  ? t('player.abLoopSetA')
                  : `${t('player.abLoopSetA')} ${formatAbPoint(pendingA)}`}
              </text>
            </view>
            <view
              className='sleep-timer__chip'
              bindtap={canSet ? setB : undefined}
              data-testid='ab-loop-set-b'
            >
              <text className='sleep-timer__chip-text'>
                {t('player.abLoopSetB')} {formatAbPoint(currentTime)}
              </text>
            </view>
          </view>

          <text className='sleep-timer__section'>{t('player.abLoopHint')}</text>
        </scroll-view>
      </view>
    </view>
  )
}
