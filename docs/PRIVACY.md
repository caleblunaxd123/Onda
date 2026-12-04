# Privacidad

La política pública vive en `apps/mobile/public/privacidad.html` y se publica como página estática
(sin JavaScript) en `https://onda.lunalav.pe/privacidad.html`. Es la URL declarada en Google Play y la
que abre Ajustes → Privacidad → «Leer la política de privacidad». Responsable y correo de contacto
figuran en la propia página. Cualquier cambio de tráfico o de datos debe actualizar esa página primero.

Resumen de lo que describe (versión del 2026-12-03):

- Modo invitado: favoritos, historial, búsquedas, país y tema permanecen en almacenamiento local.
  Se borran desde Ajustes. No hay cuenta ni sincronización.
- La API procesa filtros de catálogo y la emisora activa (canción actual); servidor y Cloudflare
  generan registros técnicos con IP. Los reportes guardan tipo, mensaje opcional, emisora, versión y plataforma.
- Escuchar conecta directamente al operador de la emisora, que recibe dirección IP y datos de conexión.
- El mapa solicita datos a OpenFreeMap y NASA GIBS. No se solicita ubicación GPS ni micrófono.
- Solo la web (`onda.lunalav.pe`) mide visitas con GoatCounter: páginas, país aproximado, navegador y sistema,
  tamaño de pantalla y enlace de origen
  (UTM `source`/`medium`/`campaign`), anónimo y agregado, sin cookies ni identificadores. Android no lo carga.
- No grabamos ni retransmitimos contenido; logos, nombres y emisiones pertenecen a sus titulares.
- Datos de la edición social anterior: conservados sin exponer; se eliminan a petición por correo.
- Reportes desde el reproductor, incluidas las solicitudes de retiro de titulares (`owner_takedown`, prioritarias);
  no se pide correo en la app. Las emisoras retiradas se quitan de la biblioteca local con un aviso único.
- Términos de uso con aviso de no afiliación y procedimiento de retiro: `apps/mobile/public/terminos.html`
  (`https://onda.lunalav.pe/terminos.html`). Respuestas de Play: [PLAY_DATA_SAFETY](PLAY_DATA_SAFETY.md).
- Publicidad: hoy no hay anuncios. Está previsto incorporarlos más adelante; antes de activarlos hay que
  actualizar la política (proveedor, ID de publicidad), Data safety y la declaración de anuncios de Play.
