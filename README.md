# Pay Me

A tiny tip jar for trying out Möbius credits. A little 3D cat asks for money, Möbius shows its
own Pay sheet, and the cat thanks you when the payment goes through. Keep it waiting, or cancel, and it
pulls out a tiny knife.

- Payments go to `@armink`, the creator. The price list belongs to `@armink`'s `pay-me` prices on the credits service.
  The app shows whatever is published there.
- `service.py` is the only part that asks for a payment. Möbius holds each
  charge until the owner presses Pay.
- One payment key is saved before the first request and kept until the outcome
  is certain, so a retry or a reload cannot pay twice.
- Paying your own price records a charge of 0. To move test money, open the app
  on a Möbius signed in to a different mobius.you account.
