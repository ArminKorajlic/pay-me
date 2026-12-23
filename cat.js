import * as THREE from 'three'

const GINGER = 0xf4a259
const STRIPE = 0xcf7430
const CREAM = 0xfff0da
const PINK = 0xf28aa5
const INK = 0x2a1a1f
const GOLD = 0xf9c846

const fur = color => new THREE.MeshStandardMaterial({ color, roughness: 0.62 })
const gloss = color => new THREE.MeshStandardMaterial({ color, roughness: 0.22 })
const mirrored = build => [-1, 1].map(build)

function part(parent, geometry, material, position, { scale, rotation, shadow = true } = {}) {
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(...position)
  if (scale) mesh.scale.set(...scale)
  if (rotation) mesh.rotation.set(...rotation)
  mesh.castShadow = shadow
  parent.add(mesh)
  return mesh
}

const ball = (radius = 1) => new THREE.SphereGeometry(radius, 40, 28)

function group(parent, position) {
  const holder = new THREE.Group()
  holder.position.set(...position)
  parent.add(holder)
  return holder
}

function addEyes(head, ink) {
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const open = mirrored(side => {
    const eye = part(head, ball(0.2), ink, [side * 0.42, 0.66, 0.79], { scale: [0.9, 1.1, 0.5], shadow: false })
    part(eye, ball(0.065), white, [-0.055, 0.075, 0.17], { shadow: false })
    part(eye, ball(0.032), white, [0.065, -0.06, 0.18], { shadow: false })
    return eye
  })
  const happy = mirrored(side => part(head, new THREE.TorusGeometry(0.15, 0.038, 12, 28, Math.PI), ink,
    [side * 0.42, 0.62, 0.86], { rotation: [-0.1, side * 0.42, 0], shadow: false }))
  const angryBrows = mirrored(side => part(head, new THREE.CapsuleGeometry(0.04, 0.26, 6, 12), ink,
    [side * 0.4, 0.97, 0.78], { rotation: [-0.3, side * 0.35, Math.PI / 2 + side * 0.5], shadow: false }))
  return { open, happy, angryBrows }
}

function addMuzzle(head, ink) {
  const cream = fur(CREAM)
  mirrored(side => part(head, ball(0.2), cream, [side * 0.12, 0.38, 0.8], { scale: [1, 0.78, 0.7], shadow: false }))
  part(head, ball(0.065), gloss(PINK), [0, 0.49, 0.955], { scale: [1.25, 0.85, 0.7], shadow: false })
  mirrored(side => part(head, new THREE.TorusGeometry(0.065, 0.016, 8, 18, Math.PI), ink,
    [side * 0.065, 0.405, 0.955], { rotation: [0, 0, Math.PI], shadow: false }))
  mirrored(side => [-1, 1].forEach(row => part(head, new THREE.CylinderGeometry(0.009, 0.009, 0.48, 6), cream,
    [side * 0.68, 0.41 + row * 0.06, 0.74], { rotation: [0, side * 0.5, Math.PI / 2 + side * row * 0.13], shadow: false })))
  mirrored(side => part(head, ball(0.12), new THREE.MeshStandardMaterial({ color: PINK, transparent: true, opacity: 0.55 }),
    [side * 0.63, 0.42, 0.66], { scale: [1, 0.6, 0.35], rotation: [0, side * 0.7, 0], shadow: false }))
}

function addEars(head, coat) {
  return mirrored(side => {
    const ear = group(head, [side * 0.55, 1.25, 0.05])
    part(ear, new THREE.ConeGeometry(0.33, 0.6, 28), coat, [0, 0.16, 0], { scale: [1, 1, 0.55] })
    part(ear, new THREE.ConeGeometry(0.2, 0.42, 28), fur(PINK), [0, 0.12, 0.09], { scale: [1, 1, 0.5], shadow: false })
    return ear
  })
}

function addHead(body, coat, ink) {
  const head = group(body, [0, 1.12, 0.04])
  part(head, ball(0.92), coat, [0, 0.62, 0], { scale: [1.08, 0.9, 0.94] })
  const stripes = fur(STRIPE)
  ;[-1, 0, 1].forEach(place => part(head, new THREE.CapsuleGeometry(0.045, place ? 0.18 : 0.28, 6, 12), stripes,
    [place * 0.19, 1.2 - Math.abs(place) * 0.02, 0.59], { rotation: [-0.85, 0, place * -0.16], shadow: false }))
  addMuzzle(head, ink)
  return { head, ears: addEars(head, coat), eyes: addEyes(head, ink) }
}

function addArm(body, side, coat) {
  const arm = group(body, [side * 0.42, 1.02, 0.34])
  part(arm, new THREE.CapsuleGeometry(0.135, 0.48, 8, 20), coat, [0, -0.36, 0])
  part(arm, ball(0.165), fur(CREAM), [0, -0.68, 0.03])
  return arm
}

function bladeShape() {
  const outline = new THREE.Shape()
  outline.moveTo(0.12, 0)
  outline.lineTo(-0.12, 0)
  outline.lineTo(-0.12, 0.4)
  outline.quadraticCurveTo(-0.08, 0.6, 0.12, 0.68)
  outline.lineTo(0.12, 0)
  return new THREE.ExtrudeGeometry(outline, { depth: 0.03, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 3 })
}

// A toy-sized kitchen knife, blade up when the arm points at the viewer.
function addKnife(arm) {
  const knife = group(arm, [0, -0.74, 0.12])
  // The second turn undoes the raised arm's twist, so the flat of the blade faces the viewer.
  knife.rotation.set(Math.PI / 2, -1.1, 0)
  const steel = new THREE.MeshStandardMaterial({ color: 0xf4f9fc, roughness: 0.2, metalness: 0.15, emissive: 0x9fb6c4, emissiveIntensity: 0.35 })
  part(knife, new THREE.CapsuleGeometry(0.085, 0.24, 8, 18), gloss(0xd8433f), [0, 0.05, 0])
  part(knife, bladeShape(), steel, [0, 0.23, -0.015])
  return knife
}

function addTail(body, coat) {
  const tail = group(body, [0.28, 0.3, -0.45])
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.55, 0.02, -0.12], [0.95, 0.35, -0.1], [0.92, 0.8, 0]]
    .map(point => new THREE.Vector3(...point)))
  part(tail, new THREE.TubeGeometry(curve, 36, 0.115, 14), coat, [0, 0, 0])
  part(tail, ball(0.135), fur(CREAM), [0.92, 0.82, 0])
  return tail
}

/** A small ginger cat, sitting. Arms hang down at rotation 0 and turn at the shoulder. */
export function createCat() {
  const root = new THREE.Group()
  const coat = fur(GINGER)
  const ink = gloss(INK)
  part(root, ball(), coat, [0, 0.68, 0], { scale: [0.66, 0.72, 0.6] })
  part(root, ball(), fur(CREAM), [0, 0.68, 0.17], { scale: [0.44, 0.52, 0.49], shadow: false })
  mirrored(side => part(root, ball(0.22), fur(CREAM), [side * 0.42, 0.15, 0.4], { scale: [0.95, 0.68, 1.3] }))
  part(root, new THREE.TorusGeometry(0.42, 0.06, 12, 40), gloss(0xd8433f), [0, 1.13, 0.06], { rotation: [Math.PI / 2 + 0.12, 0, 0] })
  part(root, ball(0.1), gloss(GOLD), [0, 1.0, 0.53])
  const arms = mirrored(side => addArm(root, side, coat))
  return { root, arms, knife: addKnife(arms[1]), tail: addTail(root, coat), ...addHead(root, coat, ink) }
}

function poundSign() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')
  pen.font = '800 116px Arial, sans-serif'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.fillStyle = '#f9c846'
  pen.fillText('£', 64, 68)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.4 })
}

const POT_OUTLINE = [[0.02, 0], [0.34, 0], [0.5, 0.14], [0.56, 0.32], [0.5, 0.5], [0.41, 0.6], [0.41, 0.66], [0.48, 0.71]]

/** A round clay pot; coins rest between `POT.fillLevel` and a heap above the rim. */
export const POT = { x: -0.78, z: 1.05, fillLevel: 0.56, mouth: 0.4 }

export function createPot() {
  const pot = group(new THREE.Group(), [POT.x, 0, POT.z])
  const clay = gloss(0x5b4bb0)
  clay.side = THREE.DoubleSide
  const outline = new THREE.SplineCurve(POT_OUTLINE.map(point => new THREE.Vector2(...point))).getPoints(40)
  part(pot, new THREE.LatheGeometry(outline, 56), clay, [0, 0, 0])
  part(pot, new THREE.TorusGeometry(0.47, 0.04, 12, 48), clay, [0, 0.71, 0], { rotation: [Math.PI / 2, 0, 0] })
  part(pot, new THREE.CircleGeometry(0.42, 40), fur(0x21183f), [0, POT.fillLevel - 0.03, 0], { rotation: [-Math.PI / 2, 0, 0], shadow: false })
  part(pot, new THREE.CylinderGeometry(0.575, 0.575, 0.4, 24, 1, true, -0.36, 0.72), poundSign(), [0, 0.32, 0], { shadow: false })
  return pot
}

export function createCoin() {
  const coin = new THREE.Group()
  const gold = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 0.5, emissive: 0x7a4c00, emissiveIntensity: 0.4 })
  part(coin, new THREE.CylinderGeometry(0.22, 0.22, 0.055, 32), gold, [0, 0, 0])
  mirrored(side => part(coin, new THREE.TorusGeometry(0.16, 0.018, 8, 28), gold, [0, side * 0.028, 0], { rotation: [Math.PI / 2, 0, 0] }))
  return coin
}

export function createHeart() {
  const outline = new THREE.Shape()
  outline.moveTo(0, -0.2)
  outline.bezierCurveTo(-0.34, 0.04, -0.2, 0.3, 0, 0.12)
  outline.bezierCurveTo(0.2, 0.3, 0.34, 0.04, 0, -0.2)
  const shape = new THREE.ExtrudeGeometry(outline, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 })
  return new THREE.Mesh(shape, gloss(0xff6f8f))
}
