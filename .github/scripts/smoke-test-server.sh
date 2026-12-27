#!/usr/bin/env bash
# Starts the server and checks that a protected route turns away a visitor who
# isn't signed in. Run it from server/, with the server's settings in the
# environment.
set -euo pipefail

log=$(mktemp)
node index.js >"$log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT

status=000
for _ in $(seq 30); do
  status=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:${PORT}/api/tasks" || true)
  [ "$status" = 401 ] && break
  kill -0 "$server" 2>/dev/null || break
  sleep 1
done

if [ "$status" != 401 ]; then
  echo "Expected 401 from /api/tasks, got $status. Server output:"
  cat "$log"
  exit 1
fi
echo "The server started and /api/tasks returned 401"
