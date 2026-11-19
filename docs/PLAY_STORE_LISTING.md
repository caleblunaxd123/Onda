# Ficha y declaraciones de Google Play — borrador 2026-11-16

Texto y respuestas propuestos para Play Console. Revisar antes de enviar: las declaraciones son
responsabilidad del titular de la cuenta y deben reflejar la versión que se sube (0.7.5/code16).

## Datos de la app

- Nombre (30): `ONDA: Radios en vivo` · paquete `app.onda.radio` · idioma predeterminado es-419.
- Tipo: Aplicación · Categoría: Música y audio · Gratuita · Sin compras.
- Contacto: correo publicado en la política. Política: `https://onda.lunalav.pe/privacidad.html`.

## Descripción breve (80)

Radios en vivo de 220 países: descubre, guarda favoritas y escucha sin cuenta.

## Descripción completa

ONDA reúne miles de radios en vivo de todo el mundo en una app sencilla y rápida. Elige tu país,
explora por género o gira el globo terráqueo para descubrir qué suena en otra ciudad.

• Radios de 220 países, con búsqueda por nombre, país y género.
• Globo interactivo y mapa para explorar emisoras por lugar.
• Favoritas y colecciones guardadas en tu dispositivo, con respaldo que puedes exportar e importar.
• Canción actual cuando la emisora la publica, también en la pantalla de bloqueo.
• Reproducción en segundo plano, temporizador de apagado y widget con tus favoritas.
• Sin registro: no necesitas cuenta para escuchar.
• Sin permisos de ubicación ni micrófono.

El audio llega directamente desde cada emisora; ONDA no graba ni retransmite. El catálogo procede de
Radio Browser, una base de datos comunitaria. Nombres, logotipos y emisiones pertenecen a sus titulares.
La disponibilidad de cada radio depende de su operador.

## Seguridad de los datos (Data safety)

- ¿Recopila o comparte datos? **Sí, recopila** (los reportes y las consultas llegan al servidor de ONDA).
- Cifrado en tránsito: **Sí** (HTTPS). Solicitud de eliminación: **Sí**, por correo.
- Tipos declarados:
  - *Actividad en la app → Otro contenido generado por el usuario*: mensaje opcional del reporte de
    problemas. Recopilado, no compartido, opcional, finalidad: funcionamiento de la app.
  - *Información y rendimiento de la app → Diagnóstico*: versión y plataforma adjuntas al reporte.
    Recopilado, no compartido, finalidad: funcionamiento de la app.
- No se declara ubicación (el país se deduce de zona horaria/idioma en el dispositivo), ni identificadores
  de dispositivo o publicidad, ni datos de cuenta.
- La IP que reciben emisoras, mapas y Cloudflare por la propia conexión se explica en la política;
  el formulario de Google excluye las transferencias necesarias para prestar el servicio que no se
  conservan como perfil. Revisar esta lectura al completar el formulario.
- **Al añadir anuncios** habrá que declarar ID de publicidad/dispositivo y compartición con el proveedor.

## Otras declaraciones

- Anuncios: **No** (cambiar a Sí en la versión que los incorpore).
- Acceso a la app: todas las funciones disponibles sin credenciales.
- Público objetivo: 13 años o más; no dirigida a niños.
- Clasificación de contenido: app de música/audio sin contenido propio; las emisoras son contenido
  de terceros en directo no moderado por ONDA (indicarlo si el cuestionario lo pregunta).
- Noticias: no es una app de noticias. Salud, finanzas, gobierno: no aplica.
- Servicio en primer plano: reproducción multimedia (`mediaPlayback`); preparar un video corto si lo piden.

## Estado en Play Console — 2026-11-16

Guardado en la consola (borrador, nada enviado a revisión):

- Las 11 declaraciones de «Contenido de la aplicación»: privacidad, anuncios (no), acceso sin credenciales,
  ID de publicidad (no), gobierno/finanzas/salud (no aplica), estado de operador (sí, sin URL de términos),
  clasificación IARC, audiencia 13-15/16-17/18+ y seguridad de los datos.
- Clasificación obtenida: 12+ (ESRB «mayores de 13»). Respuestas: contenido en línea sí; lenguaje
  potencialmente ofensivo sí (leve y moderado, por letras de canciones); violencia, sexualidad, drogas,
  lenguaje discriminatorio o sexual, compras y ubicación compartida no.
- Seguridad de los datos: cifrado en tránsito, sin cuentas, eliminación a petición (URL de la política);
  «Diagnósticos» y «Otro contenido generado por el usuario» recogidos, opcionales, no compartidos,
  finalidad funcionalidad de la app.
- Categoría Música y audio; contacto y sitio `https://onda.lunalav.pe`; nombre y descripciones de la ficha.

## Recursos gráficos

Generados en `docs/store/` y **subidos a la ficha** (guardada): `icon-512.png`, `feature-1024x500.png` y
cuatro `telefono-*.png` de 1350×2400. Desde el 2026-11-19 las capturas **no muestran logotipos de emisoras**
(riesgo de reclamo de marca): globo, géneros, Legal y contacto y Ajustes, capturadas de la web 0.7.6 a
1080×2400 con `.tools/store-shots-076.py`. Las anteriores (inicio y reproductor con logos) se retiraron. Icono y gráfico de funciones se declararon como creados o editados
con IA por decisión del propietario. Las capturas originales (1080×2400) no cumplen la proporción 9:16 que
exige Play; por eso llevan un margen lateral del color de fondo.

Prueba cerrada (canal Alpha): 178 países y versión `16 (0.7.5)` guardada con el AAB (Play lo aceptó:
API 24+, SDK objetivo 36, tres ABI, descarga estimada 34,6 MB) y notas en es-419. Avisos de Play: sin
testers todavía y sin archivo de desofuscación (no bloquea). Lista «Testers ONDA» con 8 correos asignada
al canal. Los 16 cambios se **enviaron a revisión** el 2026-11-17 (Play indica que suele tardar hasta
7 días). Tras la aprobación, el enlace de testers es `https://play.google.com/apps/testing/app.onda.radio`.
Google la aprobó y se publicó en Alpha el 2026-11-17 (canal Activo): enlaces de testers activos
(web `https://play.google.com/apps/testing/app.onda.radio`, Android
`https://play.google.com/store/apps/details?id=app.onda.radio`). Faltan al menos 4 testers para el mínimo de 12. Proceden de 0.7.0–0.7.3 en emulador y muestran logotipos de emisoras de
terceros: conviene rehacerlas en 0.7.5 con un teléfono real antes de producción.
