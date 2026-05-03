import { useEffect, useMemo, useState } from 'react'
import { ChatView } from '../components/ChatView'
import { Sidebar } from '../components/Sidebar'
import { useAuth } from '../hooks/useAuth'
import { useConversations } from '../hooks/useConversations'
import { useStreamingChat } from '../hooks/useStreamingChat'
import type { ConversationDetail, UiMessage } from '../types/chat'

function toUiMessages(conversation: ConversationDetail): UiMessage[] {
  return conversation.message_logs.map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    created_at: message.created_at,
    cost: message.cost,
    reasoning: '',
    tool_queries: [],
    streaming: false,
  }))
}

export function ChatPage() {
  const { user, logout, logoutAll } = useAuth()
  const {
    conversations,
    refreshConversations,
    fetchConversationById,
    renameConversation,
    removeConversation,
  } = useConversations()
  const { isStreaming, sendMessage } = useStreamingChat()

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<UiMessage[]>([])

  useEffect(() => {
    void refreshConversations()
  }, [refreshConversations])

  const onSelectConversation = async (conversationId: string) => {
    const conversation = await fetchConversationById(conversationId)
    setActiveConversationId(conversationId)
    setMessages(toUiMessages(conversation))
  }

  const onCreateConversation = () => {
    setActiveConversationId(null)
    setMessages([])
  }

  const onRenameConversation = async (conversationId: string, title: string) => {
    await renameConversation(conversationId, title)
  }

  const onDeleteConversation = async (conversationId: string) => {
    if (!window.confirm('Delete this conversation?')) {
      return
    }
    await removeConversation(conversationId)
    if (activeConversationId === conversationId) {
      setActiveConversationId(null)
      setMessages([])
    }
  }

  const onSendMessage = async (userMessage: string) => {
    const userTempId = crypto.randomUUID()
    const assistantTempId = `assistant-${crypto.randomUUID()}`

    setMessages((prev) => [
      ...prev,
      {
        id: userTempId,
        role: 'user',
        content: userMessage,
        created_at: new Date().toISOString(),
      },
      {
        id: assistantTempId,
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
        reasoning: '',
        tool_queries: [],
        streaming: true,
      },
    ])

    try {
      await sendMessage(
        {
          userMessage,
          conversationId: activeConversationId,
        },
        {
          onReasoningStart: () => {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantTempId ? { ...item, streaming: true } : item,
              ),
            )
          },
          onReasoningDelta: (delta) => {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantTempId
                  ? { ...item, reasoning: `${item.reasoning ?? ''}${delta}` }
                  : item,
              ),
            )
          },
          onReasoningEnd: () => {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantTempId ? { ...item, streaming: false } : item,
              ),
            )
          },
          onTextDelta: (delta) => {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantTempId
                  ? { ...item, content: `${item.content}${delta}` }
                  : item,
              ),
            )
          },
          onToolUse: (query) => {
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantTempId
                  ? { ...item, tool_queries: [...(item.tool_queries ?? []), query] }
                  : item,
              ),
            )
          },
          onDone: (payload) => {
            setActiveConversationId(payload.conversation_id || activeConversationId)
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantTempId ? { ...item, streaming: false } : item,
              ),
            )
          },
        },
      )
      await refreshConversations()
    } catch {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === assistantTempId
            ? {
                ...item,
                streaming: false,
                content:
                  item.content || 'Something went wrong while streaming this response.',
              }
            : item,
        ),
      )
    }
  }

  const subtitle = useMemo(() => {
    if (!user) {
      return 'No active user'
    }
    return `Signed in as ${user.username}`
  }, [user])

  return (
    <main className="h-screen bg-slate-950 text-slate-100">
      <div className="flex h-full">
        <Sidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelectConversation={(conversationId) => {
            void onSelectConversation(conversationId)
          }}
          onCreateConversation={onCreateConversation}
          onRenameConversation={onRenameConversation}
          onDeleteConversation={onDeleteConversation}
          onLogout={logout}
          onLogoutAll={logoutAll}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="border-b border-slate-800 px-6 py-3 text-sm text-slate-400">
            {subtitle}
          </header>
          <ChatView messages={messages} isStreaming={isStreaming} onSendMessage={onSendMessage} />
        </div>
      </div>
    </main>
  )
}
