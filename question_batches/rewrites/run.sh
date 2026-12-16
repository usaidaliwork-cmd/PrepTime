#!/bin/sh
# Generate, check and import rewrite chunks: sh question_batches/rewrites/run.sh MATH-medium-35 ...
cd "$(dirname "$0")/../.."
R=question_batches/rewrites
for c in "$@"; do
  node $R/gen.mjs $R/$c | tail -1 | sed "s/^/$c: /" || continue
  n=$(node -e "console.log(Object.keys(require('./$R/$c.solutions.json')).length)")
  [ "$n" = 0 ] && continue
  node $R/apply.mjs $R/$c --partial | grep -v "^OK" && continue
  npm run import:batch -- $R/$c.json --apply 2>&1 | grep -v "^>" | tail -1
done
