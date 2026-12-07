import ftplib, hashlib, io, json, os, ssl
from pathlib import Path
root = Path('release/package')
files = sorted(p for folder in ('app','public','resources','scripts') for p in (root/folder).rglob('*') if p.is_file())
# Upload immutable engine assets before changing its stable entry point.
docs = root/'public/tools/wordcraft'
files.sort(key=lambda p: (p == docs/'index.html', str(p)))
assert files and (root/'public/index.php').is_file() and (root/'resources/app-shell.html').is_file(), 'Pacote incompleto'
remote = os.environ['FTP_REMOTE_ROOT']
assert remote.startswith('/') and '..' not in remote.split('/'), 'Destino invalido'
ftp = ftplib.FTP_TLS(context=ssl.create_default_context(),timeout=90)
ftp.connect(os.environ['FTP_SERVER'],21)
ftp.login(os.environ['FTP_USERNAME'],os.environ['FTP_PASSWORD'])
ftp.prot_p()
ftp.set_pasv(True)
ftp.cwd(remote)
base = ftp.pwd()
for directory in ('app','public','resources'):
    ftp.cwd(base)
    ftp.cwd(directory)
ftp.cwd(base)
def env_digest():
    h = hashlib.sha256()
    ftp.retrbinary('RETR .env',h.update)
    return h.digest()
before = env_digest()
# Keep the fingerprint list outside the public document root. Invalidate it
# before replacing files so an interrupted upload always gets a full repair.
manifest = 'nolvya-deploy-sha256-v1.json'
listing = set(Path(name).name for name in ftp.nlst())
previous = {}
if manifest in listing:
    raw = io.BytesIO()
    ftp.retrbinary('RETR ' + manifest, raw.write)
    try:
        previous = json.loads(raw.getvalue())
    except (ValueError, UnicodeError):
        previous = {}
    if not isinstance(previous, dict):
        previous = {}
fingerprints = {}
changed = []
for p in files:
    rel = p.relative_to(root).as_posix()
    with p.open('rb') as stream:
        fingerprints[rel] = hashlib.file_digest(stream, 'sha256').hexdigest()
    if fingerprints[rel] != previous.get(rel):
        changed.append(p)

if manifest in listing and fingerprints != previous:
    ftp.delete(manifest)

known_dirs = {''}
current_dir = None
for p in changed:
    rel = p.relative_to(root)
    assert '.env' not in rel.parts and not p.name.startswith('.env')
    directory = rel.parent.as_posix()
    if current_dir != directory:
        prefix = ''
        for component in rel.parts[:-1]:
            prefix = (prefix + '/' + component).lstrip('/')
            if prefix not in known_dirs:
                try: ftp.mkd(base.rstrip('/') + '/' + prefix)
                except ftplib.error_perm as e:
                    if not str(e).startswith('550'): raise
                known_dirs.add(prefix)
        ftp.cwd(base.rstrip('/') + '/' + directory)
        current_dir = directory
    tmp = p.name + '.nolvya-upload-' + os.environ['GITHUB_RUN_ID']
    with p.open('rb') as f: ftp.storbinary('STOR ' + tmp, f)
    try: ftp.rename(tmp,p.name)
    except ftplib.error_perm:
        try: ftp.delete(tmp)
        except ftplib.all_errors: pass
        raise
ftp.cwd(base)
assert env_digest() == before, '.env alterado'
# Verify the private executable bytes on the destination, not via a public URL.
for binary in sorted((root / 'app/deck-beta').glob('*.exe')):
    rel = binary.relative_to(root).as_posix()
    actual = hashlib.sha256()
    ftp.retrbinary('RETR ' + rel, actual.update)
    assert actual.hexdigest() == fingerprints[rel], f'Arquivo Companion diferente do pacote aprovado: {binary.name}'

if fingerprints != previous:
    tmp_manifest = manifest + '.next'
    ftp.storbinary('STOR ' + tmp_manifest, io.BytesIO(json.dumps(fingerprints, sort_keys=True).encode()))
    ftp.rename(tmp_manifest, manifest)
ftp.quit()
print(f'Publicados {len(changed)} de {len(files)} arquivos sem SQL, sem exclusoes e preservando .env.')
