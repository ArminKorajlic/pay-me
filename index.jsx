import { useEffect, useState } from 'react'
import CatStage from './CatStage.jsx'
import PayPanel from './PayPanel.jsx'
import { usePayments } from './payments.js'
import { CSS } from './styles.js'
import { ASK_SECONDS } from './timelines.js'

const PATIENCE_MS = (ASK_SECONDS + 2.5) * 1000

const HEADLINES = {
  ask: 'My money pot is empty. Pay me?',
  threat: 'Pay me. Or else.',
  waiting: 'Is that for me?',
  paid: 'Purrfect. Thank you!',
  refused: 'Oh. Maybe next time.',
  cancelled: 'Wrong answer. Pay me.',
}

// One coin for 1, up to a heaped pot for 100.
const coinsFor = payment => Math.max(1, Math.round(2.4 * Math.sqrt(payment.max_price_micro / 1_000_000) - 1.4))

/** True once the amounts have been on screen for longer than the cat can wait. */
function useLostPatience(waiting) {
  const [lost, setLost] = useState(false)
  useEffect(() => {
    if (!waiting) return undefined
    const timer = setTimeout(() => setLost(true), PATIENCE_MS)
    return () => {
      clearTimeout(timer)
      setLost(false)
    }
  }, [waiting])
  return lost
}

export default function App({ appId, token }) {
  const payments = usePayments(appId, token)
  const { phase, payment, code } = payments.state
  const forSale = phase === 'ready' && payments.shop.prices.length > 0
  const lostPatience = useLostPatience(forSale)
  const paid = phase === 'paid'
  const cancelled = phase === 'refused' && code === 'payment_declined'
  const threat = cancelled || (forSale && lostPatience)
  const show = threat ? 'threat' : 'ask'
  return (
    <main className="pm-root">
      <style>{CSS}</style>
      <CatStage show={paid ? 'thanks' : show} coinCount={paid ? coinsFor(payment) : 1}>
        <h1 className="pm-headline">{HEADLINES[cancelled ? 'cancelled' : phase] || HEADLINES[show]}</h1>
      </CatStage>
      <PayPanel payments={payments} />
    </main>
  )
}
