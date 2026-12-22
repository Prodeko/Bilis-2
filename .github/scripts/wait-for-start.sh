#!/usr/bin/env bash
# Waits until the web app has really started the deployed commit.
#
# The deploy action only asks Azure to restart the app, so it succeeds even if
# Azure can't download the image or the app crashes. The site itself can't be
# tested from GitHub, because it only opens from the guild room network. The
# platform log tells when the app has started and answered its first request.
#
# Usage: wait-for-start.sh <resource group> <app> <commit> <since, UTC ISO time>
set -euo pipefail

GROUP=$1 APP=$2 COMMIT=$3 SINCE=$4
DEADLINE=$((SECONDS + ${TIMEOUT_SECONDS:-420}))
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

while true; do
  rm -rf "$WORK/logs" "$WORK/logs.zip"
  : >"$WORK/recent"
  if az webapp log download -g "$GROUP" -n "$APP" --log-file "$WORK/logs.zip" \
    >"$WORK/az.txt" 2>&1 && unzip -qo "$WORK/logs.zip" -d "$WORK/logs"; then
    # *_default_docker.log on sovelluksen oma loki, muut ovat Azuren
    find "$WORK/logs/LogFiles" -maxdepth 1 -name '*_docker.log' \
      ! -name '*default*' -exec cat {} + |
      awk -v since="$SINCE" '/^20/ && $1 >= since' | sort >"$WORK/recent"
  else
    tail -n 3 "$WORK/az.txt"
  fi

  # Viimeisin käynnistys ratkaisee, koska julkaisu voi käynnistää sovelluksen
  # kahdesti. Vanhan kontin sammutus näkyy samassa lokissa eikä haittaa.
  result=$(awk -v commit="$COMMIT" '
    /Action: EstablishingSiteNetworks/ { result = "starting" }
    index($0, "running with deployment version: " commit) { result = "started" }
    END { print result ? result : "not restarted yet" }' "$WORK/recent")
  if [ "$result" = "started" ]; then
    echo "$APP is running $COMMIT"
    exit 0
  fi

  if [ "$SECONDS" -ge "$DEADLINE" ]; then
    echo "::error::$APP did not start the new version ($result)"
    grep -oE 'LastErrorDetails: [^,]+' "$WORK/recent" | sort -u | tail -n 5 || true
    tail -n 20 "$WORK/recent" | cut -c1-300
    exit 1
  fi
  echo "Waiting for $APP to start ($result)"
  sleep 15
done
