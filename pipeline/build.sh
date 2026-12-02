#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export OLD=${1:-9.10.1} NEW=${2:-9.11.0}
T=releases/solr
NEW_REF=${NEW_REF:-refs/tags/$T/$NEW}
N=refs/whatsnew/new

[ -d solr ] || { git init --quiet solr; git -C solr remote add origin https://github.com/apache/solr.git; }
if [ "$(git -C solr config whatsnew.pair || true)" != "$OLD..$NEW_REF" ]; then
  git -C solr fetch --quiet --depth 1 origin tag "$T/$OLD"
  git -C solr fetch --quiet --shallow-exclude="$T/$OLD" origin "+$NEW_REF:$N"
  git -C solr fetch --quiet --deepen 1 origin "+$NEW_REF:$N"
  git -C solr config whatsnew.pair "$OLD..$NEW_REF"
fi
git -C solr update-ref refs/tags/whatsnew "$N^{commit}"

git -C solr diff -w -U0 "$T/$OLD" "$N" -- solr/solr-ref-guide/modules | awk '
/^--- / { added = ($2 == "/dev/null") }
/^\+\+\+ b\// { file = substr($0, 7); if (added) print file "\tpage" }
/^@@/ {
  split($2, o, ","); split($3, n, ",")
  oc = (2 in o) ? o[2] : 1; nc = (2 in n) ? n[2] : 1; ns = substr(n[1], 2)
  if (nc > 0) print file "\t" (oc == 0 ? "new" : "updated") "\t" ns "\t" (ns + nc - 1)
}' | while IFS=$'\t' read -r file kind start end; do
  if [ "$kind" = page ]; then printf '%s\tpage\n' "$file"; continue; fi
  git -C solr blame -w --line-porcelain -L "$start,$end" "$N" -- "$file" | awk -v f="$file" -v k="$kind" '
    NR == FNR { shallow[$1]; next }
    /^[0-9a-f]+ [0-9]+ [0-9]+/ { sha = $1; line = $3 }
    /^summary / { subject = (sha in shallow) ? "" : substr($0, 9) }
    /^\t/ { print f "\t" k "\t" line "\t" sha "\t" subject }' solr/.git/shallow -
done > changes.tsv

docker run --rm -v "$PWD":/work -w /work -e OLD -e NEW node:22-slim \
  sh -c 'npm install --no-audit --no-fund --loglevel=error && npx antora --attribute page-chg-base=$OLD playbook.yml'

echo "site: $PWD/build/site/index.html"
