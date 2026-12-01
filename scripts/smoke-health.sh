#!/bin/sh
# Checks a running API and, when a second argument is passed, the web health route.
# Does not create cloud resources. Example:
#   scripts/smoke-health.sh http://localhost:8000 http://localhost:3000
set -eu
api="${1:-http://localhost:8000}"
web="${2:-}"
echo "API ${api}/health"
curl -fsS "${api}/health"
echo
echo "API ${api}/alerts"
curl -fsS "${api}/alerts"
echo
if [ -n "${web}" ]; then
  echo "Web ${web}/health"
  curl -fsS "${web}/health"
  echo
fi
