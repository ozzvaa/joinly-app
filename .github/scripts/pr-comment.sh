#!/usr/bin/env bash
# Izpiše Markdown komentar z rezultati orodij.
# Uporaba: pr-comment.sh <naslov> <status> <povezava do posnetkov ali ""> <datoteka z izpisom>...
set -euo pipefail

title=$1 status=$2 videos_url=$3
shift 3

if [ "$status" = "success" ]; then
  echo "## ✅ $title: uspešno"
else
  echo "## ❌ $title: neuspešno"
fi

if [ -n "$videos_url" ]; then
  printf '\n🎥 [Videoposnetki neuspelih testov](%s)\n' "$videos_url"
fi

for file in "$@"; do
  printf '\n<details open><summary>%s</summary>\n\n~~~~text\n' "$(basename "$file" .txt)"
  # GitHub omejuje komentar na 65536 znakov.
  if [ -f "$file" ]; then tail -c 25000 "$file"; else echo "Korak se ni izvedel."; fi
  printf '\n~~~~\n\n</details>\n'
done
