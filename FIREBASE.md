# SVS · Piloto de despacho

GitHub Pages sirve docs en https://web-sources-dv.github.io/Gps/. Configura VITE_FIREBASE_CONFIG, VITE_ADMIN_URL=https://web-sources-dv.github.io/Admin/ y VITE_EMULATORS=false antes de ejecutar `npm run build:pages`. Publica docs junto al código. El historial anónimo queda asociado al origen donde se creó. Configura ADMIN_ORIGIN=https://web-sources-dv.github.io en el worker actualizado para admitir los avisos de ambos paneles de Pages. El piloto se compila desde src/. Sin configurar Firebase solo funciona la cotización.

## Sitios publicados

La aplicación para motorizados se compila y publica por separado desde Web-Sources-DV/SVS-Motorizados en https://svs-motorizados.web.app/. El panel administrativo se compila por separado desde Web-Sources-DV/Admin. Las aplicaciones comparten Firebase Authentication y las colecciones staff, jobs y details de Firestore. Ninguna depende del servidor de la otra. Mantener la tarifa sincronizada al cambiar pricing.ts.

- Proyecto svs-envios-76006, base predeterminada en us-east1.
- Clientes en https://svs-envios-76006.web.app/
- Administración en Web-Sources-DV/Admin. Publicar el panel y configurar ADMIN_ORIGIN en el worker antes de migrar clientes. Definir VITE_ADMIN_URL en .env.production.local con la URL verificada del panel para redirigir ?equipo y #equipo.
- Para el primer acceso del administrador usa Crear o recuperar contraseña y el correo del propietario. La cuenta ya existe.
- La configuración web está en .env.production.local, fuera del repositorio. En un equipo nuevo se obtiene desde Configuración del proyecto, Tus apps, SVS Envíos Web. Guardar VITE_FIREBASE_CONFIG como JSON en una línea y VITE_EMULATORS=false.
- Para publicar cambios se ejecuta npm run lint, npm run build -- --outDir dist-live y firebase deploy --only hosting --project svs-envios-76006. El directorio dist está reservado para la demo local.
- Para cambiar las reglas, ejecutar las pruebas con el emulador antes de firebase deploy --only firestore:rules --project svs-envios-76006.

## Desarrollo local con datos ficticios

Desde la raíz, instala Node 24, npm, Java 25 y Firebase CLI 16. Ejecuta npm ci. En una terminal inicia los emuladores con este comando.

    firebase emulators:start --only auth,firestore --project demo-svs

En otra terminal PowerShell ejecuta las pruebas y el servidor.

    node tests/firestore.cjs
    $env:VITE_EMULATORS="true"
    npm run dev -- --host 127.0.0.1

Inicia Admin por separado con VITE_EMULATORS=true npm run dev en el puerto 5182. En modo demo ?equipo redirige allí. Prueba cada perfil en una sesión distinta. Las cuentas de emulación son temporales. Nunca uses datos reales en emuladores. Los enlaces a mapas y los servicios externos de rutas y geocodificación siguen siendo reales.

## Preparación de un piloto en Firebase

1. Mantener el plan Spark. Registrar una aplicación web en el proyecto elegido. Crear Firestore en modo nativo y habilitar en Authentication los proveedores Anónimo y Correo electrónico/contraseña.
2. Revisar y desplegar firestore.rules antes de introducir datos. Usar un proyecto dedicado para no reemplazar las reglas de otra aplicación.
3. En .env.local, definir VITE_FIREBASE_CONFIG con el objeto JSON de configuración web. No usar claves privadas ni cuentas de servicio. Desactivar VITE_EMULATORS, compilar con npm run build -- --outDir dist-live y desplegar dist-live en Firebase Hosting.
4. Para una instalación nueva, registrar la cuenta del administrador en el portal de motorizados. Verificar el UID personalmente en Authentication y cambiar únicamente ese documento staff/{uid} a role igual a admin mediante la consola. Los navegadores no pueden conceder este rol.
5. Los motorizados solicitan acceso. Comparar el código con cada persona por un canal conocido antes de habilitarla. El correo declarado por sí solo no comprueba identidad.
6. Comprobar permisos con usuarios independientes antes de aceptar clientes. Definir acceso, conservación y eliminación de datos, controlar cuotas y limitar abuso antes de abrir el servicio al público.

## Funcionamiento y límites

Cada solicitud crea jobs/{id} y details/{id} en una escritura atómica. Las direcciones y contactos quedan en details. El equipo autorizado ve distancia, cantidad de puntos y valor estimado en la lista de pendientes. Solo un motorizado puede aceptar cada carrera. El administrador puede reasignar antes de la salida. Se muestran las últimas 100 solicitudes al administrador. El cliente conserva el historial en su navegador mediante autenticación anónima. Al borrar el almacenamiento del navegador pierde el acceso.

La distancia se calcula en el navegador. Los importes son orientativos y deben confirmarse antes de cobrar. Los cambios se reciben mientras la aplicación está abierta. Esta versión no incluye notificaciones con la aplicación cerrada, seguimiento GPS continuo ni cobros electrónicos.

## Turnos

El documento dispatch/rotation guarda order (identificadores activos por registro), pos (siguiente índice) y last (último pedido). La transacción del cliente registra jobs y details y avanza el turno. Las reglas comprueban que sea el siguiente motorizado y que el pedido exista en la misma operación. El documento de turnos no contiene teléfonos, correos ni direcciones. Las sesiones anónimas pueden leer los identificadores para participar en la transacción.

El estado offered reserva el pedido para un solo motorizado. La aceptación cambia a assigned. La rotación no se reinicia a medianoche. Cancelar o reasignar no vuelve a mover la lista. Si no hay motorizados habilitados, no se guarda el pedido. La rotación incluye a los habilitados aunque estén ocupados o desconectados. Para retirarlos temporalmente de la lista se usa Desactivar en Administración. Reasignar las carreras abiertas antes de desactivar. Gestionar siempre las altas y bajas en la aplicación para mantener sincronizados roles y turnos.

Para un proyecto nuevo, inicializar una sola vez dispatch/rotation con order igual a una lista vacía, pos igual a cero y last como cadena vacía antes de habilitar al primer motorizado. No sobrescribir la rotación existente. Ejecutar node tests/firestore.cjs solo con un emulador aislado.

## Seguimiento durante la carrera

Publicar de forma coordinada las reglas y las dos aplicaciones, sin recorridos en curso y pidiendo a los motorizados actualizar la app. Las versiones antiguas no envían GPS. El motorizado inicia el recorrido y debe mantener la app visible con ubicación precisa. En la web, bloquear el teléfono o cambiar de aplicación puede suspender las lecturas.

Cada carrera en recorrido conserva una sola posición en locations/{id}. La app intenta actualizarla cada 12 segundos (unas 300 escrituras por hora de recorrido, más las confirmaciones). Revisar las cuotas de Firestore antes de ampliar el piloto. El cliente de esa carrera y el motorizado asignado pueden leerla. El cierre o la cancelación borra el documento en la misma transacción. Si una carrera queda abierta, la posición anterior permanece almacenada y el mapa oculta el marcador tras 30 segundos.

El radio de 75 m y la precisión máxima de 40 m se validan en el portal de motorizados y en firestore.rules. La distancia se aproxima para Panamá. El GPS del navegador puede falsificarse. Para probar, usar los emuladores y ubicaciones simuladas en el navegador, con un cliente y un motorizado en sesiones separadas. Verificar bloqueo a 150 m, confirmación a 30 m, pérdida de señal, cancelación y cierre con dos y tres puntos.
