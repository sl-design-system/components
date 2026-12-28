#!/bin/sh
# Runs the given command after installing the dependencies, if they are missing or older than
# yarn.lock (such as in a fresh git worktree, or after pulling a dependency change). Used by the
# dev servers in .claude/launch.json.
set -e

cd "$(dirname "$0")/.."

if [ ! -f node_modules/.yarn-state.yml ] || [ yarn.lock -nt node_modules/.yarn-state.yml ]; then
  echo "Installing dependencies..."
  yarn install
fi

exec "$@"
