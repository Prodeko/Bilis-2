#!/usr/bin/env bash
# Tests the same Docker image that is deployed, against a new, empty Postgres.
# Needs only Docker. Everything runs in its own network and is removed at the
# end, so this never touches the development or production database.
set -euo pipefail
cd "$(dirname "$0")/.."

NAME="bilis-e2e-$$"
APP_IMAGE="bilis-e2e-app"
TOOLS_IMAGE="bilis-e2e-tools"
ADMIN_PASSWORD="e2e-admin"

cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then
    echo "--- Errors in the app log ---"
    docker logs "$NAME-app" 2>&1 | grep -iE -A 10 "error|⨯" | tail -n 80 || true
  fi
  docker rm -fv "$NAME-app" "$NAME-db" >/dev/null 2>&1 || true
  docker network rm "$NAME" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "--- Build the production image"
# Build-vaiheessa on koko koodi ja tsx, joten migraatiot ja testit ajetaan siinä
docker build -q -f Dockerfile.prod --target build-stage -t "$TOOLS_IMAGE" .
docker build -q -f Dockerfile.prod -t "$APP_IMAGE" .

echo "--- Start the database"
docker network create "$NAME" >/dev/null
# Tuotannossa sovellus vaatii SSL-yhteyden, joten testikannassakin on SSL
docker run -d --name "$NAME-db" --network "$NAME" --network-alias db \
  -e POSTGRES_USER=bilis -e POSTGRES_PASSWORD=e2e -e POSTGRES_DB=bilis \
  postgres:14 -c ssl=on \
  -c ssl_cert_file=/etc/ssl/certs/ssl-cert-snakeoil.pem \
  -c ssl_key_file=/etc/ssl/private/ssl-cert-snakeoil.key >/dev/null

DB_ENV=(
  -e POSTGRES_USER=bilis -e POSTGRES_PASSWORD=e2e -e POSTGRES_DB=bilis
  -e POSTGRES_HOST=db -e POSTGRES_PORT=5432
)

# Alustuksen aikana kanta kuuntelee vain socketia, joten kokeillaan TCP:llä
for attempt in $(seq 1 30); do
  docker exec "$NAME-db" pg_isready -q -h 127.0.0.1 -U bilis && break
  [ "$attempt" -lt 30 ] || { echo "The database did not start"; exit 1; }
  sleep 1
done

migrate() {
  docker run --rm --network "$NAME" "${DB_ENV[@]}" "$TOOLS_IMAGE" \
    ./node_modules/.bin/tsx ./src/server/utils/migrator "$@" |
    grep -E "event: '(up|down)'"
}

echo "--- Run the migrations up, down and up again"
migrate up
migrate down --to 0
migrate up

# Tuotannossa on vanhoja pelaajia ilman sukunimeä, eikä niitä voi luoda
# rajapinnan kautta
docker exec "$NAME-db" psql -q -U bilis -d bilis -v ON_ERROR_STOP=1 -c "
  INSERT INTO players (first_name, last_name, elo, created_at, updated_at)
  VALUES ('Matti', '', 400, now(), now())"

echo "--- Start the app"
# NODE_TLS_REJECT_UNAUTHORIZED: testikannan varmenne on itse allekirjoitettu
docker run -d --name "$NAME-app" --network "$NAME" --network-alias app \
  "${DB_ENV[@]}" -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  -e NODE_TLS_REJECT_UNAUTHORIZED=0 "$APP_IMAGE" >/dev/null

echo "--- Run the tests"
docker run --rm --network "$NAME" -v "$PWD/e2e:/usr/src/app/e2e:ro" \
  -e E2E_BASE_URL=http://app:3000 -e ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  "$TOOLS_IMAGE" ./node_modules/.bin/tsx --test e2e/app.e2e.ts
