#!/usr/bin/env bash
# 서버에서 실행되는 배포 스크립트 (SSM Run Command가 root로 실행한다).
#
# 사용법: deploy.sh <압축을 푼 폴더> <커밋 SHA>
#   <압축을 푼 폴더> 안에 dist/(사이트 파일)과 deploy/(이 스크립트와 Nginx 설정)가 있다.
#
# 하는 일
#   1. 커밋 SHA 형식을 검사한다 (root로 rm -rf 하는 경로에 들어가므로)
#   2. Nginx가 없으면 설치한다
#   3. Nginx 설정을 설치하고 문법을 검사한다(실패하면 이전 설정으로 되돌리고 멈춘다)
#   4. 새 릴리스를 releases/<SHA>-<배포 시각>에 두고 current 링크를 한 번에 바꾼다
#      같은 SHA를 다시 배포해도 서비스 중인 폴더를 지우지 않는다
#   5. 서비스한 순서를 history에 남긴다 (되돌리기가 이 순서를 따라간다)
#   6. Nginx를 다시 읽게 한다
#   7. 최근 5개만 남기고 오래된 릴리스를 지운다
#   8. 되돌리기 스크립트를 설치한다
set -euo pipefail

SOURCE_DIR="${1:?압축을 푼 폴더를 넘겨야 한다}"
SHA="${2:?커밋 SHA를 넘겨야 한다}"

# 경로는 테스트에서 바꿀 수 있게 환경 변수로 받는다 (test/deploy/deploy.test.sh)
APP_DIR="${APP_DIR:-/srv/fret-to-harmony}"
NGINX_DIR="${NGINX_DIR:-/etc/nginx}"
BIN_DIR="${BIN_DIR:-/usr/local/bin}"
RELEASES_DIR="$APP_DIR/releases"
HISTORY="$APP_DIR/history"
KEEP_RELEASES=5
KEEP_HISTORY=50

log() { echo "[deploy] $*"; }

check_sha() {
  if [[ ! "$SHA" =~ ^[0-9a-f]{7,40}$ ]]; then
    echo "[deploy] 커밋 SHA 형식이 아니다: '$SHA'" >&2
    exit 1
  fi
}

install_nginx() {
  if command -v nginx >/dev/null 2>&1; then return; fi
  log "Nginx 설치"
  dnf install -y nginx
  systemctl enable nginx
}

# 새 설정을 넣고 검사한다. 검사에 실패하면 이전 설정으로 되돌리고 멈춘다.
install_nginx_config() {
  local main="$NGINX_DIR/nginx.conf"
  local site="$NGINX_DIR/conf.d/fret-to-harmony.conf"
  local headers="$NGINX_DIR/snippets/fret-to-harmony-headers.conf"
  local file
  mkdir -p "$NGINX_DIR/snippets"
  [ -f "$main.orig" ] || cp "$main" "$main.orig"
  for file in "$main" "$site" "$headers"; do
    if [ -f "$file" ]; then cp "$file" "$file.prev"; else rm -f "$file.prev"; fi
  done
  install -m 644 "$SOURCE_DIR/deploy/nginx/nginx.conf" "$main"
  install -m 644 "$SOURCE_DIR/deploy/nginx/fret-to-harmony.conf" "$site"
  install -m 644 "$SOURCE_DIR/deploy/nginx/headers.conf" "$headers"
  if ! nginx -t; then
    log "Nginx 설정 검사 실패. 이전 설정으로 되돌린다"
    for file in "$main" "$site" "$headers"; do
      if [ -f "$file.prev" ]; then cp "$file.prev" "$file"; else rm -f "$file"; fi
    done
    exit 1
  fi
}

# current 링크를 바꾼다. 임시 링크를 만든 뒤 mv로 덮어써서 중간 상태가 없게 한다.
switch_current() {
  ln -sfn "$1" "$APP_DIR/current.tmp"
  mv -T "$APP_DIR/current.tmp" "$APP_DIR/current"
}

# 새 폴더에 복사한 뒤 링크를 바꾼다. 서비스 중인 폴더는 건드리지 않는다.
publish_release() {
  local name
  name="$SHA-$(date -u +%Y%m%d%H%M%S%N)" # 나노초까지: 같은 SHA를 연달아 배포해도 이름이 겹치지 않게
  mkdir -p "$RELEASES_DIR"
  cp -r "$SOURCE_DIR/dist" "$RELEASES_DIR/.incoming-$name"
  chmod -R a+rX "$RELEASES_DIR/.incoming-$name"
  mv -T "$RELEASES_DIR/.incoming-$name" "$RELEASES_DIR/$name"
  chmod a+rx "$APP_DIR" "$RELEASES_DIR"
  switch_current "$RELEASES_DIR/$name"
  echo "$name" >> "$HISTORY"
  tail -n "$KEEP_HISTORY" "$HISTORY" > "$HISTORY.tmp" && mv -f "$HISTORY.tmp" "$HISTORY"
  log "current → releases/$name"
}

reload_nginx() {
  if systemctl is-active --quiet nginx; then systemctl reload nginx; else systemctl start nginx; fi
}

# 배포 시각이 최근인 KEEP_RELEASES개와 지금 서비스 중인 릴리스만 남긴다.
# 폴더 이름 뒤쪽이 배포 시각이라 이름의 시각 부분으로 정렬한다.
prune_releases() {
  local current name
  current="$(basename "$(readlink -f "$APP_DIR/current")")"
  find "$RELEASES_DIR" -mindepth 1 -maxdepth 1 -type d ! -name '.incoming-*' -printf '%f\n' |
    sort -t- -k2,2r |
    tail -n +$((KEEP_RELEASES + 1)) |
    while read -r name; do
      if [ "$name" = "$current" ]; then continue; fi
      log "오래된 릴리스 삭제: $name"
      rm -rf -- "${RELEASES_DIR:?}/$name"
    done
}

check_sha
install_nginx
install_nginx_config
publish_release
reload_nginx
prune_releases
install -m 755 "$SOURCE_DIR/deploy/server/rollback.sh" "$BIN_DIR/fret-to-harmony-rollback"
log "완료: $SHA"
