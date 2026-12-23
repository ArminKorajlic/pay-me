import PayPanel from './PayPanel.jsx'
import CatStage from './CatStage.jsx'
import { usePayments } from './payments.js'
import { CSS } from './styles.js'

const HEADLINES = {
  waiting: 'Is that for me?',
  paid: 'Purrfect. Thank you!',
  refused: 'Oh. Maybe next time.',
}

// One coin for 1, up to a heaped pot for 100.
const coinsFor = payment => Math.max(1, Math.round(2.4 * Math.sqrt(payment.max_price_micro / 1_000_000) - 1.4))

export default function App({ appId, token }) {
  const payments = usePayments(appId, token)
  const { phase, payment } = payments.state
  const paid = phase === 'paid'
  return (
    <main className="pm-root">
      <style>{CSS}</style>
      <CatStage show={paid ? 'thanks' : 'ask'} coinCount={paid ? coinsFor(payment) : 1}>
        <h1 className="pm-headline">{HEADLINES[phase] || "My money pot is empty. Pay me?"}</h1>
      </CatStage>
      <PayPanel payments={payments} />
    </main>
  )
}
