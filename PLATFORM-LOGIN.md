> **Language / Språk / 语言：** [English](PLATFORM-LOGIN.md) · [Svenska](PLATFORM-LOGIN.sv.md) · [中文](PLATFORM-LOGIN.zh.md)

# Parking platform login guide for AI agents

How to log in to Swedish parking platforms in a browser so an agent can
buy / extend / stop tickets unattended. Written from real sessions
(Stockholm area, Dec 2026). Replace the placeholders with the user's own
details; never put passwords, codes, or full card numbers in this file,
in chat, or in a repo.

## Golden rules

1. **Always use the cloud browser, never the phone/device browser.**
   Operator sessions persist in the cloud browser. The phone browser
   session does not persist and stalls at the login page — if the car
   park turns out to belong to that operator, the ticket cannot be
   bought in time. This applies to buying, extending, stopping, and to
   platform fallback checks (Parkster → Aimo), so a found facility can
   be bought in the same session without re-login.
2. **Fix the cloud session; do not fall back to the phone browser**
   when cloud login is slow.
3. **BankID flows also run in the cloud browser**, so the user opens it
   on their computer and scans the QR code with their phone. Never run
   a BankID flow in the user's phone browser.
4. **Credentials go through the Secure Vault capture page**, never
   chat. If the agent registers an account, it sets the password itself
   at registration, saves it, and verifies it can log in again before
   reporting done. Never push password/reset steps back to the user.
5. **If the mailbox is connected, never ask the user to relay a
   verification code.** Read it via the protected code flow; say plainly
   if that route fails.
6. **Arrange payment approval in advance, never at buy time.** A first
   buy waiting on an approval card leaves the car uncovered (observed:
   ~10 min gap). Extensions typically do not prompt; first buys do.
   Keep a preapproval per platform with a sensible cap and renew it
   after use / before expiry.
7. **Verify the account before buying**: correct login identity (see
   per-platform traps below), vehicle plate present and selected,
   payment method bound, no suspension banner. A wrong-but-empty
   account looks logged in and buys nothing.

## Per platform

### Parkster — primary
- Site: `web.parkster.com`. Username + password login only on web
  (no BankID / SMS / Express on web).
- Account: the user's Parkster email (placeholder:
  `YOUR_PARKSTER_EMAIL`); password in Secure Vault. Vehicle plate must
  already be added to the account.
- Check whether "Parkster Komplett" is enabled: it adds a
  per-transaction service fee. Prefer it off unless the user wants it.
- Flow: pick city → search zones by zone code or name/address text
  (substring filter; results show no map/distance/rates) → zone page
  shows tariff, daily maximum, time limit → set end time (30-minute
  steps; default is +12 h, always change it) → select vehicle →
  "Starta parkering". No payment/verification step appears before the
  final button, so the final click IS the purchase.
- Ongoing parking page: "Change automatic stop time" +/- extends in
  30-minute steps; red "Stop parking" ends the session. Extend by
  changing the stop time, never by buying a second ticket.
- Zone search doubles as the first fallback check when neutral sources
  cannot identify a car park's operator: search the street/address and
  match facility name + location to the GPS point (same street alone
  does not count).

### Aimo Park — second fallback / garage operator
- Web app: `aimoapp.aimopark.io`.
- **Login trap:** the real account may be Sign in with Apple while a
  Google login creates/opens an empty account with no vehicle or card.
  Confirm with the user which identity holds their vehicle/payment,
  record it here as a placeholder (`YOUR_AIMO_IDENTITY`), and never
  use the empty one.
- Session persists in the cloud browser once logged in.
- Zone-code search and start flow work on web. Service fee per new
  ticket (observed 4.95 kr), none on extension — another reason to
  extend rather than re-buy. Early stop charges only used time.
- Second in the fallback order: if Parkster has no matching facility,
  search Aimo the same way before asking the user to read the sign.

### ePARK — verified backup
- Email + password login; save in Secure Vault.
- Verify plate is default and a payment card is bound before relying
  on it. Zone search by name/city works; raw zone-code search may fail
  — search by facility name instead.
- Extend/stop on web: verify once on a real session before trusting
  unattended.

### EasyPark — limited on web
- Web login is mobile number + SMS code only (no Google/email login
  on web, even if an email is bound to the account). Session persists
  in the cloud browser — do not ask for a code at every login; only
  when the session actually expired.
- Web app (`web.easypark.net`) starts parking only for Stockholm city
  street parking (taxa codes); off-street facilities are not found.
  Mostly overlaps Parkster, so treat as last resort for street zones.
- Apple Pay is unsupported on web; a card must be bound in the account
  for web purchases. Check the account tier: percentage service fees
  (e.g. "Small" 15%, min 4.95 kr) apply on some tiers.

### APCOA — known blocked, do not retry blindly
- App account may be Sign in with Apple, but the web portals do not
  offer it: `service.apcoa.se` has BankID / username-password only and
  is a contract portal — BankID there fails contract matching. Do not
  retry BankID.
- FLOW web (`app.apcoaflow.com`) is the right entry but may present a
  human check that does not clear in the cloud browser. If blocked,
  report it and ask the user to take over once to clear the check;
  do not loop attempts.

### Mobill — registration required
- Web purchase exists (Stockholm web purchases fee-free), but there is
  no guest flow: the user must have an account first. Register only
  with the user's go-ahead, set and save the password yourself
  (rule 4), and verify login + plate + payment before first use.

### Stockholm Parkering
- No own web checkout. Pay via Parkster / EasyPark / ePARK / Mobill.

### ANPR / postpay garages (malls etc.)
- Do not pre-buy. Free period + postpay/Autopay handles it; buying a
  ticket in advance can double-charge.

## First-time setup checklist (per platform)

- [ ] Log in in the **cloud** browser with the correct identity.
- [ ] Confirm vehicle plate present; add it if missing.
- [ ] Confirm payment method bound; note only the last 4 digits.
- [ ] Note service-fee behaviour (per ticket vs per extension, tiers,
      subscriptions like Parkster Komplett).
- [ ] Walk the buy flow to the final button **without pressing it**;
      record where zone search, duration, and vehicle selection live.
- [ ] Walk extend and stop controls on a real (or the first real)
      session.
- [ ] Set up payment preapproval with a cap; record expiry and renew
      after use.
- [ ] Record: platform, login identity type (not the password), plate,
      card last-4, fee notes, date verified. Keep secrets in the vault.

## When login fails

- Wrong identity (empty account) → switch to the recorded identity;
  do not register a new account or add plate/card to the empty one.
- Session expired → re-login in cloud browser; SMS/email code via
  connected mailbox protected flow, not by asking the user to relay.
- Human check / BankID mismatch → stop, report exactly what the page
  showed, offer user takeover in the cloud browser. Never move the
  flow to the phone browser.
- Report only what the page actually did; never claim a code was
  rejected before it was filled, or a login succeeded before the
  account page shows the right vehicle.
