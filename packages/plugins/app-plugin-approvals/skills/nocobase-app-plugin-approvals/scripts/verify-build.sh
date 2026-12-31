#!/bin/sh
# Run in the release checkout. Only a successful run authorizes publishing this archive.
set -eu
archive=storage/exports/dist.tar.gz
if [ ! -d approvals ]; then
  echo 'Expected approvals/ in this release. Check the application checkout.' >&2
  exit 1
fi
if ! inspection=$(pnpm nocobase plugin inspect approvals --json) ||
  ! printf '%s' "$inspection" | node -e 'const { result } = JSON.parse(require("node:fs").readFileSync(0, "utf8")); if (result?.composition?.cli?.registered !== true) process.exit(1)'; then
  echo 'Check the approvals registration in cli/plugins.ts before building.' >&2
  exit 1
fi
# A failed build normally leaves the previous archive in place. Preserve it outside the release path.
if [ -f "$archive" ]; then
  previous=$(mktemp -d storage/exports/previous.XXXXXXXX)
  mv "$archive" "$previous/"
  echo "Previous build saved in $previous" >&2
fi
pnpm build --tar "$@"
test -s "$archive"
check=$(mktemp -d)
trap 'rm -rf "$check"' EXIT
tar -xzf "$archive" -C "$check" dist/approvals
cmp dist/approvals/manifest.json "$check/dist/approvals/manifest.json"
pnpm nocobase approvals verify "$check/dist/approvals" --json
