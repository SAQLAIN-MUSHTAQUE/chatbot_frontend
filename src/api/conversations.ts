import { apiFetch } from './client'
import type { ConversationDetail, ConversationSummary } from '../types/chat'

export async function listConversations(): Promise<ConversationSummary[]> {
  return apiFetch<ConversationSummary[]>('/conversations')
}

export async function getConversation(conversationId: string): Promise<ConversationDetail> {
  return apiFetch<ConversationDetail>(`/conversations/${conversationId}`)
}

export async function updateConversationTitle(
  conversationId: string,
  title: string,
): Promise<ConversationDetail> {
  return apiFetch<ConversationDetail>(`/conversations/${conversationId}`, {
    method: 'PATCH',
    body: JSON.stringify({ title }),
  })
}

export async function deleteConversation(conversationId: string): Promise<void> {
  await apiFetch(`/conversations/${conversationId}`, {
    method: 'DELETE',
  })
}
