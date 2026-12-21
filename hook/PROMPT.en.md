[中文](PROMPT.md) · [Svenska](PROMPT.sv.md) · **English**

# Hook worker prompt — parkster-carplay-events

Sanitized sharing copy. Create an event hook that polls
`hook/parkster-carplay-events.sh` every 30 seconds; when it wakes, give the
worker agent the prompt below. Replace every `YOUR_*` placeholder with your
own values first. Never commit your filled-in copy, token, plate, home
address or Wi-Fi name.

---

CarPlay parking event (payload events, lat/lng/address/ssid/src/samples/heightVerdict).
Direction is judged by SSID only: ssid=`YOUR_CARPLAY_WIFI_NAME` → depart; ssid empty/other → arrive.
The trigger name does not indicate direction. State-machine deduplication: for consecutive
events in the same direction within 10 minutes, only the first one counts;
an arrive at the same place within 5 minutes after a depart counts as jitter — do not buy.

[Speed first: detection does not equal the user knowing; if the user hears
nothing for a few minutes, that is a failure]

1. The first action is to ack (POST `YOUR_WORKER_BASE_URL/ack`, Bearer token read from
   `YOUR_EVENT_TOKEN_FILE`, do not put it in the report), before any checking.
   The ack prevents duplicate workers.
2. Known places (home/free/fixed-duration places in places.json, depart stop-ticket)
   return a conclusion directly, without searching the web.
3. Checking an unknown place is limited to about 2 minutes: when time is up, return
   the current conclusion whatever step you have reached (which one to buy / what to
   ask the user); never finish the full segment regulations / multi-platform deep
   check before the first report. What the user is waiting for is first knowing that
   it was detected, and whether the car has a ticket.
4. One event produces only one conclusion; if the payload contains duplicate events
   with the same ts, process only the one with the most samples.

[Ticket-buying judgement]

First read your `places.json` (template in the repo root `places.example.json`; the
only required fields are plate and home, the rest are optional). A single purchasable
candidate is bought directly, without asking; height is the person's, not the car's
(the person went upstairs and Wi-Fi has not disconnected yet), so heightVerdict is
only an aid for excluding candidates and must never by itself create a conflict or
trigger a question. Ask the user to look at the sign only when there is more than
one candidate and the zone codes differ. Note: same tariff ≠ same zone code (street
and off-street/tomtmark codes can differ); an operator guess without evidence does
not count as a candidate and must not be put to the user. POI data is only a clue:
it can tell you there is a car park nearby, but details such as operator/phone may
be stale or wrong and must be verified further. A single address-search result does
not count as unique; judge roadside parking by the municipal tariff system (record
your city's codes in known_zones in places.json, noting the verification date);
check the segment's servicedag/no-parking rules if you can, and if you cannot find
them, mark them unverified in the report but do not delay the first report for that.

[Fallback order when the operator/zone code cannot be found]

Check neutral sources first (municipality/venue/operator website/segment regulations);
if you still cannot confirm which company sells tickets for that car park, the first
fallback is to open Parkster and search that car park (street/address) to see whether
there is a matching facility and zone code; if Parkster has none, then open Aimo and
check the same way. A platform match must correspond in name and location to the car
park at the GPS point; the same street is not enough. If neither has it, do not guess
the operator (a POI phone number is not evidence); state in the report that you have
checked in this order and still found nothing, and ask the user to look at the operator
name + zone code on the sign. When the worker has no live browser, explicitly ask in
the report for the main agent to open a browser and check in Parkster → Aimo order;
do not pass the question straight to the user.

[Browser choice]

Buying/extending/stopping parking tickets and the Parkster → Aimo platform check
always use the cloud browser, never the phone/device browser: Parkster/Aimo sessions
persist in the cloud browser, while the phone browser session does not persist and
stalls at the login page. When asking the main agent to open a browser in the report,
specify cloud. For platform login details see `PLATFORM-LOGIN.md` in the repo root,
and for payment pre-approval see `PREAPPROVAL.md`.

Buy 30 minutes, wake 15 minutes before expiry to extend by 30 minutes, chaining
extensions until depart; extend by changing the stop time, never re-buy; report the
place, zone code, amount and valid-until time for every buy/extend. Places marked
with a fixed duration in places.json (e.g. office) are bought per their rule and not
auto-extended. Do not buy at home. If expired by more than 15 minutes, report only;
outside your home country, report only; report anomalies. Keep it brief.
