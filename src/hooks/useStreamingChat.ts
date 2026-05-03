import { useCallback, useState } from 'react'
import { streamChat } from '../api/chat'
import type { StreamCallbacks } from '../types/chat'

interface StreamRequest {
  userMessage: string
  conversationId?: string | null
}

export function useStreamingChat() {
  const [isStreaming, setIsStreaming] = useState(false)

  const sendMessage = useCallback(
    async (request: StreamRequest, callbacks: StreamCallbacks) => {
      setIsStreaming(true)
      try {
        await streamChat(
          {
            user_message: request.userMessage,
            conversation_id: request.conversationId,
          },
          callbacks,
        )
      } finally {
        setIsStreaming(false)
      }
    },
    [],
  )

  return { isStreaming, sendMessage }
}
