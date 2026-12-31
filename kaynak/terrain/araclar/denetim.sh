cd /home/claude/koru; export NODE_PATH=/opt/npm-tools/node_modules:/home/claude/work/node_modules
bash yap.sh; node gercekyuru.cjs | grep -E "tamam|TAKILDI|ERR"; node klavye.cjs | head -9; for s in nav yuru sayim olcu; do node $s.cjs | head -1; done
cd Velmora; for t in araneus13 logic09 roads97 lightning97 deep97 patch98 field96; do timeout 200 node tests/core09.cjs $t.js >/tmp/t.txt 2>&1; echo "$t $?"; done
rm -rf /tmp/o2k; node build-ortak.cjs /tmp/o2k; cd ..; node denemepaket.cjs; node dac.cjs | head -1; node hiz.cjs | sed -n 1,2p
cd /home/claude/mp; for t in t5 t6 t7 oru; do echo "== $t"; timeout 140 node k_$t.cjs 60 2>&1 | grep -E "HATA|hata |Error"; done; echo BITTI
