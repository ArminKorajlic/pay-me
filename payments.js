import { useCallback, useEffect, useRef, useState } from 'react'

const PENDING_KEY = 'pending-payment.json'
const POLL_MS = 2000
const UNKNOWN_TRIES = 5
// This answer proves the payment went through and was given back.
const SETTLED_CODES = new Set(['charge_reversed'])

const pause = ms => new Promise(resolve => { setTimeout(resolve, ms) })

// crypto.randomUUID is missing on a Möbius opened without HTTPS.
const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))]
  .map(byte => byte.toString(16).padStart(2, '0')).join('')

export function money(micro, currency) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency', currency, trailingZeroDisplay: 'stripIfInteger',
  }).format(micro / 1_000_000)
}

function createApi(appId, token) {
  const call = async (path, init = {}) => {
    const response = await fetch(`/api/apps/${appId}/service/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.message || `The app's service answered ${response.status}.`)
    return body
  }
  return {
    prices: () => call('prices'),
    pay: payment => call('pay', { method: 'POST', body: JSON.stringify(payment) }),
  }
}

// An unanswered request may still have been charged, so it counts as unknown.
const askToPay = (api, payment) => api.pay(payment).catch(() => ({ outcome: 'unknown', message: '' }))

/**
 * One payment at a time. Its key is saved before the first request and kept
 * until the outcome is certain, so a retry or a reload can never pay twice.
 *
 * phase: loading | unavailable | ready | waiting | paid | refused | unsure
 */
export function usePayments(appId, token) {
  const [state, setState] = useState({ phase: 'loading' })
  const [shop, setShop] = useState(null)
  const api = useRef(null)
  const mounted = useRef(true)
  const busy = useRef(false)
  api.current = createApi(appId, token)

  const show = useCallback(next => { if (mounted.current) setState(next) }, [])

  const load = useCallback(async () => {
    show({ phase: 'loading' })
    try {
      const [prices, pending] = await Promise.all([
        api.current.prices(), window.mobius.storage.get(PENDING_KEY),
      ])
      setShop(prices)
      show(pending ? { phase: 'unsure', payment: pending } : { phase: 'ready' })
    } catch (error) {
      show({ phase: 'unavailable', message: error.message })
    }
  }, [show])

  useEffect(() => {
    mounted.current = true
    load()
    return () => { mounted.current = false }
  }, [load])

  const settle = useCallback(async (payment, answer) => {
    const maybePaid = payment.uncertain && !SETTLED_CODES.has(answer.code)
    if (answer.outcome === 'refused' && maybePaid) {
      show({ phase: 'unsure', payment, message: answer.message })
      return
    }
    show({ phase: answer.outcome, payment, ...answer })
    // If this fails, the next opening asks about the same key and gets this answer again.
    await window.mobius.storage.remove(PENDING_KEY).catch(() => {})
  }, [show])

  const follow = useCallback(async first => {
    let payment = first
    let unknownTries = 0
    show({ phase: 'waiting', payment })
    while (mounted.current) {
      const answer = await askToPay(api.current, payment)
      if (answer.outcome === 'paid' || answer.outcome === 'refused') {
        await settle(payment, answer)
        return
      }
      if (answer.outcome === 'unknown') {
        unknownTries += 1
        if (!payment.uncertain) {
          payment = { ...payment, uncertain: true }
          await window.mobius.storage.set(PENDING_KEY, payment).catch(() => {})
        }
      }
      if (unknownTries >= UNKNOWN_TRIES) {
        show({ phase: 'unsure', payment })
        return
      }
      await pause(POLL_MS)
      while (mounted.current && window.mobius.visible === false) await pause(POLL_MS)
    }
  }, [settle, show])

  const run = useCallback(async work => {
    if (busy.current) return
    busy.current = true
    try {
      await work()
    } finally {
      busy.current = false
    }
  }, [])

  // Saves the new payment, or returns one still open from another copy of the app.
  const reserve = async price => {
    const open = await window.mobius.storage.get(PENDING_KEY)
    if (open) return { open }
    const payment = { key: newKey(), action: price.action, max_price_micro: price.price_micro }
    await window.mobius.storage.set(PENDING_KEY, payment)
    return { payment }
  }

  const pay = price => run(async () => {
    let reserved
    try {
      reserved = await reserve(price)
    } catch {
      show({ phase: 'refused', message: "The payment couldn't be saved on this Möbius, so nothing was paid." })
      return
    }
    if (reserved.open) show({ phase: 'unsure', payment: reserved.open })
    else await follow(reserved.payment)
  })

  const giveUp = () => run(async () => {
    await window.mobius.storage.remove(PENDING_KEY).catch(() => {})
    await load()
  })

  return {
    state, shop, pay, reload: load,
    checkAgain: () => run(() => follow(state.payment)),
    payAgain: () => show({ phase: 'ready' }),
    giveUp,
  }
}
