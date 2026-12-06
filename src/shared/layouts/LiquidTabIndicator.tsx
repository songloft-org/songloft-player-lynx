import { animate, createMotionValue } from '@lynx-js/motion/mini'
import { runOnMainThread, useEffect, useMainThreadRef, useMemo, useState, useSyncExternalStore, type ReactNode } from '@lynx-js/react'
import type { MainThread } from '@lynx-js/types'

import { getPlatformTarget } from '../../native/platform-target.js'
import { readLynxGlobal } from '../../native/native-modules.js'
import { getReduceMotion, subscribeReduceMotion } from '../theme/reduce-motion-model.js'
import { useSurfaceAppearance } from '../theme/surface-appearance.js'
import { sampleTabEngagement, sampleTabSpring, TAB_SETTLE_MS, tabFillScale, tabSpringFrames, type TabSpring } from './liquid-tab-motion.js'

interface MotionState {
  spring: TabSpring
  travel?: MainThread.Animation
  jelly?: MainThread.Animation
  light?: MainThread.Animation
}

/** One material plane below crisp, stationary navigation controls. */
export function LiquidTabIndicator({ index, count, backdrop, children }: { index: number, count: number, backdrop?: ReactNode, children?: ReactNode }) {
  const travelRef = useMainThreadRef<MainThread.Element>(null)
  const jellyRef = useMainThreadRef<MainThread.Element>(null)
  const opticalRef = useMainThreadRef<MainThread.Element>(null)
  const lightRef = useMainThreadRef<MainThread.Element>(null)
  const motionRef = useMainThreadRef<MotionState | null>(null)
  const androidPositionRef = useMainThreadRef<ReturnType<typeof createMotionValue<number>> | null>(null)
  const [initialIndex] = useState(index)
  const reduceMotion = useSyncExternalStore(subscribeReduceMotion, getReduceMotion)
  const appearance = useSurfaceAppearance()
  const platform = getPlatformTarget()
  const globalProps = readLynxGlobal()?.__globalProps
  const resizeFill = platform === 'android'
  const edgeLight = !resizeFill && appearance.blur && !appearance.increaseContrast
  const iosLens = appearance.liquidGlass && globalProps?.iosTabGlassSupported === true
  const webLens = platform === 'web' && globalProps?.webTabGlassSupported === true
    && appearance.blur && !appearance.increaseContrast
  const webSceneLens = platform === 'web' && globalProps?.webGlassSceneSupported === true
    && appearance.blur && !appearance.increaseContrast
  const harmonyLens = platform === 'harmony' && globalProps?.harmonyTabGlassSupported === true
    && appearance.blur && !appearance.increaseContrast

  const update = useMemo(() => runOnMainThread((target: number, slots: number, instant: boolean, resizeFill: boolean, dispose = false) => {
    'main thread'
    const travel = travelRef.current
    const jelly = jellyRef.current
    if (resizeFill) {
      const previous = androidPositionRef.current
      if (dispose) {
        previous?.stop()
        androidPositionRef.current = null
        return
      }
      if (!travel || !jelly) return
      const position = previous ?? createMotionValue(target)
      androidPositionRef.current = position
      const settle = () => {
        position.jump(target)
        travel.setStyleProperty('transform', `translateX(${target * 100}%)`)
        jelly.setStyleProperties({ width: '100%', height: '100%' })
      }
      if (instant || !previous || (position.get() === target && position.getVelocity() === 0)) {
        position.stop()
        settle()
        return
      }
      // Use Lynx Motion's numeric spring with the official TabGroup settings.
      // The fill changes bounds while the navigation controls stay stationary.
      animate(position, target, {
        type: 'spring', stiffness: 300, damping: 30, mass: 1,
        onUpdate: next => {
          const scale = tabFillScale(position.getVelocity())
          travel.setStyleProperty('transform', `translateX(${next * 100}%)`)
          jelly.setStyleProperties({ width: `${scale.x * 100}%`, height: `${scale.y * 100}%` })
        },
        onComplete: settle,
      })
      return
    }
    const previous = motionRef.current
    const now = Date.now()
    const pose = previous
      ? sampleTabSpring(previous.spring, now - previous.spring.startedAt)
      : { position: target, velocity: 0 }
    previous?.travel?.cancel()
    previous?.jelly?.cancel()
    previous?.light?.cancel()
    motionRef.current = null
    if (dispose) {
      opticalRef.current?.invoke('animateTabLens', { frames: [], count: slots, duration: 0 }).catch(() => {})
      return
    }
    if (!travel || !jelly) return
    // Store the resting pose below the animation, including unsupported hosts.
    travel.setStyleProperty('transform', `translateX(${target * 100}%)`)
    jelly.setStyleProperty('transform', 'scaleX(1) scaleY(1)')
    jelly.setStyleProperty('opacity', '1')
    lightRef.current?.setStyleProperty('opacity', '0')
    const engagement = previous ? sampleTabEngagement(previous.spring, now - previous.spring.startedAt) : 0
    const spring = { from: pose.position, target, velocity: pose.velocity, engagement, startedAt: now }
    if (instant || !previous || typeof travel.animate !== 'function' || typeof jelly.animate !== 'function') {
      opticalRef.current?.invoke('animateTabLens', { frames: [], count: slots, duration: 0 }).catch(() => {})
      motionRef.current = { spring: { ...spring, from: target, velocity: 0, engagement: 0, startedAt: now - TAB_SETTLE_MS } }
      return
    }
    const frames = tabSpringFrames(spring, slots)
    opticalRef.current?.invoke('animateTabLens', { frames: frames.optics, count: slots, duration: TAB_SETTLE_MS, startedAt: now }).catch(() => {})
    const options = { duration: TAB_SETTLE_MS, easing: 'linear', fill: 'forwards' as const }
    motionRef.current = { spring, travel: travel.animate(frames.travel, options), jelly: jelly.animate(frames.jelly, options), light: lightRef.current?.animate(frames.light, options) }
  }), [])

  useEffect(() => { update(index, count, reduceMotion, resizeFill) }, [index, count, reduceMotion, resizeFill, webLens, webSceneLens, iosLens, harmonyLens, update])
  useEffect(() => () => { update(0, 1, true, resizeFill, true) }, [resizeFill, update])

  return (
    <>
      <view className='shell__tab-backdrop' id='songloft-tab-backdrop' flatten={false}>
        {backdrop}
      </view>
      <view
        className='nav-indicator'
        main-thread:ref={travelRef}
        accessibility-element={false}
        style={{ width: `calc(100% / ${count})`, transform: `translateX(${initialIndex * 100}%)` }}
      >
        <view
          className={`nav-indicator__pill${resizeFill ? ' nav-indicator__pill--resize-fill' : ''}${iosLens ? ' nav-indicator__pill--ios-glass' : ''}`}
          main-thread:ref={resizeFill ? undefined : jellyRef}
        >
          {resizeFill ? <view className='nav-indicator__fill' main-thread:ref={jellyRef} /> : null}
          {iosLens ? (
            <songloft-tab-glass
              className='nav-indicator__glass'
              main-thread:ref={opticalRef}
              ios-user-interface-style={appearance.theme}
              accessibility-element={false}
            />
          ) : null}
          {iosLens ? <view className='nav-indicator__wash' accessibility-element={false} /> : null}
          {webLens || webSceneLens ? (
            <blur-view
              className={`nav-indicator__glass nav-indicator__glass--web${webSceneLens ? ' nav-indicator__glass--web-scene' : ''}`}
              main-thread:ref={opticalRef}
              data-tabcount={count}
              blur-radius='0px'
              songloft-tab-web-lens={true}
              accessibility-element={false}
            />
          ) : null}
          {edgeLight ? (
            <view
              className='nav-indicator__light'
              main-thread:ref={lightRef}
              accessibility-element={false}
            />
          ) : null}
        </view>
      </view>
      {harmonyLens ? (
        <songloft-tab-glass
          className='nav-indicator__optics'
          main-thread:ref={opticalRef}
          songloft-glass-light={appearance.theme === 'light' ? 0.55 : 0.35}
          accessibility-element={false}
        />
      ) : null}
      {children}
    </>
  )
}
