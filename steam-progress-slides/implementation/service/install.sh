#!/bin/sh
set -eu
test "$(id -u)" = 0 || { echo 'Run with sudo.' >&2; exit 1; }
app=/opt/gamer-recommend
id=20261211-presentation-demo-v1
upload=/home/ubuntu/presentation-demo-upload-20261211-v1
release="$app/releases/$id"
previous="$app/releases/20261204-reviewed-video-hls-v2"
env=/etc/gamer-recommend/web.env
data=/var/lib/gamer-recommend/production
demo=/var/lib/gamer-recommend-presentation
backup="/var/backups/gamer-recommend/$id"
dropin=/etc/systemd/system/gamer-recommend.service.d/60-presentation-demo.conf
candidate="$app/current.candidate.$id"
rollback="$app/current.rollback.$id"
exec 9>/run/lock/gamer-recommend-presentation.lock
flock -n 9 || { echo 'Another deployment is running.' >&2; exit 1; }
test "$(readlink -f "$app/current")" = "$previous"
systemctl is-active --quiet gamer-recommend
for p in "$release" "$backup" "$dropin" "$candidate" "$rollback"; do test ! -e "$p" && test ! -L "$p"; done
test ! -e "$demo" && test ! -L "$demo"
if grep -q '^WEB_DEMO_' "$env"; then echo 'Unexpected demo environment already configured.' >&2; exit 1; fi
env_before=$(sha256sum "$env")
cd "$upload"
sha256sum -c SHA256SUMS
if tar -tzf "pickle-user-test-$id.tar.gz" | grep -Eq '(^/|(^|/)\.\.(/|$))'; then exit 1; fi
mkdir -m 0755 -- "$release"
tar --no-same-owner --no-same-permissions -xzf "pickle-user-test-$id.tar.gz" -C "$release"
chown -R root:root "$release"
chmod -R u=rwX,go=rX "$release"
"$app/runtime/node" "$upload/verify-release.mjs" "$release" "$previous"
systemd-run --wait --collect --pipe -p User=gamer-recommend -p "WorkingDirectory=$release" -p "EnvironmentFile=$env" -- "$app/runtime/node" "$release/recommender-mvp/web/server.mjs" --check
systemd-run --wait --collect --pipe -p "EnvironmentFile=$env" -- "$app/runtime/node" "$upload/check-locations.mjs" "$release"
install -d -m 0700 -o gamer-recommend -g gamer-recommend "$demo"
systemd-run --wait --collect --pipe -p User=gamer-recommend -p "WorkingDirectory=$release" -p "EnvironmentFile=$env" -- /usr/bin/env WEB_DEMO_ENABLED=1 "WEB_DEMO_DATA_ROOT=$demo" "$app/runtime/node" "$release/recommender-mvp/web/server.mjs" --check
activated=0
stopped=0
configured=0
recover() {
 code=$?
 if test "$code" -ne 0; then
  echo 'Deployment failed. Restoring previous code/config; keeping all data.' >&2
  if test "$activated" = 1 && test "$(readlink -f "$app/current")" = "$release"; then ln -sT "$previous" "$rollback";mv -Tf "$rollback" "$app/current";fi
  if test "$configured" = 1; then rm -f -- "$dropin";systemctl daemon-reload;fi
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
sha256sum "$backup/production.tar.gz" > "$backup/production.tar.gz.sha256"
"$app/runtime/node" "$upload/session-preservation.mjs" "$previous" "$release" "$data" "$backup/restoration-gate.json"
install -m 0644 "$backup/restoration-gate.json" "$upload/restoration-summary.json"
test "$(sha256sum "$env")" = "$env_before"
install -d -m 0755 "$(dirname "$dropin")"
install -m 0644 "$upload/demo.conf" "$dropin"
configured=1
systemctl daemon-reload
test "$(readlink -f "$app/current")" = "$previous"
ln -sT "$release" "$candidate"
mv -Tf "$candidate" "$app/current"
activated=1
systemctl start gamer-recommend
stopped=0
count=0
until curl -fsS -H 'Host: game-recommend.pusan.dev' http://127.0.0.1:3100/api/activity-anchors | "$app/runtime/node" -e 'let s="";process.stdin.on("data",b=>s+=b);process.stdin.on("end",()=>{try{if(JSON.parse(s).games.length!==30)process.exit(1)}catch{process.exit(1)}})'; do
 count=$((count+1));test "$count" -lt 10;sleep 1
done
curl -fsS -H 'Host: game-recommend.pusan.dev' http://127.0.0.1:3100/app.js -o "$upload/served-app.js"
cmp "$upload/served-app.js" "$release/recommender-mvp/web/dist/app.js"
curl -fsSI -H 'Host: game-recommend.pusan.dev' http://127.0.0.1:3100/ > "$upload/root-headers.txt"
curl -fsSI -H 'Host: game-recommend.pusan.dev' http://127.0.0.1:3100/presentation-demo/ > "$upload/demo-headers.txt"
grep -q "frame-ancestors 'none'" "$upload/root-headers.txt"
grep -q 'frame-ancestors https://hakyeoung.github.io;' "$upload/demo-headers.txt"
test "$(sha256sum "$env")" = "$env_before"
systemctl is-active gamer-recommend
printf '{"deployed":true,"release":"%s","production_env_unchanged":true,"root_ui_unchanged":true}\n' "$id" > "$upload/deployment-result.json"
chmod 0644 "$upload/deployment-result.json"
trap - EXIT
echo 'DEPLOYED: https://game-recommend.pusan.dev/presentation-demo/'
echo "Private backup: $backup"
echo 'Next: verify the public webslides in Chrome/Edge before presenting.'
