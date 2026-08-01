import { apiRequest } from '../../lib/api'

// 结束匹配：身份由令牌决定。
export function endMatch(matchId: string) {
  return apiRequest<{ status: string }>(`/api/matches/${encodeURIComponent(matchId)}/end`, {
    method: 'POST',
  })
}

// 继续认识 → 转为联系人。
export function continueMatch(matchId: string) {
  return apiRequest<{ status: string }>(`/api/matches/${encodeURIComponent(matchId)}/continue`, {
    method: 'POST',
  })
}

// 拉黑用户。
export function blockUser(userId: string) {
  return apiRequest<{ status: string }>(`/api/users/${encodeURIComponent(userId)}/block`, {
    method: 'POST',
  })
}

// 举报用户，附原因。
export function reportUser(userId: string, reason: string) {
  return apiRequest<{ status: string }>(`/api/users/${encodeURIComponent(userId)}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}
