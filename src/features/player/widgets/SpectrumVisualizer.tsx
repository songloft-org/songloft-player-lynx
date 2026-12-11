import './SpectrumVisualizer.css'

import { useSpectrum } from '../data/use-spectrum.js'
import { spectrumColor } from '../data/spectrum-codec.js'

/** 播放页频谱可视化：按服务端预生成数据 + 播放进度回放，支持黑白/彩色。 */
export function SpectrumVisualizer() {
  const { bands, prefs } = useSpectrum()
  if (!prefs.enabled || !bands || bands.length === 0) return null

  return (
    <view className='spectrum' data-testid='spectrum-visualizer'>
      {Array.from(bands).map((value, i) => {
        const color = spectrumColor(i, bands.length, value, prefs.palette)
        return (
          <view
            key={String(i)}
            className='spectrum__bar'
            style={{
              height: `${Math.max(2, (value / 255) * 100)}%`,
              backgroundColor: `rgb(${color.r}, ${color.g}, ${color.b})`,
            }}
          />
        )
      })}
    </view>
  )
}
