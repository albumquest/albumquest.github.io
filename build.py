s=open('src.html').read()
s=s.replace('/*@CORE@*/',open('_core.js').read())
s=s.replace('/*@ENGINE@*/',open('_engine.js').read()).replace('/*@AUDIO@*/',open('_audio.js').read())
s=s.replace('/*@CALM@*/',open('_calm.js').read())
s=s.replace('/*@SIDE@*/',open('_side.js').read())
s=s.replace('/*@BATCH@*/',open('_batch.js').read())
s=s.replace('/*@CAL@*/',open('_cal.js').read())
s=s.replace('/*@LAWN@*/',open('_lawn.js').read())
s=s.replace('/*@UNDO@*/',open('_undo.js').read())
import hashlib
s=s.replace('/*@VIZV@*/',hashlib.sha256(open('visualizer.js','rb').read()).hexdigest()[:8])
s=s.replace('/*@DEMOV@*/',hashlib.sha256(open('demo.js','rb').read()).hexdigest()[:8])
import re
p=open('visualizer/index.html').read();open('visualizer/index.html','w').write(re.sub(r'visualizer\.js\?v=\w*','visualizer.js?v='+hashlib.sha256(open('visualizer.js','rb').read()).hexdigest()[:8],p))
assert '/*@' not in s
open('index.html','w').write(s)
print('built',len(s))
