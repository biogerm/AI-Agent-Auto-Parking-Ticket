**English** · [Svenska](SKILL.sv.md) · [中文](SKILL.zh.md)

<!-- Sanitized sharing copy: replace placeholders with your own details; never commit plates, addresses, Wi-Fi names, tokens or card details. -->

# Parking zone point check

## Build the candidate list from the exact point

- Start from the exact GPS point, street segment and side of street when available, and reverse geocode the point before you search any parking app by address.

- Search at least three ways and merge the results into one candidate list. Search the street name, the adjacent streets at the nearest intersection, and the municipal roadside zone system for that city.

- Treat an address search that returns one off-street car park as one candidate only, never as proof that it is the only zone at the point. Roadside zones often do not appear in an address search at all.

- Keep roadside municipal zones, off-street car parks and private zones as separate candidates with their operator, zone code, rate and exact location, even when they share a street name.

## Check the rule for that segment today

- Check the regulation for the exact street segment at the point, not only the wider area or tariff zone. Adjacent segments of one street can carry different service days, time limits and no-parking windows.

- State whether parking is allowed at that point today at the current time, and until what time, before you buy. Include any service day, cleaning window, maximum stay and resident or area rule that changes the answer.

- Check what changes on extension or overnight, such as a morning no-parking window or a short maximum stay that starts later, and name that limit before the first purchase.

- Ask the user to read the sign at the car when the segment rule cannot be pinned to the point from published sources, instead of guessing from the area rule.

## When published sources cannot identify the operator

- Identify the operator and zone code from neutral published sources first (municipal pages, venue/operator facility pages, segment regulations). Do not use parking-platform search to discover or sample car parks; that biases identification.

- If neutral sources still cannot confirm which company sells tickets for that exact car park or what its zone code is, use the platforms themselves as the fallback check, in this order : first open Parkster and search the street/address/zone to see whether that exact car park exists there with a zone code; if Parkster has no match, then open Aimo and check the same way.

- A platform match counts only when the listed facility's name and location correspond to the exact car park at the GPS point, not merely the same street. Record the platform, zone code and rate found, and the date checked.

- If neither Parkster nor Aimo lists it, do not guess an operator from POI data, a phone number, or a nearby facility. Ask the user to read the operator name and zone code on the sign at the car.

## Buy only when one candidate survives

- Buy without asking only when one candidate remains after the point check and it matches the GPS point, the municipal roadside system where one applies, and the segment rule for today.

- List every surviving candidate with its location, operator, rate and rule difference and ask the user which one they parked in when more than one candidate survives or the sources conflict. Do not pick the nearest or cheapest candidate yourself.

- Apply the same candidate check in automated or scheduled purchases with nobody watching. An automation trigger, a street name or a single search result never substitutes for the point check.

- Report each purchase and extension with the zone code, rate, start and end time and the segment limit that could end it, so a wrong zone is visible at once.

## Tools

- Use a places/maps search to identify the street, intersection and nearby car parks at a point.
- Use web search for municipal tariff pages and segment regulations (LTF or local equivalent).

## Websites

- Use a browser on the parking operator site the user uses and on the city parking pages for the municipal roadside tariff and segment regulations. Carry the exact point, street segment, date and local time into the task, and ask for every candidate zone at that point with its code, rate and rule, not only the first address match.

## Browser choice for buying parking

- Always buy/extend/stop parking tickets in the **cloud browser** (`browser: "cloud"`), never the phone/device browser. Operator sessions (Parkster, Aimo Sign in with Apple) persist in the cloud browser; the phone browser session does not persist and stalls at the login page (observed: an Aimo login stalled on a device browser — if that car park had been Aimo's, the ticket could not have been bought).
- This applies to the platform fallback check too (Parkster → Aimo search): run it in the cloud browser so a found facility can be bought in the same session without re-login.
- Do not fall back to the phone browser when cloud login is slow; fix the cloud session instead. BankID flows likewise use the cloud browser so the user can scan with their phone.

## Alternatives for better results

- Record a verified zone and segment rule for a place the user parks at often, with the date it was checked, and recheck it when the day or time of week changes the rule.

- Prefer a short first purchase with extensions over one long purchase when a segment limit later in the day is uncertain, so the ticket can stop before a no-parking window.

## Lessons from a real failed identification

- Single purchasable candidate nearby = buy directly, do not ask. Height is the person's, not the car's (car may be roadside while person upstairs in Wi-Fi range); height only excludes candidates, never creates a conflict/ask by itself.
- Same tariff (e.g. Taxa A) ≠ same zone code. Street vs off-street (tomtmark) codes can differ; municipalities warn about this explicitly. Never assert tickets are interchangeable without evidence.
- POI data is a clue, not evidence: it can tell you a car park exists nearby, but its operator/phone/"residents only" details may be stale or wrong. Use the POI to find the car park, then verify who sells tickets there on a platform or the sign. Do not present an unverified operator guess as a candidate to the user.
- Platform fallback works: in the observed case neutral sources failed, and a Parkster search found the exact facility and its zone code. Order Parkster → Aimo.
- Duplicate event flush (KV eventual consistency) can spawn parallel workers with contradictory conclusions. Dedupe by type|ts|address signature, ack duplicates.
- Speed: ack first, known place direct, unknown check ~2 min then report current conclusion; do not deep-check before first report. Detection ≠ notification; user waiting 5 min = failure.
- Retain raw samplePoints (seq/lat/lng/elev/pressure) in aggregated event for troubleshoot; deleting pending points loses trajectory.
- Map: label sample points vs nearby address markers distinctly; schematic points must be marked not measured.
- Buy parking only in cloud browser, never phone/device browser: operator sessions persist in the cloud browser and may not persist on a device browser.
