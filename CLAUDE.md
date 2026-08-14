# Carrusel de Drive

PWA de un único usuario que inicia sesión con Google, deja elegir una carpeta
de Google Drive y muestra sus imágenes en un carrusel a pantalla completa.
Sin backend: SPA estática que habla directamente con las APIs de Google
desde el navegador, desplegada como sitio estático en Netlify.

## Stack

- Vite + React (JavaScript, sin TypeScript).
- `vite-plugin-pwa` para el manifest y el service worker.
- Autenticación: Google Identity Services (`accounts.google.com/gsi/client`),
  flujo de token client en el navegador — no OAuth con backend, no
  authorization code flow.
- Selección de carpeta: Google Picker API (`apis.google.com/js/api.js`).
- Datos: Drive API v3 vía `fetch` directo (sin SDK de Google), autenticado
  con el token OAuth por cabecera `Authorization: Bearer`.

## Archivos clave

- `src/config.js`: variables de entorno (`VITE_GOOGLE_CLIENT_ID`,
  `VITE_GOOGLE_API_KEY`) y el scope de Drive usado.
- `src/lib/googleClient.js`: carga perezosa de los scripts de Google,
  wrapper del token client (login) y del Picker (selección de carpeta).
- `src/lib/drive.js`: listado de imágenes de una carpeta (`files.list`) y
  descarga de bytes de una imagen como blob URL (`alt=media`).
- `src/components/Carousel.jsx`: carrusel a pantalla completa (swipe,
  flechas, teclado), con precarga/evicción de la imagen actual ± 1 vecina.
- `src/App.jsx`: máquina de estados del flujo
  `signed-out → signed-in → working → ready`.

## Decisiones de diseño a tener en cuenta

- **Scope `drive.readonly` en vez de `drive.file`**: se probó con
  `drive.file` + Picker, pero ese scope no permite luego listar el
  contenido de una carpeta vía `files.list` tras seleccionarla desde el
  Picker (limitación real de la API de Google, no un bug nuestro). Por eso
  se usa el scope más amplio `drive.readonly`. Compensación: el token vive
  solo en memoria (nunca en `localStorage`/cookies) y la app está en modo
  **Testing** en Google Cloud (solo el propio usuario como test user), así
  que no requiere verificación de Google pese a ser un scope sensible.
- **El Picker solo muestra carpetas**: `DocsView` está filtrado con
  `setMimeTypes('application/vnd.google-apps.folder')`, así que al navegar
  dentro de una carpeta con fotos pero sin subcarpetas, el diálogo mostrará
  "No items in this folder" — es esperado. Hay que usar el botón
  **"Select"** del propio diálogo (parte inferior) para elegir la carpeta
  en la que se está, no esperar ver los archivos listados ahí.
- **Sin caché de imágenes en el service worker**: `workbox.globPatterns`
  solo precachea el shell de la app (`js,css,html,svg,png`). Las imágenes
  de Drive se piden en caliente cada sesión, nunca se persisten en caché —
  intencional, tanto por privacidad como por evitar servir fotos
  desactualizadas si el usuario añade/quita imágenes en Drive.
- **La lista de imágenes se carga una sola vez al elegir la carpeta.** Si
  el usuario añade imágenes a la carpeta mientras usa el carrusel, no
  aparecerán hasta que vuelva a elegir la carpeta (requisito explícito del
  usuario, no una limitación técnica).

## Cosas que costó depurar (Google Cloud)

- Un OAuth Client ID recién creado a veces falla con
  `invalid_client` / "The OAuth client was not found" de forma persistente
  hasta borrarlo y crear uno nuevo desde cero — parece un estado roto
  ligado a proyectos nuevos de Google Cloud, no a la configuración de la
  app. Si vuelve a pasar, recrear el cliente suele arreglarlo.
- Tras crear el cliente hay que añadir la propia cuenta de Google como
  **"Test user"** en Google Auth Platform → Audience, o el login falla con
  `access_denied` / "no ha completado el proceso de verificación de
  Google" aunque el Client ID y el origin sean correctos.
- En Windows, editar `.env` con Notepad puede no guardar realmente los
  cambios en el archivo que Vite está leyendo; si un valor sigue siendo el
  placeholder de `.env.example` después de editarlo, sobrescribir el
  archivo directamente desde PowerShell (`Set-Content`) para descartar
  problemas de guardado/encoding.
- Vite solo lee `.env` al arrancar: tras editarlo hay que reiniciar
  `npm run dev`.

## Despliegue

- `netlify.toml` ya configurado (`npm run build`, publica `dist`, SPA
  redirect a `index.html`).
- Variables de entorno (`VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_API_KEY`) se
  añaden también en el panel de Netlify (Site settings → Environment
  variables), no solo en `.env` local.
- Cada nueva URL donde se sirva la app (localhost, preview de Netlify, URL
  final) hay que añadirla a mano en Google Cloud → Credenciales → el
  Client ID → **Authorized JavaScript origins**.
- La API Key está restringida en Google Cloud a "Google Picker API" +
  dominios autorizados (localhost, Netlify). Nota: la API Key solo la usa
  el Picker; las llamadas a Drive API usan el token OAuth, no la Key.

## Próxima fase (planificada, no iniciada)

El usuario quiere evolucionar esto a una versión con una **línea temporal**
que dé acceso a distintas carpetas de Drive según fecha/evento, definida
en una **hoja de cálculo de Google**. Ideas de partida para cuando se
aborde:

- Leer la hoja vía Google Sheets API (scope adicional
  `spreadsheets.readonly`, reutilizando el mismo login).
  Columnas previsibles: fecha inicio, fecha fin, ID o nombre de carpeta de
  Drive, título del evento — pendiente de confirmar con el usuario.
- Nueva vista de timeline que, a partir del evento/fecha elegido, resuelva
  qué carpeta cargar y reutilice el `Carousel.jsx` existente.
- Aclarar con el usuario si la navegación por el timeline es manual
  (elegir evento de una lista) o automática según la fecha actual.
