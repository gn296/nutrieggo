import axios from 'axios'
import { apiBase } from './apiBase.js'
import { logOut, token } from './firebase.js'

export const api = axios.create({ baseURL: `${apiBase ?? ''}/api/v1/admin`, timeout: 90_000 })
const listeners = new Set()
/** Calls back after every saved change, so the "not yet live" count stays right. */
export const onSaved = (callback) => { listeners.add(callback); return () => listeners.delete(callback) }

api.interceptors.request.use(async (request) => {
  const pass = await token(request.again).catch(async (error) => {
    if (error.code === 'auth/network-request-failed') throw error
    await logOut() // Firebase ended this login, for example because access was removed
    throw Object.assign(new Error('Please log in again.'), { response: { status: 401 } })
  })
  if (pass) request.headers.Authorization = `Bearer ${pass}`
  return request
})
api.interceptors.response.use(
  (reply) => {
    if (reply.config.method !== 'get') listeners.forEach((call) => call(reply.config.url))
    return reply.data
  },
  async (error) => {
    const request = error.config
    if (error.response?.status === 401 && request && !request.again) return api.request({ ...request, again: true })
    if (error.response?.status === 401) await logOut()
    const body = error.response?.data?.error
    throw Object.assign(new Error(body?.message ?? 'The server is not answering. Check the internet connection and try again.'), {
      code: body?.code ?? 'offline', fields: body?.fields ?? {}, status: error.response?.status,
    })
  },
)

/** Reads every page of a list. */
export async function getAll(path, params = {}) {
  const items = []
  for (let page = 1; ; page++) {
    const part = await api.get(path, { params: { ...params, page, page_size: 100 } })
    if (Array.isArray(part)) return part
    items.push(...part.items)
    if (items.length >= part.total || !part.items.length) return items
  }
}

const LONGEST = 2400
/** Makes a phone photo smaller before sending. Redrawing it also drops hidden details such as where it was taken. */
async function shrink(file) {
  let picture
  try {
    picture = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error('This file cannot be read as a photo. Please choose a JPG, PNG or WebP photo.')
  }
  const scale = Math.min(1, LONGEST / Math.max(picture.width, picture.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) })
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return new Promise((done) => canvas.toBlob((blob) => done({ blob, width: canvas.width, height: canvas.height }), 'image/jpeg', 0.88))
}

/** Sends one photo to storage with a permit from the API. Returns what the API needs to attach it. */
export async function uploadPhoto(file, kind) {
  const { blob, width, height } = await shrink(file)
  const permit = await api.post('/uploads/signature', { kind })
  if (blob.size > permit.max_bytes) throw new Error('This photo is too large.')
  const form = new FormData()
  for (const [name, value] of Object.entries(permit.fields)) form.append(name, value)
  form.append('file', blob, 'photo.jpg')
  try {
    await axios.post(permit.upload_url, form, { timeout: 120_000 })
  } catch {
    throw new Error('The photo could not be sent. Check the internet connection and try again.')
  }
  return { public_id: permit.fields.public_id, width, height }
}
