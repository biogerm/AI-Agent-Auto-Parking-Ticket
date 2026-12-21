> **Language / Språk / 语言：** [English](PREAPPROVAL.md) · [Svenska](PREAPPROVAL.sv.md) · [中文](PREAPPROVAL.zh.md)

# Parking payment preapproval guide for AI agents

How to arrange payment approval **before** an unattended parking buy, so
the agent never waits on an approval card while the car sits uncovered.
Written from real sessions (Stockholm area, Dec 2026). This is the
companion to `PLATFORM-LOGIN.md`.

**Preapproval is not transferable.** Every user/agent pair creates its
own approvals on its own account. Never share a `purchase_id`, approval
reference, card, or account between users; this file only describes the
procedure. Replace placeholders with the user's own details; never put
passwords, codes, or full card numbers in this file, in chat, or in a
repo.

## Why preapprove

- A first parking buy typically prompts for payment approval;
  extensions typically do not. Do not rely on "typically" — arrange
  approval in advance for every platform you may buy on.
- Waiting for approval at buy time leaves the car uncovered. Observed:
  a first buy waited ~10 minutes for approval, leaving a 14-minute
  uncovered gap. That gap is a fine risk, not an inconvenience.
- There is **no blanket approval**. Each approval covers one purchase,
  one merchant/platform, up to a stated max total, until an expiry.
  Budget for renewals; do not promise the user "approve once, park
  forever".

## What to set up

One standing preapproval per platform the agent may buy on, e.g.:

| Platform | Cap (example) | Covers |
| --- | --- | --- |
| Parkster | 60 SEK | One 30-minute ticket + service fee |
| Aimo | 60 SEK | One 30-minute ticket + 4.95 kr service fee |

- Size the cap to one short ticket plus fees in the user's city, not
  to a day of parking. The cap is a ceiling; the charge is the actual
  checkout total.
- Keep a separate approval per platform. An approval for Parkster does
  not cover Aimo, ePARK, or any other merchant.
- Record for each approval: platform, cap + currency, expiry date,
  date created, and where the reference lives. Renew **after use** and
  **before expiry** — whichever comes first. An expired or consumed
  approval discovered at buy time is the failure this file exists to
  prevent.

## Procedure (Muse)

Follow `~/docs/chat/browser-purchase-preapproval.md` for the exact
contract; the parking-specific shape is:

1. **Summarize the spec in chat and get the user's confirmation**
   before requesting approval. The summary lists, each with a short
   bold label: the item (e.g. "one 30-minute parking ticket on
   Parkster for plate `YOUR_PLATE`, zone chosen by the point check"),
   payment (merchant-saved card / wallet card, last 4 only), and the
   max total as a ceiling the user can change. The user's original
   request alone is not confirmation of the spec you drafted.
2. **Request approval** with `permissions.preapprove`: one action,
   `connector: "browser"`, binding with `intent` starting "Buy …",
   `items`, `requirements` (e.g. "30 minutes only", "extend, never
   re-buy"), `shipping: "no delivery — parking ticket"`,
   `merchant_policy` naming the one platform, `delegated_choices`
   (e.g. zone selection by point check), and
   `max_total: {decimal: "60.00", currency: "SEK"}`.
   - Immediate purchase: omit `schedule_id`; approval lasts 12 hours
     unless `expires_at` is earlier.
   - Scheduled/standing purchase: create the cron first (setup body
     prohibiting buying), pass its ID as `schedule_id`, set
     `expires_at` to the end of the buying window (default 30 days),
     then update the cron body with the approved terms after approval.
   - Set `binding.wallet` only for an explicit user wallet preference;
     otherwise omit it and let checkout select payment. A
     merchant-saved card preference goes in the browser assignment.
3. **Report the real expiry** from the returned spec, which can be
   earlier than requested. Put a renewal reminder ahead of it.
4. **At buy time**, pass the approval to the browser task:
   `browser.browse` with `purchase_id` set to the approved purchase,
   cloud browser, assignment stating platform, zone code, plate,
   30 minutes, and "extend by changing stop time, never re-buy".
   Review the live cart against the approved terms (currency, max
   total) before confirming; approval does not cover choices outside
   the spec.
5. **After the buy**, report platform, zone code, amount, and end
   time; schedule the extension wake-up 15 minutes before expiry; and
   queue renewal of the consumed approval while the user is present.

## Renewal, changes, cancellation

- **Renew** when the approval is consumed, near expiry, or terms
  change (cap, platform, plate): return to chat confirmation, then
  `permissions.preapprove` with the same `purchase_id` and the full
  proposed spec. A renewed purchase gets a fresh approval period.
- **Changed terms need fresh confirmation.** Do not stretch an
  approval to a higher cap, another platform, or a longer ticket
  because the situation is urgent; buy the covered ticket and report.
- **Cancel** by removing the owning cron (`cron.remove`) and/or
  closing the browser task holding the approval. Stopping work does
  not cancel a ticket already bought — stop the parking session on
  the platform separately.
- A purchase cancelled by the user in Wallet cannot be renewed;
  start a new purchase instead.

## Failure handling

- **No valid approval at buy time:** do not silently wait. Tell the
  user immediately that the car is uncovered, request approval now,
  and buy as soon as it lands. Record the uncovered interval.
- **Checkout total above cap / wrong currency:** do not submit.
  Renew with corrected terms after user confirmation.
- **Uncertain outcome** (submitted, no confirmation): do not buy
  again. Check the platform's ongoing-parking page first; a duplicate
  ticket is worse than a late report.
- **Extension prompts unexpectedly:** treat it like a first buy —
  approval must already exist; if it does not, escalate to the user
  at once rather than letting the session lapse.

## Checklist

- [ ] One preapproval per platform (Parkster, Aimo, …), cap sized to
      one short ticket + fees.
- [ ] Spec summarized and confirmed by the user before requesting.
- [ ] Real expiry recorded; renewal reminder set before expiry.
- [ ] Renewal queued after every use.
- [ ] Buy-time browser task carries `purchase_id`, cloud browser,
      30 minutes, extend-never-re-buy.
- [ ] Every buy/extend reported with zone, amount, end time.
- [ ] No approval reference, card, or account shared between users.
