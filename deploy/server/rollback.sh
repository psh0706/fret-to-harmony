#!/usr/bin/env bash
# 직전에 서비스하던 릴리스로 되돌린다.
# 배포 스크립트가 /usr/local/bin/fret-to-harmony-rollback으로 설치하고,
# 되돌리기 워크플로가 SSM Run Command로 실행한다.
#
# history 파일은 서비스한 릴리스를 순서대로 쌓은 목록이다(배포할 때마다 한 줄 추가).
# 되돌리기는 맨 끝(지금 것)을 빼고, 그 앞에서 아직 폴더가 남아 있는 릴리스로 간다.
# 배포 시각 순서가 아니라 서비스한 순서를 따르므로, 문제가 있어 내린 릴리스로 돌아가지 않는다.
set -euo pipefail

APP_DIR="${APP_DIR:-/srv/fret-to-harmony}"
RELEASES_DIR="$APP_DIR/releases"
HISTORY="$APP_DIR/history"

current="$(basename "$(readlink -f "$APP_DIR/current")")"
mapfile -t served < <([ -f "$HISTORY" ] && cat "$HISTORY")

# 끝에서부터, 지금 서비스 중인 것과 폴더가 이미 정리된 것을 뺀다
while [ "${#served[@]}" -gt 0 ]; do
  last="${served[-1]}"
  if [ "$last" != "$current" ] && [ -d "$RELEASES_DIR/$last" ]; then break; fi
  unset 'served[-1]'
done

if [ "${#served[@]}" -eq 0 ]; then
  echo "[rollback] 되돌릴 이전 릴리스가 없다 (현재: $current)" >&2
  exit 1
fi

previous="${served[-1]}"
ln -sfn "$RELEASES_DIR/$previous" "$APP_DIR/current.tmp"
mv -T "$APP_DIR/current.tmp" "$APP_DIR/current"
printf '%s\n' "${served[@]}" > "$HISTORY.tmp" && mv -f "$HISTORY.tmp" "$HISTORY"
systemctl reload nginx
echo "[rollback] $current → $previous"
