#!/usr/bin/env bash
# Puts one finished game into the full game, checks the whole, rebuilds the playable file and pushes main.
#   bash tools/handoff/home.sh game/irontide        (run by .github/workflows/home.yml)
set -euo pipefail
cd "$(dirname "$0")/../.."
id="${1#game/}"; [[ "$id" =~ ^[a-z]+$ ]] || { echo "not a game: $id"; exit 2; }
git config user.name 'github-actions[bot]'; git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
for try in 1 2 3; do
  git fetch -q origin main && git checkout -q -B main origin/main
  node tools/handoff/bring.cjs "$id"
  if git diff --quiet -- src tests docs && [ -z "$(git ls-files --others --exclude-standard src tests docs)" ]; then echo 'Nothing new for the full game.'; exit 0; fi
  npx tsc --noEmit
  npx vitest run
  npm run build
  node tools/handoff/opens.cjs "$id"
  git add -A src tests docs play tools/handoff/home.json
  git commit -qm "Bring $id home: $(git log -1 --format=%s "origin/game/$id" 2>/dev/null || echo 'finished work')"
  if git push origin main; then echo "$id is in the full game."; exit 0; fi
  echo 'Another game came home first; starting again from there.'
done
exit 1
