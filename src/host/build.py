"""Builds the hosted site into docs/ (or, with "test", an emulator build into test/site/)."""
import re,subprocess,json,time,shutil,os,sys
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(os.path.dirname(H));test='test' in sys.argv;O=os.path.join(R,'test/site' if test else 'docs');os.makedirs(O,exist_ok=True)
h=open(R+'/src/board.html').read();i=h.index('<script>');j=h.rindex('</script>');js=h[i+8:j];body=h[:i]+h[j+9:]
if test:js=js.replace('const BD={','window.__S=()=>S;window.__N=()=>N;window.__A=()=>[anim,!!asking,mode&&mode.t];const BD={',1)
body=re.sub(r'<title>.*?</title>|<link rel="artifact-thumbnail"[^>]*>|<meta name="claude:[^>]*>','',body)
cfg=json.load(open(H+'/config.json'));v=int(time.time())
if test:cfg={**cfg,'projectId':'demo-bb','apiKey':'demo'}
subprocess.run(['npx','esbuild','src/host/fb.js','--bundle','--minify','--format=iife','--target=es2020','--legal-comments=none','--outfile='+O+'/fb.js'],cwd=R,check=True)
C={'firebase':cfg,'v':v,**({'emulator':1} if test else {})}
page=f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Blood Bowl board</title><meta name="description" content="A pixel-art Blood Bowl game for two coaches. Guests only."><meta name="robots" content="noindex"><meta name="theme-color" content="#2B1D2E"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><style>*{{box-sizing:border-box}}html,body{{margin:0;height:100%}}body{{font-size:14px}}[hidden]{{display:none!important}}img{{max-width:100%}}</style></head><body>
{open(H+'/gate.html').read()}
{body}
<script type="text/plain" id="appjs">{js}</script>
<script>window.BBCFG={json.dumps(C)}</script><script src="fb.js?v={v}"></script></body></html>'''
open(O+'/index.html','w').write(page);open(O+'/.nojekyll','w').close()
for f in['sprites.gif','sprites3.png','icon-192.png','icon-512.png']:shutil.copy(H+'/'+f,O)
json.dump({'name':'Blood Bowl board','short_name':'Blood Bowl','start_url':'./','scope':'./','display':'standalone','background_color':'#2B1D2E','theme_color':'#2B1D2E','icons':[{'src':f'icon-{n}.png','sizes':f'{n}x{n}','type':'image/png'} for n in(192,512)]},open(O+'/manifest.webmanifest','w'))
print('built',O,len(page))
