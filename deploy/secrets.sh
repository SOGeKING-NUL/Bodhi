#!/usr/bin/env bash
# Asks for each secret and writes it to deploy/.env. Nothing is shown on screen or kept in the shell history.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
touch .env && chmod 600 .env

for name in DATABASE_URL OPENROUTER_API_KEY SARVAM_API_KEY CLERK_SECRET_KEY; do
  now=$(sed -n "s/^$name=//p" .env | tail -1)
  read -rsp "$name ($([ -n "$now" ] && echo 'already set, Enter keeps it' || echo 'empty')): " value; echo
  # Pasting often brings along spaces, quotes or the name itself.
  value=$(printf %s "$value" | tr -d "\r\"'" | sed -E "s/^[[:space:]]*($name=)?//; s/[[:space:]]+$//")
  if [ -z "$value" ]; then echo "  left as it was"; continue; fi
  others=$(grep -v "^$name=" .env || true)
  printf "%s\n%s='%s'\n" "$others" "$name" "$value" > .env
  echo "  saved, ${#value} characters"
done
