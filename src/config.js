export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
export const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_API_KEY

// Read-only access to Drive: lets us list a folder's contents and download
// image bytes, without ever touching or exposing write access.
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly'
