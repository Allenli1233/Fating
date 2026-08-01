import { apiRequest } from '../../lib/api'
export function requestSynastry(matchId: string, requesterId: string) { return apiRequest<{ request_id: string; status: string }>(`/api/matches/${matchId}/synastry-request`, { method: 'POST', body: JSON.stringify({ requester_id: requesterId }) }) }
export function acceptDemoSynastry(requestId: string, userId: string) { return apiRequest<{ status: string }>(`/api/synastry-requests/${requestId}/demo-accept`, { method: 'POST', body: JSON.stringify({ user_id: userId }) }) }
export function getRelationshipReport(matchId: string, viewerId: string) { return apiRequest<{ report_id: string; task_type: string; source: string; content: Record<string, unknown> }>(`/api/matches/${matchId}/relationship-report?viewer_id=${encodeURIComponent(viewerId)}`) }
