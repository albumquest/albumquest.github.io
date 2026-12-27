import re
s=open('src.html').read()
s=s.replace('/*@ENGINE@*/',open('_engine.js').read()).replace('/*@AUDIO@*/',open('_audio.js').read())
open('index.html','w').write(s)
print('built',len(s))
