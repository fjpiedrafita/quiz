// Minimal Drive REST v3 client: list the images directly inside a folder
// (sorted by name) and download a file's bytes as a blob URL.

export async function listImagesInFolder(accessToken, folderId) {
  const files = []
  let pageToken = ''

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`,
      fields: 'files(id,name,mimeType),nextPageToken',
      orderBy: 'name_natural',
      pageSize: '1000',
      spaces: 'drive',
    })
    if (pageToken) params.set('pageToken', pageToken)

    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!res.ok) throw await driveError(res)

    const data = await res.json()
    files.push(...data.files)
    pageToken = data.nextPageToken || ''
  } while (pageToken)

  // mimeType filtering happens client-side: the Drive query language only
  // supports exact `=` matches on mimeType, not prefix/contains matches.
  return files.filter((f) => f.mimeType.startsWith('image/'))
}

export async function fetchImageBlobUrl(accessToken, fileId) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw await driveError(res)
  const blob = await res.blob()
  return URL.createObjectURL(blob)
}

async function driveError(res) {
  if (res.status === 401) return new Error('TOKEN_EXPIRED')
  let message = `Error de Google Drive (${res.status})`
  try {
    const body = await res.json()
    if (body.error?.message) message = body.error.message
  } catch {
    // response body wasn't JSON; keep the generic message
  }
  return new Error(message)
}
