# Carrusel de Drive

Web app (PWA) que inicia sesión con tu cuenta de Google, te deja elegir una
carpeta de Google Drive y muestra sus imágenes en un carrusel a pantalla
completa (swipe/flechas, orden alfabético por nombre). Pensada para uso
personal: solo tu cuenta de Google podrá usarla.

No hay backend: es una SPA estática que habla directamente con la API de
Google Drive desde el navegador con tu token de acceso, y se despliega en
Netlify como sitio estático.

## 1. Crear las credenciales en Google Cloud

1. Ve a [console.cloud.google.com](https://console.cloud.google.com/) y crea
   un proyecto nuevo (o usa uno existente), p. ej. `carrusel-drive`.
2. **APIs & Services → Library**: busca y habilita:
   - **Google Drive API**
   - **Google Picker API**
3. **APIs & Services → OAuth consent screen**:
   - Tipo de usuario: **External**.
   - Nombre de la app, correo de soporte y de contacto: los tuyos.
   - En **Scopes** añade `.../auth/drive.readonly` (aparece como
     "See and download all your Google Drive files").
   - En **Test users** añade tu propia cuenta de Gmail/Google.
   - Deja el estado en **Testing** (no hace falta publicar ni verificar la
     app porque solo la vas a usar tú; los scopes "sensibles" como
     `drive.readonly` funcionan sin verificación mientras la app esté en
     Testing y tú seas test user).
4. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Tipo: **Web application**.
   - **Authorized JavaScript origins**: añade
     `http://localhost:5173` (para desarrollo local) y la URL que te dé
     Netlify cuando despliegues, p. ej. `https://tu-app.netlify.app`
     (puedes volver a este paso y añadirla después).
   - No hace falta ningún *redirect URI*.
   - Guarda el **Client ID** generado.
5. **APIs & Services → Credentials → Create Credentials → API key**:
   - Guarda la **API key**.
   - Recomendado: edítala y en **API restrictions** limita su uso a
     "Google Picker API"; en **Website restrictions** añade tus dominios
     (`localhost:5173`, tu dominio de Netlify).

## 2. Configurar variables de entorno

Copia `.env.example` a `.env` y rellena los valores del paso anterior:

```bash
cp .env.example .env
```

```
VITE_GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=xxxxxxxx
```

`.env` no se sube al repositorio (está en `.gitignore`).

## 3. Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://localhost:5173`, inicia sesión con tu cuenta de Google (debe
ser la misma que añadiste como test user) y elige una carpeta de Drive.

## 4. Desplegar en Netlify

1. Sube este repositorio a GitHub (ya está hecho si estás leyendo esto desde
   ahí) y conéctalo en Netlify como "Import an existing project".
2. Netlify detectará `netlify.toml` (`npm run build`, publica `dist`).
3. En **Site settings → Environment variables** añade `VITE_GOOGLE_CLIENT_ID`
   y `VITE_GOOGLE_API_KEY` con los mismos valores que en tu `.env`.
4. Despliega. Copia la URL final (p. ej. `https://tu-app.netlify.app`) y
   añádela en Google Cloud Console a **Authorized JavaScript origins** del
   OAuth client (paso 1.4). Sin este paso el login fallará con un error de
   `redirect_uri_mismatch` / origen no autorizado.
5. Desde el móvil, abre esa URL en Chrome/Safari y usa "Añadir a pantalla de
   inicio" para instalarla como PWA.

## Notas

- Las imágenes se cargan bajo demanda (la actual y sus vecinas) y no se
  guarda ningún archivo en el dispositivo salvo la caché temporal del
  navegador durante la sesión.
- La lista de imágenes se carga una única vez al entrar en la carpeta; si
  añades imágenes nuevas mientras usas el carrusel no aparecerán hasta que
  vuelvas a elegir la carpeta.
- El token de acceso de Google dura ~1 hora; si caduca mientras usas la app
  te pedirá volver a iniciar sesión.
