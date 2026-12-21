#!/usr/bin/env python3
"""Construye la app instalable a partir de la guía (index.html del proyecto JAPÓN).

Uso:  JAPON_PASS='la contraseña' python3 tools/build.py ruta/a/guia.html
Escribe en la raíz del repo: index.html (pantalla de contraseña), guide.bin (guía cifrada) y sw.js.
La guía nunca se guarda sin cifrar en el repo.
"""
import gzip, hashlib, os, re, sys
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

ITER = 600_000
ROOT = Path(__file__).resolve().parent.parent
TOOLS = ROOT / 'tools'

HEAD_TAGS = '''<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/favicon-64.png" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Japón">
<meta name="apple-mobile-web-app-status-bar-style" content="default">'''


def main():
    src = Path(sys.argv[1]).read_text(encoding='utf-8')
    password = os.environ.get('JAPON_PASS')
    if not password:
        sys.exit('Falta JAPON_PASS')

    # 1. Preparar la guía: etiquetas de app + script de instalación/sin conexión
    html = re.sub(r'\s*<meta name="claude:[^"]*"[^>]*>', '', src)
    assert html.count('</head>') == 1 and html.count('</body>') == 1
    html = html.replace('</head>', HEAD_TAGS + '\n</head>', 1)
    inject = (TOOLS / 'pwa-inject.js').read_text(encoding='utf-8')
    html = html.replace('</body>', '<script>\n' + inject + '\n</script>\n</body>', 1)

    # 2. Comprimir y cifrar (PBKDF2-SHA256 + AES-256-GCM)
    salt, iv = os.urandom(16), os.urandom(12)
    key = PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(password.encode())
    ct = AESGCM(key).encrypt(iv, gzip.compress(html.encode('utf-8'), 9, mtime=0), None)
    blob = b'JP1' + salt + iv + ct
    (ROOT / 'guide.bin').write_bytes(blob)

    # 3. Pantalla de entrada
    loader = (TOOLS / 'loader.template.html').read_text(encoding='utf-8')
    loader = loader.replace('__HEAD_TAGS__', HEAD_TAGS).replace('__ITER__', str(ITER))
    (ROOT / 'index.html').write_text(loader, encoding='utf-8')

    # 4. Service worker con versión nueva (fuerza la actualización en los móviles)
    h = hashlib.sha256()
    for p in ['guide.bin', 'index.html', 'manifest.webmanifest', 'tools/pwa-inject.js', 'tools/sw.template.js']:
        h.update((ROOT / p).read_bytes())
    for p in sorted((ROOT / 'icons').glob('*.png')):
        h.update(p.read_bytes())
    th = hashlib.sha256()
    for p in sorted((ROOT / 'tiles').glob('*.json')):
        th.update(p.read_bytes())
    sw = (TOOLS / 'sw.template.js').read_text(encoding='utf-8')
    sw = sw.replace('__VERSION__', h.hexdigest()[:12]).replace('__TILES_VERSION__', th.hexdigest()[:12])
    (ROOT / 'sw.js').write_text(sw, encoding='utf-8')
    print('OK · guide.bin', len(blob), 'bytes · versión', h.hexdigest()[:12])


if __name__ == '__main__':
    main()
