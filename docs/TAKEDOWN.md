# Retiro de emisoras (bloqueos) y solicitudes de titulares

ONDA es un directorio de emisoras de terceros. Para atender reclamos de propiedad intelectual con rapidez,
el administrador puede retirar una emisora del catálogo en segundos, sin desplegar código.

## Cómo funciona

- **Reglas** (`BlockedStations`): por id de catálogo (`stationId`), por URL de transmisión (`streamUrl`,
  comparada sin esquema: `http`/`https` de la misma transmisión coinciden) o por sitio web (`homepage`,
  sin esquema, `www.` ni barra final). Al bloquear por `stationId` también se bloquea su transmisión principal,
  para ocultar copias duplicadas de la misma emisión.
- **Catálogo**: las emisoras que coinciden quedan con `IsBlocked = 1` e `IsActive = 0`. La sincronización con
  Radio Browser nunca las reactiva; las nuevas que coincidan se guardan ya ocultas.
- **Consultas**: desaparecen de búsquedas, mapa, radar, destacadas, facetas, variantes y fuentes alternativas,
  también en modo live. La caché HTTP (etiqueta `catalog`) y la caché en memoria se vacían al instante.
- **Bibliotecas**: `GET /api/v1/stations/lookup` devuelve `removed` con los ids retirados. La app 0.7.6+ los quita
  de favoritas, colecciones e historial, detiene el reproductor si sonaba y muestra un aviso una vez.
  `GET /api/v1/stations/{id}` responde 410 si está retirada. Las versiones anteriores ignoran `removed`:
  dejan de recibir datos frescos de la emisora, pero la conservan guardada.
- **Desbloquear** restaura las emisoras que ya no coinciden con ninguna regla; la siguiente sincronización
  completa vuelve a ocultar las que la fuente ya no publique.

## Solicitudes de titulares

- En la app: reproductor → «Reportar un problema» → «Soy titular de la emisora y solicito su retiro»
  (`owner_takedown`). Se guarda como reporte prioritario (`IsPriority = 1`) y la app muestra el correo de contacto
  para acreditar la titularidad. No se pide correo dentro de la app (no cambia la sección Seguridad de los datos).
- Por correo: el procedimiento público está en `https://onda.lunalav.pe/terminos.html`.
- Revisión: `GET /api/v1/admin/reports?priority=true`.

## Administración

Requiere la variable `Admin__ApiKey` en el contenedor de la API (32 caracteres o más, nunca en el repositorio).
Sin ella, todas las rutas `/api/v1/admin/*` responden 404. Cada llamada envía la cabecera `X-Admin-Key`.
Límite: 30 solicitudes por minuto e IP.

```bash
# Retirar por id de catálogo (también retira su transmisión principal)
curl -X POST https://onda-api.lunalav.pe/api/v1/admin/blocked-stations \
  -H "X-Admin-Key: $ONDA_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{"stationId":"00000000-0000-0000-0000-000000000000","reason":"Solicitud del titular 2026-11-19"}'

# Retirar por sitio web o por transmisión
curl -X POST https://onda-api.lunalav.pe/api/v1/admin/blocked-stations \
  -H "X-Admin-Key: $ONDA_ADMIN_KEY" -H "Content-Type: application/json" \
  -d '{"homepage":"https://radio-ejemplo.pe","reason":"Reclamo de derechos"}'

# Listar reglas, revisar solicitudes prioritarias y deshacer un bloqueo
curl -H "X-Admin-Key: $ONDA_ADMIN_KEY" https://onda-api.lunalav.pe/api/v1/admin/blocked-stations
curl -H "X-Admin-Key: $ONDA_ADMIN_KEY" "https://onda-api.lunalav.pe/api/v1/admin/reports?priority=true"
curl -X DELETE -H "X-Admin-Key: $ONDA_ADMIN_KEY" https://onda-api.lunalav.pe/api/v1/admin/blocked-stations/1
```

La respuesta de un bloqueo incluye `affectedStations`: revisa que el número sea el esperado. Un sitio web
genérico (por ejemplo una página de Facebook compartida) podría ocultar más emisoras de las previstas;
en ese caso deshaz el bloqueo y usa `stationId` o `streamUrl`.

## Respuestas posibles

| Código | Significado |
|---|---|
| 201 | Bloqueo creado (`rule`, `affectedStations`). |
| 400 | Falta motivo, objetivo o la URL no es válida. |
| 401 | Cabecera `X-Admin-Key` ausente o incorrecta. |
| 404 | Administración desactivada (sin clave) o regla inexistente al desbloquear. |
| 409 | Ya existe una regla idéntica. |
