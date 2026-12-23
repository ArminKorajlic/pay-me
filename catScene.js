import * as THREE from 'three'
import { createCat, createCoin, createHeart, createPot } from './cat.js'
import { ASK_SECONDS, THANKS_SECONDS, THREAT_SECONDS, poseAsk, poseThanks, poseThreat } from './timelines.js'

const MAX_COINS = 24
const HEART_COUNT = 6
const MAX_FRAME_SECONDS = 1 / 20
const STAGE_HALF_WIDTH = 1.8
const STAGE_HALF_HEIGHT = 2.45
const STAGE_CENTRE = 1.5

function addLights(scene) {
  scene.add(new THREE.HemisphereLight(0xfff4ea, 0x2c6d58, 2.1))
  const key = new THREE.DirectionalLight(0xfff1dc, 2.8)
  key.position.set(3, 7, 5)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.radius = 6
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 6, bottom: -3 })
  scene.add(key)
}

function addFloor(scene) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.28 }))
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)
}

// Pull the camera back until the cat and its jump fit a stage of any shape.
function frameStage(camera, width, height) {
  const halfTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  camera.aspect = width / height
  const distance = Math.max(STAGE_HALF_HEIGHT, STAGE_HALF_WIDTH / camera.aspect) / halfTangent
  camera.position.set(-distance * 0.16, STAGE_CENTRE + distance * 0.2, distance * 0.96)
  camera.lookAt(0, STAGE_CENTRE, 0)
  camera.updateProjectionMatrix()
}

/** The stage: plays one short animation at a time and draws nothing between them. */
export function createCatScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60)
  addLights(scene)
  addFloor(scene)

  const cast = {
    cat: createCat(),
    coins: Array.from({ length: MAX_COINS }, createCoin),
    hearts: Array.from({ length: HEART_COUNT }, createHeart),
  }
  scene.add(cast.cat.root, createPot(), ...cast.coins, ...cast.hearts)

  const shows = {
    ask: { seconds: ASK_SECONDS, pose: poseAsk },
    threat: { seconds: THREAT_SECONDS, pose: poseThreat },
    thanks: { seconds: THANKS_SECONDS, pose: poseThanks },
  }
  let current = { ...shows.ask, time: 0, coinCount: 1 }
  let frame = 0
  let lastTick = 0

  const draw = () => {
    current.pose(cast, current.time, current.coinCount)
    renderer.render(scene, camera)
  }
  const tick = now => {
    const elapsed = lastTick ? Math.min((now - lastTick) / 1000, MAX_FRAME_SECONDS) : 0
    lastTick = now
    current.time = Math.min(current.time + elapsed, current.seconds)
    draw()
    frame = current.time < current.seconds ? requestAnimationFrame(tick) : 0
  }

  return {
    play(name, { coinCount = 1, still = false } = {}) {
      const show = shows[name]
      cancelAnimationFrame(frame)
      lastTick = 0
      current = { ...show, time: still ? show.seconds : 0, coinCount: Math.min(coinCount, MAX_COINS) }
      if (still) draw()
      else frame = requestAnimationFrame(tick)
    },
    resize(width, height) {
      if (!width || !height) return
      renderer.setSize(width, height, false)
      frameStage(camera, width, height)
      draw()
    },
    dispose() {
      cancelAnimationFrame(frame)
      scene.traverse(object => {
        object.geometry?.dispose()
        object.material?.dispose()
      })
      renderer.dispose()
    },
  }
}
