#!/usr/bin/env bash
# Copies the built site (docs/) into the live-site checkout (../nightfallz by default) and commits it.
# The game files (nf-*.js) of the previous release stay one more release, so a phone still running it can
# finish loading a game; older ones are removed. Usage: scripts/deploy-pages.sh <version label> [site dir]
set -euo pipefail
LABEL="${1:?version label, e.g. 21.6}"
SITE="${2:-../nightfallz}"
cd "$(dirname "$0")/.."
[ -f docs/index.html ] || { echo "build first: npm run build:pages"; exit 1; }
git -C "$SITE" pull --ff-only -q
NEW=$(cd docs && ls nf-*.js 2>/dev/null | sort || true)
PREV=$(cat "$SITE/chunks.txt" 2>/dev/null || true)
for f in $(cd "$SITE" && ls nf-*.js 2>/dev/null || true); do
  if ! grep -qx "$f" <<<"$NEW"$'\n'"$PREV"; then git -C "$SITE" rm -q "$f"; fi
done
cp docs/index.html "$SITE/"
[ -n "$NEW" ] && cp docs/nf-*.js "$SITE/"
cp -r pages-static/* "$SITE/"
printf '%s\n' "$NEW" > "$SITE/chunks.txt"
git -C "$SITE" add -A
git -C "$SITE" commit -qm "$LABEL"
git -C "$SITE" push -q
git -C "$SITE" log --oneline -1
