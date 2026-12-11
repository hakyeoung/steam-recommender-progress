#!/bin/sh
set -eu
test "$(id -u)" = 0
app=/opt/gamer-recommend
release="$app/releases/20261211-presentation-demo-v1"
previous="$app/releases/20261204-reviewed-video-hls-v2"
upload=/home/ubuntu/presentation-demo-upload-20261211-v1
dropin=/etc/systemd/system/gamer-recommend.service.d/60-presentation-demo.conf
exec 9>/run/lock/gamer-recommend-presentation.lock
flock -n 9
test "$(readlink -f "$app/current")" = "$release"
cmp "$upload/demo.conf" "$dropin"
candidate="$app/current.rollback.presentation-demo-v1"
test ! -e "$candidate" && test ! -L "$candidate"
systemctl stop gamer-recommend
ln -sT "$previous" "$candidate"
mv -Tf "$candidate" "$app/current"
rm -- "$dropin"
systemctl daemon-reload
systemctl start gamer-recommend
systemctl is-active gamer-recommend
echo 'Previous code/config restored. Production and demo data retained.'
