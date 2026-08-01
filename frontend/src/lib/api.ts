// 生产后端（Render）。部署到非本地域名时默认用它，
// 这样即使构建时未设 VITE_API_BASE_URL，线上前端也能连通后端。
const PROD_API_BASE_URL = 'https://fating-api.onrender.com'
const LOCAL_API_BASE_URL = 'http://127.0.0.1:8000'

function defaultApiBase(): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return PROD_API_BASE_URL
    }
  }
  return LOCAL_API_BASE_URL
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function apiUrl(path: string) {
  const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL || defaultApiBase()
  return `${configuredBaseUrl.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}

// 令牌在 sessionStorage 的存储键；流程起点调用 /api/auth/guest 后写入。
export const TOKEN_STORAGE_KEY = 'fating:token'

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const hasBody = init.body !== undefined && init.body !== null
  const headers = new Headers(init.headers)
  if (hasBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  // 自动携带会话令牌：受保护接口统一通过 Authorization: Bearer <token> 鉴权，
  // 身份由令牌决定，前端不再自报 user_id/sender_id/viewer_id。
  const token = sessionStorage.getItem(TOKEN_STORAGE_KEY)
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  const response = await fetch(apiUrl(path), { ...init, headers })
  const contentType = response.headers.get('Content-Type') ?? ''
  const payload = contentType.includes('application/json') ? await response.json() : await response.text()

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload && 'detail' in payload
        ? String(payload.detail)
        : `Request failed with status ${response.status}`
    throw new ApiError(message, response.status, payload)
  }

  return payload as T
}
