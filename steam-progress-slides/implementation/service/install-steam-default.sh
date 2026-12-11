#!/bin/sh
set -eu
test "$(id -u)" = 0 || { echo 'Run with sudo.' >&2; exit 1; }
app=/opt/gamer-recommend
id=20261211-presentation-demo-v2
upload=/home/ubuntu/presentation-demo-upload-20261211-v2
release="$app/releases/$id"
previous="$app/releases/20261211-presentation-demo-v1"
backup="/var/backups/gamer-recommend/$id"
env=/etc/gamer-recommend/web.env
dropin=/etc/systemd/system/gamer-recommend.service.d/60-presentation-demo.conf
candidate="$app/current.candidate.$id"
rollback="$app/current.rollback.$id"
exec 9>/run/lock/gamer-recommend-presentation.lock
flock -n 9
test "$(readlink -f "$app/current")" = "$previous"
systemctl is-active --quiet gamer-recommend
for p in "$release" "$backup" "$candidate" "$rollback"; do test ! -e "$p" && test ! -L "$p"; done
env_before=$(sha256sum "$env")
dropin_before=$(sha256sum "$dropin")
cd "$upload"
sha256sum -c SHA256SUMS
if tar -tzf "pickle-user-test-$id.tar.gz" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then exit 1; fi
mkdir -m 0755 -- "$release"
tar --no-same-owner --no-same-permissions -xzf "pickle-user-test-$id.tar.gz" -C "$release"
chown -R root:root "$release"
chmod -R u=rwX,go=rX "$release"
"$app/runtime/node" "$upload/verify-steam-default.mjs" "$release" "$previous"
systemd-run --wait --collect --pipe -p User=gamer-recommend -p "WorkingDirectory=$release" -p "EnvironmentFile=$env" -- /usr/bin/env WEB_DEMO_ENABLED=1 WEB_DEMO_DATA_ROOT=/var/lib/gamer-recommend-presentation "$app/runtime/node" "$release/recommender-mvp/web/server.mjs" --check
activated=0
stopped=0
recover(){
 code=$?
 if test "$code" -ne 0; then
  echo 'Update failed. Restoring previous code; retaining all data.' >&2
  if test "$activated" = 1; then ln -sT "$previous" "$rollback";mv -Tf "$rollback" "$app/current";fi
  if test "$stopped" = 1 || test "$activated" = 1; then systemctl restart gamer-recommend || true;fi
 fi
 exit "$code"
}
trap recover EXIT
systemctl stop gamer-recommend
stopped=1
install -d -m 0700 "$backup"
install -m 0600 "$env" "$backup/web.env"
umask 077
tar -czpf "$backup/production.tar.gz" -C /var/lib/gamer-recommend production
"$app/runtime/node" "$upload/session-preservation.mjs" "$previous" "$release" /var/lib/gamer-recommend/production "$backup/restoration-gate.json"
install -m 0644 "$backup/restoration-gate.json" "$upload/restoration-summary.json"
ln -sT "$release" "$candidate"
mv -Tf "$candidate" "$app/current"
activated=1
systemctl start gamer-recommend
stopped=0
count=0
until curl -fsS -H 'Host: game-recommend.pusan.dev' http://127.0.0.1:3100/presentation-demo/steam-selection.mjs -o "$upload/served-demo-selection.mjs"; do count=$((count+1));test "$count" -lt 10;sleep 1;done
grep -q 'https://steamcommunity.com/profiles/76561198259986725/' "$upload/served-demo-selection.mjs"
curl -fsS -H 'Host: game-recommend.pusan.dev' http://127.0.0.1:3100/steam-selection.mjs -o "$upload/served-normal-selection.mjs"
cmp "$upload/served-normal-selection.mjs" "$release/recommender-mvp/web/dist/steam-selection.mjs"
test "$(sha256sum "$env")" = "$env_before"
test "$(sha256sum "$dropin")" = "$dropin_before"
systemctl is-active gamer-recommend
printf '{"deployed":true,"release":"%s","normal_ui_unchanged":true,"settings_unchanged":true}\n' "$id" > "$upload/deployment-result.json"
chmod 0644 "$upload/deployment-result.json"
trap - EXIT
echo 'DEPLOYED: presentation demo Steam profile default updated.'
