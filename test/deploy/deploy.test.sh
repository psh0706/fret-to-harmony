#!/usr/bin/env bash
# 배포·되돌리기 스크립트 테스트. CI(우분투)에서 실행한다. GNU coreutils·findutils와 bash 4.3 이상이 필요하다.
# nginx, systemctl, dnf는 가짜 명령으로 바꾸고, 경로는 임시 폴더로 돌린다.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

export APP_DIR="$TMP/srv" NGINX_DIR="$TMP/nginx" BIN_DIR="$TMP/bin"
mkdir -p "$NGINX_DIR/conf.d" "$BIN_DIR" "$TMP/fakebin"
echo "original" > "$NGINX_DIR/nginx.conf"

# 가짜 명령: nginx -t는 NGINX_TEST_FAIL=1이면 실패한다. systemctl, dnf는 아무것도 하지 않는다.
cat > "$TMP/fakebin/nginx" <<'FAKE'
#!/usr/bin/env bash
[ "${NGINX_TEST_FAIL:-0}" = "1" ] && { echo "nginx: 설정 오류(가짜)" >&2; exit 1; }
exit 0
FAKE
printf '#!/usr/bin/env bash\nexit 0\n' > "$TMP/fakebin/systemctl"
printf '#!/usr/bin/env bash\nexit 0\n' > "$TMP/fakebin/dnf"
chmod +x "$TMP/fakebin"/*
export PATH="$TMP/fakebin:$PATH"

fail() { echo "FAIL: $*" >&2; exit 1; }
# 지금 사이트가 내놓는 버전 (current 링크가 가리키는 릴리스의 version.txt)
serving() { cat "$APP_DIR/current/version.txt"; }
release_count() { find "$APP_DIR/releases" -mindepth 1 -maxdepth 1 -type d | wc -l; }
sha() { printf 'abc%04d\n' "$1"; }  # 커밋 SHA 형식(16진수 7자)

# 릴리스 하나를 흉내 낸다: dist/에 버전 파일, deploy/에 저장소의 실제 스크립트와 설정
make_release() {
  local dir="$TMP/work-$1-$RANDOM"
  mkdir -p "$dir/dist"
  echo "$1" > "$dir/dist/version.txt"
  cp -r "$ROOT/deploy" "$dir/deploy"
  echo "$dir"
}
deploy() { bash "$ROOT/deploy/server/deploy.sh" "$(make_release "$1")" "$1" > /dev/null; }
rollback() { bash "$BIN_DIR/fret-to-harmony-rollback" > /dev/null; }

# 1. 배포하면 current가 새 릴리스를 가리키고 Nginx 설정이 설치된다
deploy "$(sha 1)"
[ "$(serving)" = "$(sha 1)" ] || fail "첫 배포 후 버전=$(serving)"
grep -q "fret-to-harmony" "$NGINX_DIR/conf.d/fret-to-harmony.conf" || fail "사이트 설정이 설치되지 않음"
grep -q "X-Content-Type-Options" "$NGINX_DIR/snippets/fret-to-harmony-headers.conf" || fail "보안 헤더가 설치되지 않음"
[ "$(cat "$NGINX_DIR/nginx.conf.orig")" = original ] || fail "원래 nginx.conf가 남지 않음"
[ -x "$BIN_DIR/fret-to-harmony-rollback" ] || fail "되돌리기 스크립트가 설치되지 않음"
echo "ok 1 첫 배포"

# 2. 여러 번 배포하면 최근 5개만 남는다
for n in 2 3 4 5 6 7; do deploy "$(sha "$n")"; done
[ "$(serving)" = "$(sha 7)" ] || fail "버전=$(serving)"
[ "$(release_count)" -eq 5 ] || fail "릴리스 $(release_count)개 남음 (5개여야 함)"
echo "ok 2 최근 5개만 유지"

# 3. 되돌리기는 직전에 서비스하던 것으로, 한 번 더 하면 그 전으로 간다
rollback; [ "$(serving)" = "$(sha 6)" ] || fail "첫 되돌리기 후 버전=$(serving)"
rollback; [ "$(serving)" = "$(sha 5)" ] || fail "두 번째 되돌리기 후 버전=$(serving)"
echo "ok 3 되돌리기"

# 4. (리뷰에서 찾은 버그) 되돌린 뒤 새로 배포하고 다시 되돌리면, 문제가 있어 내린 릴리스가 아니라
#    직전에 서비스하던 릴리스로 가야 한다
deploy "$(sha 10)"; deploy "$(sha 11)"; deploy "$(sha 12)"   # 서비스 순서: 10 → 11 → 12
rollback                                                      # 12에 문제 → 11
[ "$(serving)" = "$(sha 11)" ] || fail "버전=$(serving)"
deploy "$(sha 13)"                                            # 고친 버전 13 → 서비스 순서: 10 → 11 → 13
rollback
[ "$(serving)" = "$(sha 11)" ] || fail "되돌린 뒤 배포하고 다시 되돌렸더니 $(serving) (내렸던 $(sha 12)면 버그)"
echo "ok 4 되돌린 뒤 배포하고 다시 되돌리기"

# 5. 같은 SHA를 다시 배포해도 서비스 중인 폴더를 지우지 않는다
deploy "$(sha 20)"
before="$(readlink -f "$APP_DIR/current")"
deploy "$(sha 20)"
[ -d "$before" ] || fail "다시 배포하면서 서비스 중이던 폴더를 지움"
[ "$(serving)" = "$(sha 20)" ] || fail "버전=$(serving)"
echo "ok 5 같은 SHA 다시 배포"

# 6. Nginx 설정 검사가 실패하면 배포를 멈추고 이전 설정과 current를 유지한다
before_site="$(cat "$NGINX_DIR/conf.d/fret-to-harmony.conf")"
if NGINX_TEST_FAIL=1 bash "$ROOT/deploy/server/deploy.sh" "$(make_release "$(sha 30)")" "$(sha 30)" > /dev/null 2>&1; then
  fail "설정 검사 실패인데 배포가 성공으로 끝남"
fi
[ "$(serving)" = "$(sha 20)" ] || fail "설정 실패 후 버전이 바뀜: $(serving)"
[ "$(cat "$NGINX_DIR/conf.d/fret-to-harmony.conf")" = "$before_site" ] || fail "사이트 설정이 복구되지 않음"
echo "ok 6 설정 오류 시 중단"

# 7. (리뷰에서 찾은 위험) SHA 형식이 아니면 아무것도 지우거나 바꾸지 않고 멈춘다
mkdir -p "$APP_DIR/keep-me"
count_before="$(release_count)"
for bad in "../keep-me" "" "abc" "ABCDEF1" "abc0001; rm -rf /"; do
  if bash "$ROOT/deploy/server/deploy.sh" "$(make_release x)" "$bad" > /dev/null 2>&1; then fail "잘못된 SHA '$bad'로 배포가 성공함"; fi
done
[ -d "$APP_DIR/keep-me" ] || fail "릴리스 폴더 밖이 지워짐"
[ "$(release_count)" -eq "$count_before" ] || fail "잘못된 SHA로 릴리스가 바뀜"
[ "$(serving)" = "$(sha 20)" ] || fail "버전=$(serving)"
echo "ok 7 잘못된 SHA 거부"

# 8. 되돌릴 릴리스가 없으면 되돌리기는 실패로 끝난다
rm -rf "$APP_DIR" && deploy "$(sha 40)"
if rollback 2> /dev/null; then fail "되돌릴 것이 없는데 성공"; fi
[ "$(serving)" = "$(sha 40)" ] || fail "버전=$(serving)"
echo "ok 8 되돌릴 것이 없을 때"

echo "배포 스크립트 테스트 통과"
