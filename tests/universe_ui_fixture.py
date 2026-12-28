from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
import json,re
B=Path(__file__).resolve().parents[1]; C=B
personal={'tasks':[{'id':'t1','title':'Revisar projeto','completed':False,'priority':'Alta','dueDate':'2026-12-28','category':'Gestão pessoal · Saúde'}],'projects':[{'id':'p1','name':'Projeto teste','status':'Ativo'}],'notes':[],'goals':[],'transactions':[],'reminders':[]}
legacy={'schema':1,'workspaces':[{'id':'w1','name':'Meu espaço','type':'personal'}],'activeWorkspaceId':'w1','projects':[],'pages':[],'recents':[],'personal':personal}
pulse={'version':2,'settings':{'name':'Meu espaço','theme':'light','density':'normal','home':'home','hideMoney':False},'tasks':personal['tasks'],'projects':personal['projects'],'notes':[],'goals':[],'habits':[],'transactions':[],'accounts':[],'budgets':[],'reminders':[],'occurrences':[],'focus':[],'files':[],'trash':[],'activity':[],'favorites':[],'timer':None,'demo':False}
class Handler(SimpleHTTPRequestHandler):
 def send(self,data,kind='text/html'):
  self.send_response(200);self.send_header('Content-Type',kind+'; charset=utf-8');self.end_headers();self.wfile.write(data.encode() if isinstance(data,str) else data)
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/':
   s=(C/'resources/welcome.php').read_text();s=re.sub(r'<\?php.*?\?>','',s,flags=re.S);s=re.sub(r'<\?= \$entryUrl \?>','/register.php',s);s=re.sub(r'<\?=.*?\?>','Criar minha conta',s,flags=re.S);return self.send(s)
  if path in ['/legacy','/pulse']:
   name='app-shell.html' if path=='/legacy' else 'pulse-shell.html'
   s=(C/'resources'/name).read_bytes().decode()
   boot={'csrf':'test','version':1,'shareVersions':{},'name':'Pessoa Teste','state':legacy} if path=='/legacy' else {'csrf':'test','name':'Pessoa Teste','registry':{'active':'w1','spaces':[{'id':'w1','type':'personal','access':'owner','revision':1,'data':pulse}]}}
   script='<script>window.'+('__NEXT_BOOTSTRAP__' if path=='/legacy' else '__PULSE__')+'='+json.dumps(boot)+'</script>'
   s=s.replace('<!--PULSE_BOOT-->',script) if path=='/pulse' else s.replace('</head>',script+'</head>')
   return self.send(s.replace('__USER_DISPLAY__','Pessoa Teste').replace('__CSRF_INPUT__','test'))
  if path in ['/api/enterprise.php','/api/pulse-deck.php']:return self.send('{}','application/json')
  if path=='/api/pulse.php':return self.send(json.dumps({'registry':{'active':'w1','spaces':[]}}),'application/json')
  if path in ['/login.php','/register.php']:
   s=(C/'resources/auth-layout.php').read_text();s=re.sub(r'<\?php.*?\?>','',s,flags=re.S);s=re.sub(r'<\?=.*?\?>','Nolvya One',s,flags=re.S);return self.send(s)
  for root in [B/'public']:
   if not (path.startswith('/assets/') or path in ['/app-preview.html','/service-worker.js','/manifest.webmanifest']):continue
   f=(root/path.lstrip('/')).resolve()
   if f.is_relative_to(root.resolve()) and f.is_file():
    import mimetypes
    return self.send(f.read_bytes(),mimetypes.guess_type(str(f))[0] or 'application/octet-stream')
  self.send_error(404)
 def do_POST(self):
  n=int(self.headers.get('Content-Length',0));self.rfile.read(n)
  self.send(json.dumps({'ok':True,'version':2,'shareVersions':{}}),'application/json')
 def log_message(self,*a):pass
import os
ThreadingHTTPServer(('127.0.0.1',int(os.environ.get('NOLVYA_TEST_PORT','8765'))),Handler).serve_forever()
