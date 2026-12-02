#!/bin/sh
# Installs the Hue pre-commit hook in the git repository of the current folder.
# Git gives the hooks folder, so a core.hooksPath setting is respected.
# A pre-commit hook that is not the Hue hook is never replaced.
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

if ! HOOKS_DIR="$(git rev-parse --git-path hooks 2>/dev/null)"; then
  echo "Error: run this script inside a git repository." >&2
  exit 1
fi

TARGET="$HOOKS_DIR/pre-commit"
if [ -f "$TARGET" ] && ! grep -q '^# Git pre-commit hook for Hue Markdown' "$TARGET"; then
  echo "Error: $TARGET already exists and is not the Hue hook. Merge the two hooks by hand." >&2
  exit 1
fi

mkdir -p "$HOOKS_DIR"
cp "$SCRIPT_DIR/pre-commit" "$TARGET"
chmod +x "$TARGET"
echo "✓ Installed Hue pre-commit hook to $TARGET"
