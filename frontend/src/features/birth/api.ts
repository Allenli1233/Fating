import { apiRequest } from '../../lib/api'
import type { BirthProfilePayload, ChartResult } from './types'

// 访客会话：流程起点调用一次，拿到 token（写入 sessionStorage）与 user_id。
// 取代此前用 /api/demo/reset 拿 user_id 的做法（该接口现为管理员专用）。
export interface GuestSession {
  user_id: string
  token: string
}

export function createGuestSession() {
  return apiRequest<GuestSession>('/api/auth/guest', { method: 'POST' })
}

export function createBirthProfile(payload: BirthProfilePayload) {
  // 身份由令牌决定，请求体不再携带 user_id
  return apiRequest<ChartResult>('/api/onboarding/birth-profile', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
