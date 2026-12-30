s=open('src.html').read()
s=s.replace('/*@CORE@*/',open('_core.js').read())
s=s.replace('/*@ENGINE@*/',open('_engine.js').read()).replace('/*@AUDIO@*/',open('_audio.js').read())
s=s.replace('/*@LAWN@*/',open('_lawn.js').read())
assert '/*@' not in s
open('index.html','w').write(s)
print('built',len(s))
