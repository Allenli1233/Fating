import { apiRequest } from '../../lib/api'

export type Recommendation = {
  match_id: string
  candidate_id: string
  anonymous_avatar_key: string
  viewer_day_master: string
  candidate_day_master: string
  relationship_type: string
  directional_relation: string
  keywords: string[]
  reason: string
  icebreaker: string
  remaining_daily_opportunities: number
}

export type Conversation = {
  id: string
  match_id: string
  valid_message_count: number
  reveal_stage: string
}

export function getNextRecommendation() {
  // 观看者身份由令牌决定，不再通过 user_id 查询参数自报
  return apiRequest<Recommendation>('/api/recommendations/next')
}

export function startConversation(matchId: string) {
  return apiRequest<Conversation>(`/api/matches/${encodeURIComponent(matchId)}/conversation`, {
    method: 'POST',
  })
}
