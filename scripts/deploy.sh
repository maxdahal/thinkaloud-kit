#!/bin/sh
# Copy the built app into the GitHub Pages repository next to this one.
# Run `npm run build` first; then commit and push maxdahal.github.io.
set -eu
SITE="${SITE:-../maxdahal.github.io}"
[ -f dist/index.html ] || { echo "No dist/. Run npm run build first." >&2; exit 1; }
[ -d "$SITE/.git" ] || { echo "Can't find the site repository at $SITE" >&2; exit 1; }
rm -rf "$SITE/uxlabs"
cp -R dist "$SITE/uxlabs"
echo "Copied dist/ to $SITE/uxlabs/. Now commit and push $SITE."
