import { useCallback, useEffect, useState } from 'react'
import {
  loadGisScript,
  loadPicker,
  requestAccessToken,
  revokeAccessToken,
  openFolderPicker,
} from './lib/googleClient'
import { listImagesInFolder } from './lib/drive'
import { GOOGLE_CLIENT_ID, GOOGLE_API_KEY, DRIVE_SCOPE } from './config'
import Carousel from './components/Carousel'

const MISSING_CONFIG = !GOOGLE_CLIENT_ID || !GOOGLE_API_KEY

// status: 'signed-out' | 'signed-in' | 'working' | 'ready' | 'fatal'
export default function App() {
  const [status, setStatus] = useState('signed-out')
  const [message, setMessage] = useState('')
  const [scriptsReady, setScriptsReady] = useState(false)
  const [accessToken, setAccessToken] = useState(null)
  const [folder, setFolder] = useState(null)
  const [files, setFiles] = useState([])

  useEffect(() => {
    if (MISSING_CONFIG) return
    Promise.all([loadGisScript(), loadPicker()])
      .then(() => setScriptsReady(true))
      .catch((err) => {
        setStatus('fatal')
        setMessage(err.message)
      })
  }, [])

  const chooseFolder = useCallback(async (token) => {
    setStatus('working')
    setMessage('Elige una carpeta de Drive…')
    try {
      const picked = await openFolderPicker({ accessToken: token, apiKey: GOOGLE_API_KEY })
      setFolder(picked)
      setMessage('Cargando imágenes…')
      const imageFiles = await listImagesInFolder(token, picked.id)
      if (imageFiles.length === 0) {
        setFiles([])
        setStatus('signed-in')
        setMessage(`La carpeta «${picked.name}» no tiene imágenes.`)
        return
      }
      setFiles(imageFiles)
      setStatus('ready')
    } catch (err) {
      if (err.message === 'CANCELLED') {
        setStatus('signed-in')
        setMessage('')
        return
      }
      if (err.message === 'TOKEN_EXPIRED') {
        setAccessToken(null)
        setStatus('signed-out')
        setMessage('La sesión de Google expiró. Vuelve a iniciar sesión.')
        return
      }
      setStatus('signed-in')
      setMessage(err.message)
    }
  }, [])

  const handleLogin = useCallback(async () => {
    setStatus('working')
    setMessage('Conectando con Google…')
    try {
      const token = await requestAccessToken(GOOGLE_CLIENT_ID, DRIVE_SCOPE)
      setAccessToken(token)
      await chooseFolder(token)
    } catch (err) {
      setStatus('signed-out')
      setMessage(err.message)
    }
  }, [chooseFolder])

  const handleChangeFolder = useCallback(() => {
    if (accessToken) chooseFolder(accessToken)
  }, [accessToken, chooseFolder])

  const handleLogout = useCallback(() => {
    revokeAccessToken(accessToken)
    setAccessToken(null)
    setFolder(null)
    setFiles([])
    setStatus('signed-out')
    setMessage('')
  }, [accessToken])

  const handleTokenExpired = useCallback(() => {
    setAccessToken(null)
    setFiles([])
    setStatus('signed-out')
    setMessage('La sesión de Google expiró. Vuelve a iniciar sesión.')
  }, [])

  if (MISSING_CONFIG) {
    return (
      <div className="screen">
        <h1>Falta configuración</h1>
        <p>
          Define <code>VITE_GOOGLE_CLIENT_ID</code> y <code>VITE_GOOGLE_API_KEY</code> en un
          archivo <code>.env</code> antes de arrancar la app (mira el README).
        </p>
      </div>
    )
  }

  if (status === 'ready') {
    return (
      <Carousel
        files={files}
        accessToken={accessToken}
        folderName={folder?.name}
        onChangeFolder={handleChangeFolder}
        onLogout={handleLogout}
        onTokenExpired={handleTokenExpired}
      />
    )
  }

  return (
    <div className="screen">
      <h1>Carrusel de Drive</h1>
      <p className="subtitle">Inicia sesión con Google y elige una carpeta para ver sus imágenes.</p>

      {message && <p className="notice">{message}</p>}

      {status === 'signed-out' && (
        <button className="primary-btn" disabled={!scriptsReady} onClick={handleLogin}>
          {scriptsReady ? 'Iniciar sesión con Google' : 'Cargando…'}
        </button>
      )}

      {status === 'signed-in' && (
        <button className="primary-btn" onClick={() => chooseFolder(accessToken)}>
          Elegir carpeta de Drive
        </button>
      )}
    </div>
  )
}
