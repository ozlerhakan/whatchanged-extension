#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export OLD=${1:-9.10.1} NEW=${2:-9.11.0}
IFS=. read -r major minor _ <<< "$NEW"
export NEW_REF=refs/heads/branch_${major}_${minor}

pipeline/build.sh "$OLD" "$NEW"

docker run --rm -v "$PWD":/w -w /w/pipeline -e OLD -e NEW -e WN_EXPORT=1 node:22-slim sh -c '
  npx antora --attribute page-chg-base=$OLD --to-dir build/export playbook.yml &&
  cd ../tools && npm install --no-audit --no-fund --loglevel=error && node export.js'
