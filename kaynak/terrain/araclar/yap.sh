set -e
export NODE_PATH=/opt/npm-tools/node_modules:/home/claude/work/node_modules
cd /home/claude/koru/Velmora
node --max-old-space-size=5000 terrain/bake.cjs | grep -E "sığmadı|kaldı|eşya|Error" || true
node --max-old-space-size=7000 terrain/crypt.cjs
node build.cjs; cd ..; node harita.cjs 2>&1 | grep -E "ERR|Error" || true; cd Velmora; node build.cjs
