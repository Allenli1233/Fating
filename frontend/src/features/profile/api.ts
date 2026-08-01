import { apiRequest } from '../../lib/api'

export interface ProfileUpdatePayload {
  nickname: string
  age: number
  city: string
  avatar_key: string
  relationship_goal: 'friends' | 'local' | 'emotional' | 'romance'
  relationship_mode: 'gentle' | 'resonance' | 'growth' | 'spark' | 'explore'
  interests: string[]
  visibility: Record<string, boolean>
}

export interface UserProfileResult extends ProfileUpdatePayload {
  user_id: string
  completion_score: number
  points_balance: number
}

export function updateProfile(userId: string, payload: ProfileUpdatePayload) {
  return apiRequest<UserProfileResult>(`/api/profile/${userId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}
