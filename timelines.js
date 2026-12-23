// Each timeline poses the whole cast for one moment, so any frame (including
// the last one, for reduced motion) can be drawn on its own.

import { POT } from './cat.js'

export const ASK_SECONDS = 4.6
export const THREAT_SECONDS = 3.4
export const THANKS_SECONDS = 4.4

const POUR_SECONDS = 1.3
const COIN_FALL = 0.5
const JUMP_AT = 2.1
const JUMP_SECONDS = 0.8
const ARM_UP = -2.35
const GOLDEN_ANGLE = 2.4

const clamp = value => Math.min(1, Math.max(0, value))
const span = (time, start, end) => clamp((time - start) / (end - start))
const smooth = value => value * value * (3 - 2 * value)
const mix = (from, to, amount) => from + (to - from) * amount
const bump = value => Math.sin(clamp(value) * Math.PI)
const sideOf = index => (index === 0 ? -1 : 1)

function setMood(cat, mood, eyeSize = 1) {
  const happy = mood === 'happy'
  const angry = mood === 'angry'
  cat.eyes.angryBrows.forEach(brow => { brow.visible = angry })
  cat.knife.visible = angry
  cat.eyes.happy.forEach(eye => { eye.visible = happy })
  cat.eyes.open.forEach(eye => {
    eye.visible = !happy
    eye.scale.set(0.9 * eyeSize, (angry ? 0.85 : 1.1) * eyeSize, 0.5)
  })
}

function poseEars(cat, droop) {
  cat.ears.forEach((ear, index) => { ear.rotation.z = sideOf(index) * -mix(0.22, 0.75, droop) })
}

const hide = things => things.forEach(thing => { thing.visible = false })

/** Look into the empty pot, look up with big eyes, then beckon for money. */
export function poseAsk({ cat, coins, hearts }, time) {
  const lookDown = bump(span(time, 0.4, 1.7))
  const plead = smooth(span(time, 1.5, 2.1))
  const lift = smooth(span(time, 1.7, 2.2))
  const beckon = span(time, 2.2, 4.2)
  hide(coins)
  hide(hearts)
  setMood(cat, 'pleading', mix(1, 1.2, plead))
  poseEars(cat, lookDown)
  cat.root.position.y = bump(span(time, 0, 0.35)) * 0.22
  cat.root.rotation.y = 0
  cat.root.scale.set(1, 1, 1)
  cat.head.rotation.set(lookDown * 0.4 - plead * 0.08, lookDown * -0.45, plead * 0.15)
  cat.tail.rotation.y = Math.sin(time * 3.4) * 0.22 * (1 - span(time, 4, ASK_SECONDS))
  cat.arms[0].rotation.set(0, 0, 0)
  cat.arms[1].rotation.set(lift * ARM_UP + Math.sin(beckon * Math.PI * 6) ** 2 * 0.7, 0, lift * 0.8)
}

/** Run out of patience: pull out a tiny knife, wave it, and take one hop closer. */
export function poseThreat({ cat, coins, hearts }, time) {
  const draw = smooth(span(time, 0.25, 0.75))
  const wave = Math.sin(span(time, 1.1, 2.3) * Math.PI * 4) * bump(span(time, 1.1, 2.3))
  const closer = smooth(span(time, 2.5, 2.85))
  hide(coins)
  hide(hearts)
  setMood(cat, 'angry', 1.05)
  poseEars(cat, 0.55 * draw)
  cat.root.position.y = bump(span(time, 2.5, 2.85)) * 0.2
  cat.root.rotation.y = 0
  cat.root.scale.setScalar(mix(1, 1.06, closer))
  cat.head.rotation.set(mix(0, 0.16, draw), 0, mix(0.15, -0.08, draw))
  cat.tail.rotation.y = Math.sin(time * 8) * 0.3 * (1 - span(time, 2.8, THREAT_SECONDS))
  cat.arms[0].rotation.set(0, 0, 0)
  cat.arms[1].rotation.set(mix(-0.4, -1.75, draw), 0, mix(0.2, 1.1, draw) + wave * 0.22)
  cat.knife.rotation.z = -0.3 - wave * 0.5
  cat.knife.scale.setScalar(Math.max(0.01, draw))
}

function poseCoin(coin, index, count, time) {
  const start = (index / count) * POUR_SECONDS
  const fall = span(time, start, start + COIN_FALL)
  const layer = count > 1 ? index / (count - 1) : 0.5
  const angle = index * GOLDEN_ANGLE
  const reach = count > 1 ? mix(POT.mouth - 0.2, 0.02, layer) : 0
  const restHeight = POT.fillLevel + layer * Math.min(0.5, count * 0.035)
  coin.visible = fall > 0
  coin.position.set(POT.x + Math.cos(angle) * reach, mix(5.6, restHeight, fall * fall), POT.z + Math.sin(angle) * reach)
  coin.rotation.set(mix(8, 0.16 * Math.sin(angle), fall), 0, mix(3, 0.16 * Math.cos(angle), fall))
}

function poseHeart(heart, index, time) {
  const rise = span(time, JUMP_AT + 0.1 + index * 0.16, JUMP_AT + 1.4 + index * 0.16)
  const side = index % 2 ? 1 : -1
  heart.visible = rise > 0 && rise < 1
  heart.position.set(side * (0.85 + (index % 3) * 0.2) + Math.sin(rise * 8 + index) * 0.1, 1.5 + rise * 2.2, 0.6)
  heart.rotation.z = Math.sin(rise * 6 + index) * 0.25
  heart.scale.setScalar(bump(rise) ** 0.5 * (0.9 + (index % 3) * 0.2))
}

/** Watch the coins pour into the pot, then jump around for joy. */
export function poseThanks({ cat, coins, hearts }, time, coinCount) {
  const watch = bump(span(time, 0, 1.7))
  const delight = smooth(span(time, 1.6, 2))
  const jump = span(time, JUMP_AT, JUMP_AT + JUMP_SECONDS)
  const landed = JUMP_AT + JUMP_SECONDS
  const squash = 0.13 * (bump(span(time, JUMP_AT - 0.25, JUMP_AT)) + bump(span(time, landed, landed + 0.28)))
  const cheer = smooth(span(time, JUMP_AT - 0.1, JUMP_AT + 0.2)) * (1 - smooth(span(time, landed + 0.3, landed + 0.8)))

  setMood(cat, time > 1.7 ? 'happy' : 'pleading', 1.2)
  poseEars(cat, 0)
  cat.root.position.y = bump(jump) * 0.95
  cat.root.rotation.y = smooth(jump) * Math.PI * 2
  cat.root.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6)
  cat.head.rotation.set(-0.3 * bump(span(time, 0, 0.6)) + watch * 0.3, watch * -0.4, delight * -0.12)
  cat.tail.rotation.y = Math.sin(time * 9) * 0.3 * (1 - span(time, 3.6, THANKS_SECONDS))
  cat.arms.forEach((arm, index) => { arm.rotation.set(cheer * ARM_UP, 0, cheer * sideOf(index) * 0.6) })
  hide(coins)
  coins.slice(0, coinCount).forEach((coin, index) => poseCoin(coin, index, coinCount, time))
  hearts.forEach((heart, index) => poseHeart(heart, index, time))
}
