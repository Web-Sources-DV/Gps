# SVS · Piloto de despacho

La web de GitHub Pages sigue sirviendo docs/. El piloto se compila desde src/. Sin configuración de Firebase se conserva la cotización y WhatsApp.

## Sitios publicados

La aplicación para motorizados se compila y publica por separado desde Web-Sources-DV/SVS-Motorizados en https://svs-motorizados.web.app/. El cotizador y el panel administrativo usan el sitio svs-envios-76006. Las aplicaciones comparten Firebase Authentication y las colecciones staff, jobs y details de Firestore. Ninguna depende del servidor de la otra. Mantener la tarifa sincronizada al cambiar pricing.ts.

- Proyecto svs-envios-76006, base predeterminada en us-east1.
- Clientes en https://svs-envios-76006.web.app/
- Administración en https://svs-envios-76006.web.app/?equipo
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

Usa la dirección local de Vite para el cliente y añade ?equipo para administración. Prueba cada perfil en una sesión distinta. Las cuentas de emulación son temporales. Nunca uses datos reales en emuladores. Los enlaces a mapas, WhatsApp y los servicios externos de rutas y geocodificación siguen siendo reales.

## Preparación de un piloto en Firebase

1. Mantener el plan Spark. Registrar una aplicación web en el proyecto elegido. Crear Firestore en modo nativo y habilitar en Authentication los proveedores Anónimo y Correo electrónico/contraseña.
2. Revisar y desplegar firestore.rules antes de introducir datos. Usar un proyecto dedicado para no reemplazar las reglas de otra aplicación.
3. En .env.local, definir VITE_FIREBASE_CONFIG con el objeto JSON de configuración web. No usar claves privadas ni cuentas de servicio. Desactivar VITE_EMULATORS, compilar con npm run build -- --outDir dist-live y desplegar dist-live en Firebase Hosting.
4. Para una instalación nueva, registrar la cuenta del administrador en el portal de motorizados. Verificar el UID personalmente en Authentication y cambiar únicamente ese documento staff/{uid} a role igual a admin mediante la consola. Los navegadores no pueden conceder este rol.
5. Los motorizados solicitan acceso. Comparar el código con cada persona por un canal conocido antes de habilitarla. El correo declarado por sí solo no comprueba identidad.
6. Comprobar permisos con usuarios independientes antes de aceptar clientes. Definir acceso, conservación y eliminación de datos, controlar cuotas y limitar abuso antes de abrir el servicio al público.

## Funcionamiento y límites

Cada solicitud crea jobs/{id} y details/{id} en una escritura atómica. Las direcciones y contactos quedan en details. El equipo autorizado ve distancia, cantidad de puntos y valor estimado en la lista de pendientes. Solo un motorizado puede aceptar cada carrera. El administrador también puede asignar y liberar antes de la salida. Se muestran las últimas 100 solicitudes al administrador. El cliente conserva el historial en su navegador mediante autenticación anónima. Al borrar el almacenamiento del navegador pierde el acceso.

La distancia se calcula en el navegador. Los importes son orientativos y deben confirmarse antes de cobrar. Los cambios se reciben mientras la aplicación está abierta. WhatsApp es una vía independiente y no sincroniza conversaciones. Esta versión no incluye notificaciones con la aplicación cerrada, seguimiento GPS continuo ni cobros electrónicos.
