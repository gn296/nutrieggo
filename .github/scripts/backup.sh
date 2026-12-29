#!/usr/bin/env bash
# Installs the tools on GitHub's machine, then writes one encrypted copy to backup/ in the repository.
set -euo pipefail
sudo apt-get update -qq
sudo apt-get install -y -qq age postgresql-common
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y
sudo apt-get install -y -qq postgresql-client-18
mkdir -p "$GITHUB_WORKSPACE/backup"
PATH="/usr/lib/postgresql/18/bin:$PATH" bash scripts/backup.sh "$GITHUB_WORKSPACE/backup"
