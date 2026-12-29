#!/usr/bin/env bash
# Puts the newest commit of a branch live. bodhi-update.timer runs it every minute; with nothing new it stops at once.
# Nobody loses a call: it builds and switches only while no call or report is running.
# A version that does not come up healthy is undone, and not tried again until there is a newer commit.
set -euo pipefail

busy() { grep -q '"busy":[1-9]' <<<"$(curl -s -m 10 --resolve "$host:443:127.0.0.1" "https://$host/api/health")"; }
wait_until_free() { while busy; do echo "someone is on a call, waiting"; sleep 20; done; }

healthy() {
  for _ in $(seq 30); do
    if curl -fs -m 10 -o /dev/null --resolve "$host:443:127.0.0.1" "https://$host/api/health" &&
       curl -fs -m 10 -o /dev/null --resolve "$host:443:127.0.0.1" "https://$host/"; then return 0; fi
    sleep 3
  done
  return 1
}

start() { docker compose up -d --remove-orphans && docker compose restart caddy; }   # the restart reads a changed Caddyfile

main() {
  cd "$(dirname "$0")"
  local branch=${BRANCH:-rebuild} new old
  host=$(sed -n 's/^SITE_HOST=//p' .env | tail -1)
  new=$(git ls-remote origin "refs/heads/$branch" | cut -f1)
  old=$(cat .deployed 2>/dev/null || git rev-parse HEAD)
  if [ -z "$new" ] || [ "$new" = "$(cat .deployed 2>/dev/null)" ] || [ "$new" = "$(cat .failed 2>/dev/null)" ]; then return 0; fi

  wait_until_free   # building takes both CPUs, which would make voices stutter
  echo "new version ${new:0:7}, building"
  git fetch -q --depth 1 origin "$branch"
  new=$(git rev-parse FETCH_HEAD)
  git reset -q --hard "$new"
  for i in site backend; do docker tag "bodhi-$i:latest" "bodhi-$i:previous" 2>/dev/null || true; done

  if docker compose build -q && wait_until_free && start && healthy; then
    echo "$new" > .deployed
    echo "live: ${new:0:7}"
  else
    echo "FAILED: ${new:0:7}, going back to ${old:0:7}"
    echo "$new" > .failed
    git reset -q --hard "$old"
    for i in site backend; do docker tag "bodhi-$i:previous" "bodhi-$i:latest"; done
    start
    healthy && echo "the old version is back" || echo "THE OLD VERSION IS NOT HEALTHY EITHER"
  fi
  docker image prune -f >/dev/null
  docker builder prune -f --keep-storage 3GB >/dev/null 2>&1 || true
}

main; exit   # on one line, so a new copy of this file cannot change the run in progress
