#!/bin/sh
set -eu

OUT_DIR="${OUT_DIR:-dist}"
BRANCH="${CF_PAGES_BRANCH:-}"

if [ "$BRANCH" = "production" ]; then
  mkdir -p "$OUT_DIR/p2rdj"
  cp -r site-public/* "$OUT_DIR/p2rdj/"
else
  mkdir -p "$OUT_DIR"
  cp -r site-public/* "$OUT_DIR/"
  printf '/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: public, max-age=0, must-revalidate\n' > "$OUT_DIR/_headers"
  printf '\n' >> "$OUT_DIR/assets/common.js"
  cat scripts/test-env-banner.js >> "$OUT_DIR/assets/common.js"
fi
