#!/usr/bin/env python3
"""Pay Me's private service: reads the published prices and pays one of them.

Only an app's own service may spend credits, and Möbius holds every charge
until the owner presses Pay on its own sheet.

Routes:
  GET  prices                                    the amounts on sale
  POST pay {action, key, max_price_micro}        ask for, or check, one payment
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request

SELLER = "armink"
PRICED_APP = "pay-me"
CREDITS_PATH = "/api/identity/credits"
TIMEOUT_SECONDS = 40


def _platform(method: str, path: str, payload: dict | None = None) -> tuple[int, dict]:
  request = urllib.request.Request(
    os.environ["API_BASE_URL"].rstrip("/") + CREDITS_PATH + path,
    method=method,
    data=None if payload is None else json.dumps(payload).encode(),
    headers={"Authorization": f"Bearer {os.environ['APP_TOKEN']}",
             "Content-Type": "application/json"},
  )
  try:
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
      return response.status, json.load(response)
  except urllib.error.HTTPError as error:
    return error.code, _json_or_empty(error)


def _json_or_empty(response) -> dict:
  try:
    body = json.load(response)
  except ValueError:
    return {}
  return body if isinstance(body, dict) else {}


def _refusal(body: dict) -> dict:
  detail = body.get("detail")
  if isinstance(detail, dict):
    return {"code": detail.get("code") or "", "message": detail.get("message") or ""}
  return {"code": "", "message": detail if isinstance(detail, str) else ""}


def read_prices(_body: dict) -> tuple[int, dict]:
  status, body = _platform("GET", f"/prices/{SELLER}?app_slug={PRICED_APP}")
  if status != 200:
    return status, _refusal(body)
  on_sale = [price for price in body.get("prices", []) if price.get("enabled") is not False]
  return 200, {
    "seller": SELLER,
    "currency": body["currency"],
    "prices": sorted(on_sale, key=lambda price: price["price_micro"]),
  }


def _outcome(status: int, code: str) -> str:
  if code == "confirmation_required":
    return "waiting"
  # A server error may hide a charge that went through; the same key can check.
  if status >= 500:
    return "unknown"
  return "refused"


def pay(body: dict) -> tuple[int, dict]:
  try:
    status, answer = _platform("POST", "/charges", {
      "seller": SELLER, "app": PRICED_APP,
      "action": str(body["action"]),
      "idempotency_key": str(body["key"]),
      "max_price_micro": int(body["max_price_micro"]),
    })
  except (OSError, ValueError):  # ValueError covers an unreadable answer.
    # No readable answer: the charge may still have gone through.
    return 200, {"outcome": "unknown", "code": "no_answer", "message": ""}
  if status == 200:
    return 200, {"outcome": "paid", "charge_id": answer.get("charge_id"),
                 "amount_micro": answer.get("amount_micro")}
  refusal = _refusal(answer)
  return 200, {"outcome": _outcome(status, refusal["code"]), **refusal}


ROUTES = {("GET", "prices"): read_prices, ("POST", "pay"): pay}


def dispatch(request: dict) -> dict:
  route = (request.get("method"), str(request.get("path") or "").strip("/"))
  handler = ROUTES.get(route)
  if handler is None:
    return {"status": 404, "body": {"message": "Not found."}}
  body = request.get("body")
  status, answer = handler(body if isinstance(body, dict) else {})
  return {"status": status, "body": answer, "headers": {"cache-control": "no-store"}}


if __name__ == "__main__":
  print(json.dumps(dispatch(json.loads(sys.stdin.read()))))
