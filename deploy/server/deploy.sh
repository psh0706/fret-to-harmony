#!/usr/bin/env bash
# 서버에서 실행되는 배포 스크립트 (SSM Run Command가 root로 실행한다).
#
# 사용법: deploy.sh <압축을 푼 폴더> <커밋 SHA>
#   <압축을 푼 폴더> 안에 dist/(사이트 파일)과 deploy/(이 스크립트와 Nginx 설정)가 있다.
#
# 하는 일
#   1. Nginx가 없으면 설치한다
#   2. Nginx 설정을 설치하고 문법을 검사한다(실패하면 이전 설정으로 되돌린다)
#   3. 새 릴리스를 releases/<SHA>에 두고 current 링크를 한 번에 바꾼다
#   4. Nginx를 다시 읽게 한다
#   5. 최근 5개만 남기고 오래된 릴리스를 지운다
#   6. 되돌리기 스크립트를 /usr/local/bin에 설치한다
set -euo pipefail

SOURCE_DIR="${1:?압축을 푼 폴더를 넘겨야 한다}"
SHA="${2:?커밋 SHA를 넘겨야 한다}"

# 경로는 테스트에서 바꿀 수 있게 환경 변수로 받는다 (test/deploy/deploy.test.sh)
APP_DIR="${APP_DIR:-/srv/fret-to-harmony}"
NGINX_DIR="${NGINX_DIR:-/etc/nginx}"
BIN_DIR="${BIN_DIR:-/usr/local/bin}"
RELEASES_DIR="$APP_DIR/releases"
KEEP_RELEASES=5

log() { echo "[deploy] $*"; }

install_nginx() {
  if command -v nginx >/dev/null 2>&1; then return; fi
  log "Nginx 설치"
  dnf install -y nginx
  systemctl enable nginx
}

# 새 설정을 넣고 검사한다. 검사에 실패하면 이전 설정으로 되돌리고 멈춘다.
install_nginx_config() {
  local main="$NGINX_DIR/nginx.conf" site="$NGINX_DIR/conf.d/fret-to-harmony.conf"
  [ -f "$main.orig" ] || cp "$main" "$main.orig"
  cp "$main" "$main.prev"
  [ -f "$site" ] && cp "$site" "$site.prev"
  install -m 644 "$SOURCE_DIR/deploy/nginx/nginx.conf" "$main"
  install -m 644 "$SOURCE_DIR/deploy/nginx/fret-to-harmony.conf" "$site"
  if ! nginx -t; then
    log "Nginx 설정 검사 실패. 이전 설정으로 되돌린다"
    cp "$main.prev" "$main"
    if [ -f "$site.prev" ]; then cp "$site.prev" "$site"; else rm -f "$site"; fi
    exit 1
  fi
}

# current 링크를 새 폴더로 바꾼다. 임시 링크를 만든 뒤 mv로 덮어써서 중간 상태가 없게 한다.
switch_current() {
  local target="$1"
  ln -sfn "$target" "$APP_DIR/current.tmp"
  mv -T "$APP_DIR/current.tmp" "$APP_DIR/current"
}

publish_release() {
  local target="$RELEASES_DIR/$SHA"
  mkdir -p "$RELEASES_DIR"
  rm -rf "$target"
  cp -r "$SOURCE_DIR/dist" "$target"
  chmod -R a+rX "$APP_DIR"
  touch "$target"  # 릴리스 순서를 수정 시각으로 판단하므로 배포 시각을 남긴다
  switch_current "$target"
  log "current → releases/$SHA"
}

reload_nginx() {
  if systemctl is-active --quiet nginx; then systemctl reload nginx; else systemctl start nginx; fi
}

prune_releases() {
  local current
  current="$(readlink -f "$APP_DIR/current")"
  ls -1dt "$RELEASES_DIR"/*/ | tail -n +$((KEEP_RELEASES + 1)) | while read -r old; do
    old="${old%/}"
    [ "$(readlink -f "$old")" = "$current" ] && continue
    log "오래된 릴리스 삭제: $(basename "$old")"
    rm -rf -- "$old"
  done
}

install_nginx
install_nginx_config
publish_release
reload_nginx
prune_releases
install -m 755 "$SOURCE_DIR/deploy/server/rollback.sh" "$BIN_DIR/fret-to-harmony-rollback"
log "완료: $SHA"
