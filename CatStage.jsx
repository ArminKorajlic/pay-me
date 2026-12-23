import { useEffect, useRef, useState } from 'react'
import { createCatScene } from './catScene.js'

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Plays `show` whenever it changes; tapping the cat plays it again. */
export default function CatStage({ show, coinCount, children }) {
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    let scene
    try {
      scene = createCatScene(canvas)
    } catch {
      setBroken(true)
      return undefined
    }
    sceneRef.current = scene
    const watcher = new ResizeObserver(([entry]) => {
      scene.resize(entry.contentRect.width, entry.contentRect.height)
    })
    watcher.observe(canvas.parentElement)
    return () => {
      watcher.disconnect()
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  const play = () => sceneRef.current?.play(show, { coinCount, still: prefersStill() })
  useEffect(play, [show, coinCount])

  return (
    <div className="pm-stage">
      <button type="button" className="pm-cat" onClick={play} aria-label="Play the cat's animation again">
        <canvas ref={canvasRef} aria-hidden="true" />
      </button>
      {broken && <p className="pm-nocat">This browser can't draw the 3D cat. Paying still works.</p>}
      {children}
    </div>
  )
}
