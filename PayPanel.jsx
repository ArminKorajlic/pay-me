import { useState } from 'react'
import { money } from './payments.js'

const Spinner = () => <span className="pm-spinner" aria-hidden="true" />

function AmountForm({ shop, onPay }) {
  const [chosen, setChosen] = useState(shop.prices[0].action)
  const price = shop.prices.find(item => item.action === chosen)
  const submit = event => {
    event.preventDefault()
    onPay(price)
  }
  return (
    <form className="pm-form" onSubmit={submit}>
      <fieldset className="pm-amounts">
        <legend>How much?</legend>
        {shop.prices.map(({ action, price_micro: micro }) => (
          <label className="pm-amount" key={action}>
            <input type="radio" name="amount" value={action} checked={action === chosen} onChange={() => setChosen(action)} />
            {money(micro, shop.currency)}
          </label>
        ))}
      </fieldset>
      <button type="submit" className="pm-pay">Pay {money(price.price_micro, shop.currency)}</button>
    </form>
  )
}

function Ready({ shop, pay, reload }) {
  if (shop.prices.length) {
    return (
      <>
        <AmountForm shop={shop} onPay={pay} />
        <p className="pm-note">
          Goes to @{shop.seller} from your Möbius credits. Nothing is paid until you confirm on the Möbius Pay sheet.
        </p>
      </>
    )
  }
  return (
    <>
      <p>No price is set yet. @{shop.seller} has to publish one before the cat can be paid.</p>
      <button type="button" className="pm-button" onClick={reload}>Check for prices again</button>
    </>
  )
}

function Waiting({ state, shop }) {
  return (
    <p className="pm-busy">
      <Spinner />
      <span>Asking for {money(state.payment.max_price_micro, shop.currency)}. Pay or cancel on the Möbius sheet.</span>
    </p>
  )
}

function Paid({ state, shop, payAgain }) {
  const free = state.amount_micro === 0
  return (
    <>
      <p>
        {money(state.amount_micro, shop.currency)} was taken from your credits.
        {free && ` This is @${shop.seller}'s own cat, and Möbius never charges people for their own prices.`}
      </p>
      <p className="pm-note">Receipt {state.charge_id}</p>
      <button type="button" className="pm-button" onClick={payAgain}>Pay the cat again</button>
    </>
  )
}

function Refused({ state, reload }) {
  const declined = state.code === 'payment_declined'
  return (
    <>
      <p>{declined ? 'You cancelled, so nothing was paid.' : state.message || 'The payment was refused.'}</p>
      {state.code && !declined && <p className="pm-note">Reason code: {state.code}</p>}
      <button type="button" className="pm-button" onClick={reload}>Back to the amounts</button>
    </>
  )
}

function Unsure({ state, checkAgain, giveUp }) {
  return (
    <>
      <p>Your last payment has no clear answer yet. Checking it can't charge you twice.</p>
      {state.message && <p className="pm-note">{state.message}</p>}
      <button type="button" className="pm-button" onClick={checkAgain}>Check the last payment</button>
      {state.payment.uncertain && (
        <>
          <p className="pm-note">Still stuck? Look in your credits history first: a new payment is charged separately.</p>
          <button type="button" className="pm-link" onClick={giveUp}>Forget it and start a new payment</button>
        </>
      )}
    </>
  )
}

function Unavailable({ state, reload }) {
  return (
    <>
      <p>The prices couldn't be read. {state.message}</p>
      <button type="button" className="pm-button" onClick={reload}>Try again</button>
    </>
  )
}

const VIEWS = {
  loading: () => <p className="pm-busy"><Spinner /><span>Reading the prices</span></p>,
  ready: Ready,
  waiting: Waiting,
  paid: Paid,
  refused: Refused,
  unsure: Unsure,
  unavailable: Unavailable,
}

export default function PayPanel({ payments }) {
  const View = VIEWS[payments.state.phase]
  return <section className="pm-panel" aria-live="polite"><View {...payments} /></section>
}
