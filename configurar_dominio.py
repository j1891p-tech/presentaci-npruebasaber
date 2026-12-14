"""Deja el sitio listo para el dominio propio.

Uso (desde esta carpeta):  python configurar_dominio.py www.midominio.co

Agrega en cada página la URL canónica, og:url y og:image, y crea
sitemap.xml, robots.txt y CNAME (para GitHub Pages). Se puede volver a
ejecutar si cambia el dominio.
"""
import os, re, sys, json, datetime

if len(sys.argv) != 2:
    sys.exit('Uso: python configurar_dominio.py www.midominio.co')
dom = sys.argv[1].strip().replace('https://', '').replace('http://', '').strip('/')
base = 'https://' + dom
raiz = os.path.dirname(os.path.abspath(__file__))
hoy = datetime.date.today().isoformat()
urls = []

for carpeta, _, archivos in os.walk(raiz):
    if 'index.html' not in archivos:
        continue
    ruta = os.path.join(carpeta, 'index.html')
    rel = os.path.relpath(carpeta, raiz).replace(os.sep, '/')
    url = base + '/' + ('' if rel == '.' else rel + '/')
    urls.append(url)
    s = open(ruta, encoding='utf-8').read()
    s = re.sub(r'<!--SEO-DOMINIO-->.*?<!--/SEO-DOMINIO-->', '<!--SEO-DOMINIO-->', s, flags=re.S)
    bloque = (f'<!--SEO-DOMINIO--><link rel="canonical" href="{url}">'
              f'<meta property="og:url" content="{url}">'
              f'<meta property="og:image" content="{base}/img/compartir.jpg">')
    if rel == '.':
        org = {"@context": "https://schema.org", "@type": "Organization",
               "name": "Proyecto Editorial Ideas · PEI", "url": base + '/',
               "logo": base + '/img/logo.webp', "areaServed": "CO"}
        bloque += f'<script type="application/ld+json">{json.dumps(org, ensure_ascii=False)}</script>'
    s = s.replace('<!--SEO-DOMINIO-->', bloque + '<!--/SEO-DOMINIO-->', 1)
    open(ruta, 'w', encoding='utf-8').write(s)

urls.sort(key=lambda u: (u.count('/'), u))
with open(os.path.join(raiz, 'sitemap.xml'), 'w', encoding='utf-8') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for u in urls:
        f.write(f'  <url><loc>{u}</loc><lastmod>{hoy}</lastmod></url>\n')
    f.write('</urlset>\n')
open(os.path.join(raiz, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {base}/sitemap.xml\n')
open(os.path.join(raiz, 'CNAME'), 'w').write(dom + '\n')
print(f'Listo: {len(urls)} páginas configuradas para {base}')
