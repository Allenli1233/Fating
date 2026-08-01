import { apiRequest } from '../../lib/api'
export type MessageProgress = { conversation_id: string; user_message_valid: boolean; bot_reply: string; typing_delay_ms: number; valid_message_count: number; reveal_stage: string; unlocked_profile: Record<string, unknown> | null }
export function sendMessage(conversationId: string, senderId: string, text: string) {
  return apiRequest<MessageProgress>(`/api/conversations/${conversationId}/messages`, { method: 'POST', body: JSON.stringify({ sender_id: senderId, text }) })
}
