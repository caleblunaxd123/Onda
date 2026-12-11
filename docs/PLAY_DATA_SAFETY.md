# Seguridad de los datos (Play Console) — ONDA 0.7.6

Respuestas declaradas en Play Console el 2026-11-16 y revisadas contra el código de 0.7.6.
No cambian con esta versión: el reporte de titulares no pide correo ni datos nuevos.

## Revisión del código

- Dependencias móviles (`apps/mobile/package.json`): Expo, React Native, MapLibre, React Query, Zustand y
  AsyncStorage. **Sin** SDK de anuncios, analítica, informes de fallos (Crashlytics, Sentry…) ni inicio de sesión.
- Permisos Android: internet, estado de red/Wi-Fi, servicio en primer plano de reproducción, wake lock,
  vibración y ajustes de audio. Ubicación, micrófono, almacenamiento general, superposición y biometría están
  bloqueados en `app.json`.
- Tráfico hacia ONDA (`onda-api.lunalav.pe`): consultas del catálogo (país, género, texto de búsqueda, ids de la
  biblioteca para refrescarla), emisora activa para la canción actual y reportes.
- Tráfico hacia terceros por la propia conexión: emisoras (audio y logotipos), OpenFreeMap y NASA GIBS (mapa),
  Cloudflare (sitio y API).
- Biblioteca, historial, búsquedas, país, géneros y tema: solo en el dispositivo (AsyncStorage). El respaldo
  JSON lo guarda el usuario donde quiera; no se sube.

## Respuestas del formulario

| Pregunta | Respuesta |
|---|---|
| ¿Recoge o comparte datos de los tipos requeridos? | Sí |
| ¿Datos cifrados en tránsito? | Sí (HTTPS) |
| Creación de cuentas | La app no permite crear cuentas; tampoco iniciar sesión con cuentas externas |
| Eliminación de datos | Sí, a petición: `https://onda.lunalav.pe/privacidad.html` |
| Actividad en apps → Otro contenido generado por el usuario | Recogido, no compartido, no temporal, opcional, funcionalidad de la app (comentario del reporte) |
| Información y rendimiento de la app → Diagnósticos | Recogido, no compartido, no temporal, opcional, funcionalidad de la app (versión, plataforma y URL de la transmisión del reporte) |
| Ubicación, información personal, contactos, identificadores, compras… | No |
| Anuncios / ID de publicidad | No |

La consulta de búsqueda y la dirección IP que llegan al servidor no se guardan como perfil ni se asocian al
usuario; se tratan como datos técnicos necesarios para responder (explicado en la política de privacidad).

## Cuándo hay que actualizar el formulario

- Al añadir anuncios: identificador de publicidad, datos de dispositivo compartidos con el proveedor y la
  declaración de anuncios; también la política de privacidad, antes de publicar esa versión.
- Si el reporte de titulares llegara a pedir un correo: declarar «Dirección de correo electrónico» (opcional).
- Si se añade un SDK de informes de fallos o analítica.
