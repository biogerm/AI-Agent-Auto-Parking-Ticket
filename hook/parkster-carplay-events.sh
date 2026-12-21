#!/usr/bin/env bash
set -euo pipefail
source "$HATCH_HOOK_RUNTIME"
# Configure: path to a file containing your EVENT_TOKEN (never commit it),
# and your Worker base URL, e.g. https://parkster-events.YOUR_SUBDOMAIN.workers.dev
TOKEN=$(cat "${EVENT_TOKEN_FILE:-$HOME/.config/parkster-auto/event_token.txt}")
WORKER_BASE="${WORKER_BASE:-https://parkster-events.YOUR_SUBDOMAIN.workers.dev}"
RESP=$(curl --fail --silent --show-error --max-time 10 -H "Authorization: Bearer $TOKEN" "$WORKER_BASE/events" || echo "")
if [ -z "$RESP" ]; then
  log "fetch_failed" '{}'
  silent "fetch failed" '{}'
  exit 0
fi
COUNT=$(echo "$RESP" | jq '.events | length')
if [ "$COUNT" = "0" ]; then
  silent "no events" '{}'
  exit 0
fi
SEEN_FILE="$HATCH_HOOK_STATE_DIR/seen_ids.txt"
SIG_FILE="$HATCH_HOOK_STATE_DIR/seen_sigs.txt"
touch "$SEEN_FILE" "$SIG_FILE"
# Dedupe by id AND by signature type|ts|address: KV eventual consistency can
# flush the same sample set twice under different ids (observed: samples=2
# then samples=6, same ts, two parallel workers, contradictory conclusions). Already-seen events are acked here to clear the backlog
# instead of being re-fetched every poll.
NEW=$(echo "$RESP" | jq -c --rawfile seen "$SEEN_FILE" --rawfile sigs "$SIG_FILE" '
  ($seen | split("\n")) as $seenIds
  | ($sigs | split("\n")) as $seenSigs
  | [.events[] | . + {sig: ((.type // "") + "|" + (.ts // "") + "|" + (.address // ""))}
     | select((.id as $id | $seenIds | index($id)) == null)
     | select((.sig as $s | $seenSigs | index($s)) == null)]')
NEWCOUNT=$(echo "$NEW" | jq 'length')
if [ "${HATCH_HOOK_DRY_RUN:-0}" != "1" ]; then
  # Ack duplicates / already-reported events so they leave /events.
  echo "$RESP" | jq -r --argjson new "$NEW" '.events[].id | select(. as $id | [$new[].id] | index($id) == null)' | while read -r dup_id; do
    [ -n "$dup_id" ] && curl --silent --max-time 10 -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"id\":\"$dup_id\"}" "$WORKER_BASE/ack" >/dev/null || true
  done
  if [ "$NEWCOUNT" != "0" ]; then
    echo "$NEW" | jq -r '.[].id' >> "$SEEN_FILE"
    echo "$NEW" | jq -r '.[].sig' >> "$SIG_FILE"
  fi
fi
if [ "$NEWCOUNT" = "0" ]; then
  silent "events already reported" '{}'
  exit 0
fi
wake "parkster carplay event" "{\"events\": $NEW}"
