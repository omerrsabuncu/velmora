import json,re
K='/home/claude/koru/Velmora/';J=json.load(open(K+'terrain/uc.json'));s=open(K+'koru.js').read();s=re.sub(r"/\*UC\*/.*?/\*SONUC\*/",lambda m:"/*UC*/"+json.dumps(J,separators=(',',':'))+"/*SONUC*/",s,flags=re.S);open(K+'koru.js','w').write(s)
