import { useCallback, useState } from 'react'
import * as conversationApi from '../api/conversations'
import type { ConversationDetail, ConversationSummary } from '../types/chat'

export function useConversations() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [isLoadingConversations, setIsLoadingConversations] = useState(false)

  const refreshConversations = useCallback(async () => {
    setIsLoadingConversations(true)
    try {
      const nextConversations = await conversationApi.listConversations()
      setConversations(nextConversations)
    } finally {
      setIsLoadingConversations(false)
    }
  }, [])

  const fetchConversationById = useCallback(async (conversationId: string) => {
    return conversationApi.getConversation(conversationId)
  }, [])

  const renameConversation = useCallback(async (conversationId: string, title: string) => {
    const updated = await conversationApi.updateConversationTitle(conversationId, title)
    setConversations((prev) =>
      prev.map((conversation) =>
        conversation.conversation_id === conversationId
          ? {
              ...conversation,
              title: updated.title,
              updated_at: updated.updated_at,
            }
          : conversation,
      ),
    )
    return updated
  }, [])

  const removeConversation = useCallback(async (conversationId: string) => {
    await conversationApi.deleteConversation(conversationId)
    setConversations((prev) =>
      prev.filter((conversation) => conversation.conversation_id !== conversationId),
    )
  }, [])

  const upsertConversation = useCallback((conversation: ConversationDetail) => {
    setConversations((prev) => {
      const existing = prev.find((item) => item.conversation_id === conversation.conversation_id)
      const nextSummary: ConversationSummary = {
        conversation_id: conversation.conversation_id,
        user_id: conversation.user_id,
        title: conversation.title,
        total_cost_usd: conversation.total_cost_usd,
        created_at: conversation.created_at,
        updated_at: conversation.updated_at,
      }

      if (!existing) {
        return [nextSummary, ...prev]
      }

      const merged = prev.map((item) =>
        item.conversation_id === nextSummary.conversation_id ? nextSummary : item,
      )
      return merged.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    })
  }, [])

  return {
    conversations,
    isLoadingConversations,
    refreshConversations,
    fetchConversationById,
    renameConversation,
    removeConversation,
    upsertConversation,
  }
}
