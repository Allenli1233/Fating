import { apiRequest } from '../../lib/api'
// 发起方身份由令牌决定，请求体不再携带 requester_id
export function requestSynastry(matchId: string) { return apiRequest<{ request_id: string; status: string }>(`/api/matches/${matchId}/synastry-request`, { method: 'POST' }) }
// demo-accept 指定的是「对方（候选人）」同意，不是当前令牌用户，故保留 user_id
export function acceptDemoSynastry(requestId: string, userId: string) { return apiRequest<{ status: string }>(`/api/synastry-requests/${requestId}/demo-accept`, { method: 'POST', body: JSON.stringify({ user_id: userId }) }) }
// 观看者身份由令牌决定，不再通过 viewer_id 查询参数自报
export function getRelationshipReport(matchId: string) { return apiRequest<{ report_id: string; task_type: string; source: string; content: Record<string, unknown> }>(`/api/matches/${matchId}/relationship-report`) }
