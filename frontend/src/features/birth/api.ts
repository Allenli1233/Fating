import { apiRequest } from '../../lib/api'
import type { BirthProfilePayload, ChartResult, DemoResetResult } from './types'

export function resetDemo() {
  return apiRequest<DemoResetResult>('/api/demo/reset', { method: 'POST' })
}

export function createBirthProfile(payload: BirthProfilePayload) {
  return apiRequest<ChartResult>('/api/onboarding/birth-profile', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
