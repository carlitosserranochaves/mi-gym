# Mi gym

App web para seguir la rutina del gimnasio desde el celular: series, cronómetro de descanso, pesos y avances.

- `datos.js`: ejercicios y rutina de los seis días. Es el archivo que se edita para cambiar la rutina de fábrica.
- `ayuda.js`: respuestas de la pantalla Ayuda.
- `app.js`, `estilos.css`, `index.html`: la app.
- `nube.js` y `google/copia.gs`: copia automática en una hoja de Google de quien usa la app. El enlace del script es privado y nunca va en este repositorio.
- `dibujos/`: ilustraciones de los ejercicios (Everkinetic, CC BY-SA 4.0).
- `sw.js`: permite abrirla sin internet. Al publicar cualquier cambio hay que subir el número de `CACHE`.

- `android/`: el APK (la misma app más la notificación del descanso). Se arma con `android/construir.sh`.
- `mi-gym.apk`: la última versión para instalar en Android.

La versión web no necesita instalación ni compilación. El historial y el perfil se guardan solo en el navegador de cada celular, nunca en este repositorio.

Las fuentes Barlow y Barlow Condensed tienen licencia SIL Open Font License (ver `fuentes/LICENSE.txt`).
