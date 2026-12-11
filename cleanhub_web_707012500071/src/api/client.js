const base = (import.meta.env.VITE_API_URL || 'http://localhost:3002/api').replace(/\/$/, '')
export const apiUrl = (path) => `${base}${path}`
const messages = {
  401: 'Sesi atau kredensial tidak valid.',
  403: 'Anda tidak memiliki izin untuk tindakan ini.',
  404: 'Data tidak ditemukan.',
  409: 'Permintaan bertentangan dengan data yang sudah ada.',
  422: 'Periksa kembali data yang dimasukkan.',
}

export class ApiError extends Error {
  constructor(message, status = 0, fields = {}) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const multipart = body instanceof FormData
  const headers = { Accept: 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined && !multipart) headers['Content-Type'] = 'application/json'

  let response
  try {
    response = await fetch(apiUrl(path), {
      method, headers, signal,
      body: body === undefined || multipart ? body : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError('Server API tidak dapat dijangkau. Coba lagi setelah NestJS berjalan.')
  }

  const data = response.headers.get('content-type')?.includes('application/json')
    ? await response.json().catch(() => null)
    : null
  if (!response.ok) {
    throw new ApiError(data?.message || messages[response.status] || 'Permintaan gagal.', response.status, data?.errors)
  }
  if (!data && response.status !== 204) throw new ApiError('API mengirim respons yang tidak dapat dibaca.')
  return data
}
