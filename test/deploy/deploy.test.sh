#!/usr/bin/env bash
# 배포·되돌리기 스크립트 테스트. CI(우분투)에서 실행한다. GNU coreutils(mv -T 등)가 필요하다.
# nginx, systemctl, dnf는 가짜 명령으로 바꾸고, 경로는 임시 폴더로 돌린다.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

export APP_DIR="$TMP/srv" NGINX_DIR="$TMP/nginx" BIN_DIR="$TMP/bin"
mkdir -p "$NGINX_DIR/conf.d" "$BIN_DIR" "$TMP/fakebin"
echo "original" > "$NGINX_DIR/nginx.conf"

# 가짜 명령: nginx -t는 NGINX_TEST_FAIL=1이면 실패한다. systemctl, dnf는 호출만 기록한다.
cat > "$TMP/fakebin/nginx" <<'FAKE'
#!/usr/bin/env bash
[ "${NGINX_TEST_FAIL:-0}" = "1" ] && { echo "nginx: 설정 오류(가짜)" >&2; exit 1; }
exit 0
FAKE
cat > "$TMP/fakebin/systemctl" <<'FAKE'
#!/usr/bin/env bash
echo "systemctl $*" >> "$TMPDIR_LOG"
[ "$1" = "is-active" ] && exit 0
exit 0
FAKE
cat > "$TMP/fakebin/dnf" <<'FAKE'
#!/usr/bin/env bash
echo "dnf $*" >> "$TMPDIR_LOG"
FAKE
chmod +x "$TMP/fakebin"/*
export PATH="$TMP/fakebin:$PATH" TMPDIR_LOG="$TMP/calls.log"

fail() { echo "FAIL: $*" >&2; exit 1; }
current() { basename "$(readlink -f "$APP_DIR/current")"; }

# 릴리스 하나를 흉내 낸다: dist/에 버전 파일, deploy/에 저장소의 실제 스크립트와 설정
make_release() {
  local sha="$1" dir="$TMP/work-$1"
  mkdir -p "$dir/dist"
  echo "$sha" > "$dir/dist/version.txt"
  cp -r "$ROOT/deploy" "$dir/deploy"
  echo "$dir"
}

deploy() {
  bash "$ROOT/deploy/server/deploy.sh" "$(make_release "$1")" "$1" > /dev/null
  sleep 1 # 릴리스 순서를 수정 시각(초 단위)으로 판단하므로 간격을 둔다
}

# 1. 배포하면 current가 새 릴리스를 가리키고 Nginx 설정이 설치된다
deploy r1
[ "$(current)" = r1 ] || fail "첫 배포 후 current=$(current)"
[ "$(cat "$APP_DIR/current/version.txt")" = r1 ] || fail "version.txt"
grep -q "fret-to-harmony" "$NGINX_DIR/conf.d/fret-to-harmony.conf" || fail "사이트 설정이 설치되지 않음"
[ "$(cat "$NGINX_DIR/nginx.conf.orig")" = original ] || fail "원래 nginx.conf가 남지 않음"
[ -x "$BIN_DIR/fret-to-harmony-rollback" ] || fail "되돌리기 스크립트가 설치되지 않음"
echo "ok 1 첫 배포"

# 2. 여러 번 배포하면 최근 5개만 남는다
for sha in r2 r3 r4 r5 r6 r7; do deploy "$sha"; done
[ "$(current)" = r7 ] || fail "current=$(current)"
count=$(find "$APP_DIR/releases" -mindepth 1 -maxdepth 1 -type d | wc -l)
[ "$count" -eq 5 ] || fail "릴리스 $count 개 남음 (5개여야 함)"
[ ! -e "$APP_DIR/releases/r1" ] && [ ! -e "$APP_DIR/releases/r2" ] || fail "오래된 릴리스가 지워지지 않음"
echo "ok 2 최근 5개만 유지"

# 3. 되돌리기는 직전 릴리스로, 한 번 더 하면 그 전으로 간다
bash "$BIN_DIR/fret-to-harmony-rollback" > /dev/null
[ "$(current)" = r6 ] || fail "첫 되돌리기 후 current=$(current)"
bash "$BIN_DIR/fret-to-harmony-rollback" > /dev/null
[ "$(current)" = r5 ] || fail "두 번째 되돌리기 후 current=$(current)"
echo "ok 3 되돌리기"

# 4. 되돌린 뒤 새로 배포하면 그 릴리스가 current가 된다
deploy r8
[ "$(current)" = r8 ] || fail "current=$(current)"
echo "ok 4 되돌린 뒤 배포"

# 5. Nginx 설정 검사가 실패하면 배포를 멈추고 이전 설정과 current를 유지한다
before_site="$(cat "$NGINX_DIR/conf.d/fret-to-harmony.conf")"
if NGINX_TEST_FAIL=1 bash "$ROOT/deploy/server/deploy.sh" "$(make_release r9)" r9 > /dev/null 2>&1; then
  fail "설정 검사 실패인데 배포가 성공으로 끝남"
fi
[ "$(current)" = r8 ] || fail "설정 실패 후 current가 바뀜: $(current)"
[ "$(cat "$NGINX_DIR/conf.d/fret-to-harmony.conf")" = "$before_site" ] || fail "사이트 설정이 복구되지 않음"
echo "ok 5 설정 오류 시 중단"

# 6. 이전 릴리스가 없으면 되돌리기는 실패로 끝난다
rm -rf "$APP_DIR" && deploy only
if bash "$BIN_DIR/fret-to-harmony-rollback" > /dev/null 2>&1; then fail "되돌릴 것이 없는데 성공"; fi
[ "$(current)" = only ] || fail "current=$(current)"
echo "ok 6 되돌릴 것이 없을 때"

echo "배포 스크립트 테스트 통과"
