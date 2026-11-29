#!/usr/bin/env bash
# 직전 릴리스로 되돌린다. 배포 스크립트가 /usr/local/bin/fret-to-harmony-rollback으로 설치하고,
# 되돌리기 워크플로가 SSM Run Command로 실행한다.
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/fret-to-harmony}"
RELEASES_DIR="$APP_DIR/releases"

current="$(readlink -f "$APP_DIR/current")"
# 수정 시각이 최근인 순서로 보고, 지금 것 바로 다음(더 오래된) 릴리스를 고른다
previous=""
found_current=false
for dir in $(ls -1dt "$RELEASES_DIR"/*/); do
  dir="$(readlink -f "${dir%/}")"
  if $found_current; then previous="$dir"; break; fi
  [ "$dir" = "$current" ] && found_current=true
done

if [ -z "$previous" ]; then
  echo "[rollback] 되돌릴 이전 릴리스가 없다 (현재: $(basename "$current"))" >&2
  exit 1
fi

ln -sfn "$previous" "$APP_DIR/current.tmp"
mv -T "$APP_DIR/current.tmp" "$APP_DIR/current"
systemctl reload nginx
echo "[rollback] $(basename "$current") → $(basename "$previous")"
