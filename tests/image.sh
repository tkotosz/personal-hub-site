#!/usr/bin/env sh
# Builds the image and tries it without a public API: it becomes healthy, hands out the page and its files, and has the saved
# queries where personal-hub looks for them. No port of this computer is used; the container is removed after.
set -eu
image=personal-hub-site:test
cd "$(dirname "$0")/.."
docker build -q -t "$image" . >/dev/null
container=$(docker run -d --read-only --tmpfs /tmp -e PUBLIC_API_URL=http://127.0.0.1:9/graphql -e SITE_URL=https://example.org "$image")
trap 'docker rm -f "$container" >/dev/null' EXIT
get() { docker exec "$container" wget -q -O - "http://127.0.0.1:8080$1"; }

tries=0
until [ "$(docker inspect -f '{{.State.Health.Status}}' "$container")" = healthy ]; do
  tries=$((tries + 1))
  [ "$tries" -lt 40 ] || { echo "the container did not become healthy" >&2; docker logs "$container" >&2; exit 1; }
  sleep 1
done
page=$(get /)
# whoever's name it is
echo "$page" | grep -q '<title>[^<]'
get "$(echo "$page" | sed -nE 's/.*src="(\/assets\/[^"]+\.js)".*/\1/p')" >/dev/null
get /icons/icon.svg | grep -q '<svg'
get /metrics | grep -q site_requests_total
docker exec "$container" ls operations > /tmp/site-operations.$$
ls operations | diff - /tmp/site-operations.$$ && rm /tmp/site-operations.$$
docker stop -t 5 "$container" >/dev/null
[ "$(docker inspect -f '{{.State.ExitCode}}' "$container")" = 0 ] || { echo "it did not stop when told to" >&2; exit 1; }
echo "the image works"
