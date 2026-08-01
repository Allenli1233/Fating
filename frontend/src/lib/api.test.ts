import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiError, apiRequest, TOKEN_STORAGE_KEY } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

function headersOf(call: unknown): Headers {
  const init = (call as unknown[])[1] as RequestInit
  return new Headers(init.headers)
}

describe('apiRequest', () => {
  it('uses the local backend URL and returns JSON', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    await expect(apiRequest<{ status: string }>('/health')).resolves.toEqual({ status: 'ok' })
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('http://127.0.0.1:8000/health')
    // 无令牌时不附带 Authorization
    expect(headersOf(fetchSpy.mock.calls[0]).has('Authorization')).toBe(false)
  })

  it('attaches the bearer token from sessionStorage', async () => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, 'guest-token')
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    await apiRequest('/api/recommendations/next')

    expect(headersOf(fetchSpy.mock.calls[0]).get('Authorization')).toBe('Bearer guest-token')
  })

  it('sets JSON content-type when a body is present', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    vi.stubGlobal('fetch', fetchSpy)

    await apiRequest('/api/thing', { method: 'POST', body: JSON.stringify({ a: 1 }) })

    expect(headersOf(fetchSpy.mock.calls[0]).get('Content-Type')).toBe('application/json')
  })

  it('throws an ApiError for a failed response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: 'not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    )

    const request = apiRequest('/missing')

    await expect(request).rejects.toBeInstanceOf(ApiError)
    await expect(request).rejects.toMatchObject({ status: 404 })
  })
})
