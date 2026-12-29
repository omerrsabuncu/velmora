# ./paket.sh win32-x64|linux-arm64 <yayin klasörü>
set -e
P=$1; Y=$2; V=$(cat ver); G=/home/claude/velmora/Velmora; O=/home/claude/app/cikti
mkdir -p "$O/$P"
for K in oyuncu sunucu; do
  if [ $K = oyuncu ]; then N="Velmora"; ID=velmora; else N="Velmora Sunucu"; ID=velmora-sunucu; fi
  D="$O/$P/$N"; rm -rf "/home/claude/app/cikti/$P/$N"; mkdir -p "$D"; (cd "$D" && unzip -q /home/claude/app/dl/$P.zip)
  find "$D/locales" -type f ! -name 'tr.pak' ! -name 'en-US.pak' -delete
  A="$D/resources/app"; mkdir -p "$A/icerik"; rm -f "$D/resources/default_app.asar"
  cp -r stage/node_modules "$A/"; find "$A/node_modules" -path '*prebuilds/*' -type f ! -path "*prebuilds/$P/*.node" -delete; find "$A/node_modules" -type d -empty -delete
  cp $G/program/{basla,guncel}.js simge.png "$A/"; cp "$Y/surum.json" "$A/icerik/"; cp -r "$Y/parca" "$A/icerik/"
  if [ $K = oyuncu ]; then cp sunucu.acik "$A/"; cp o.txt "$D/BENI OKU.txt"; else cp sunucu.gizli "$A/"; cp s.txt "$D/BENI OKU.txt"; fi
  echo "{\"name\":\"$ID\",\"productName\":\"$N\",\"version\":\"2.0.0\",\"main\":\"basla.js\",\"rol\":\"$K\"}" > "$A/package.json"
  if [ $P = win32-x64 ]; then node exe.mjs "$D" "$N"; else mv "$D/electron" "$D/$ID"; fi
done
