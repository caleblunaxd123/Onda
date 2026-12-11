# Publicar la web SEO de ONDA (rama `feat/web-seo-landing`)

Solo web estática: no cambia la API, SQL, Compose, Caddy ni el APK. Se ejecuta en el VPS como root.
El build corre en un contenedor Node desechable (no instala nada en el host).

## 1. Build

```bash
set -euo pipefail
rm -rf /tmp/onda-seo && git clone --depth 1 -b feat/web-seo-landing https://github.com/caleblunaxd123/Onda.git /tmp/onda-seo
docker run --rm -v /tmp/onda-seo:/src -w /src/apps/mobile \
  -e EXPO_NO_DOTENV=1 -e APP_VARIANT=preview -e EXPO_PUBLIC_API_URL= \
  node:24 sh -c 'npm ci --no-audit --no-fund && npm run export:web -- --clear'
D=/tmp/onda-seo/apps/mobile/dist
grep -c 'id="seo-landing"' $D/index.html; grep -c data-goatcounter $D/index.html; ls $D/radios | wc -l   # 1, ≥1, 18
```

`EXPO_PUBLIC_API_URL` debe quedar vacío: la web usa `/api/v1/` del mismo origen.

## 2. Copia de seguridad (rollback)

```bash
TS=$(date +%Y%m%d-%H%M%S); B=/opt/onda/releases/web-seo-$TS; mkdir -p $B
tar -C /opt/onda --exclude=public/downloads -czf $B/public-before.tgz public
(cd $D && find . -type f ! -name metadata.json | sed 's#^\./##' | while read -r f; do [ -e "/opt/onda/public/$f" ] || echo "$f"; done) > $B/new-files.txt
echo "Rollback en $B"; wc -l < $B/new-files.txt
```

## 3. Publicar (assets primero, `index.html` al final y atómico)

```bash
rsync -rt --chmod=D755,F644 --ignore-existing $D/_expo/ /opt/onda/public/_expo/
rsync -rt --chmod=D755,F644 --exclude=/index.html --exclude=/metadata.json --exclude=/_expo/ $D/ /opt/onda/public/
install -m 0644 $D/index.html /opt/onda/public/.index.html.new && mv -f /opt/onda/public/.index.html.new /opt/onda/public/index.html
```

Se conservan los bundles JS anteriores y `downloads/`. No hace falta reiniciar la API (monta `public/` en solo lectura).

## Rollback (un comando)

```bash
tar -C /opt/onda -xzf $B/public-before.tgz && (cd /opt/onda/public && xargs -r -d '\n' rm -f < $B/new-files.txt)
```

Restaura los archivos que existían y borra solo los que esta publicación añadió.

## Verificación

```bash
curl -s https://onda.lunalav.pe/ | grep -E '<html lang="es"|og:image|rel="canonical"|seo-landing' | head
for p in /radios.html /radios/peru.html /radios/salsa.html /sitemap.xml /robots.txt /manifest.json /og/onda-og.png /icons/icon-512.png; do
  printf '%-22s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code} %{content_type}' https://onda.lunalav.pe$p)"; done
curl -s -o /dev/null -w '%{http_code}\n' https://onda.lunalav.pe/radio/320f8ba3-2d7b-422c-af88-09b0b526eca5   # 200 (SPA)
```

Después: abrir la web en el navegador, tocar «Escuchar» en una emisora y enviar `https://onda.lunalav.pe/sitemap.xml`
en Google Search Console.
