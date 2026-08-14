// Thin wrappers around Google Identity Services (auth) and the Google
// Picker API (folder selection). Both are loaded lazily from Google's CDN
// on first use, since they only work in the browser.

let gisPromise
export function loadGisScript() {
  if (gisPromise) return gisPromise
  gisPromise = new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve()
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('No se pudo cargar Google Identity Services'))
    document.head.appendChild(script)
  })
  return gisPromise
}

let pickerPromise
export function loadPicker() {
  if (pickerPromise) return pickerPromise
  pickerPromise = new Promise((resolve, reject) => {
    if (window.google?.picker) return resolve()
    const script = document.createElement('script')
    script.src = 'https://apis.google.com/js/api.js'
    script.async = true
    script.defer = true
    script.onload = () => {
      window.gapi.load('picker', {
        callback: resolve,
        onerror: () => reject(new Error('No se pudo cargar el selector de Google Drive')),
      })
    }
    script.onerror = () => reject(new Error('No se pudo cargar la API de Google'))
    document.head.appendChild(script)
  })
  return pickerPromise
}

export function requestAccessToken(clientId, scope) {
  return new Promise((resolve, reject) => {
    const tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope,
      callback: (response) => {
        if (response.error) reject(new Error(response.error))
        else resolve(response.access_token)
      },
      error_callback: (err) => reject(new Error(err?.message || 'Inicio de sesión cancelado')),
    })
    tokenClient.requestAccessToken()
  })
}

export function revokeAccessToken(token) {
  if (token && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(token)
  }
}

export function openFolderPicker({ accessToken, apiKey }) {
  return new Promise((resolve, reject) => {
    const view = new window.google.picker.DocsView(window.google.picker.ViewId.FOLDERS)
      .setSelectFolderEnabled(true)
      .setIncludeFolders(true)
      .setMimeTypes('application/vnd.google-apps.folder')

    const picker = new window.google.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(accessToken)
      .setDeveloperKey(apiKey)
      .setTitle('Elige una carpeta de Drive')
      .setCallback((data) => {
        const { Action } = window.google.picker
        if (data.action === Action.PICKED) {
          const doc = data.docs[0]
          resolve({ id: doc.id, name: doc.name })
        } else if (data.action === Action.CANCEL) {
          reject(new Error('CANCELLED'))
        }
      })
      .build()
    picker.setVisible(true)
  })
}
