import { useEffect, useRef } from 'react'
import type { UiMessage } from '../types/chat'
import { MessageBubble } from './MessageBubble'
import { MessageInput } from './MessageInput'

interface ChatViewProps {
  messages: UiMessage[]
  isStreaming: boolean
  onSendMessage: (message: string) => Promise<void>
}

export function ChatView({ messages, isStreaming, onSendMessage }: ChatViewProps) {
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <section className="flex h-full flex-1 flex-col bg-slate-950">
      <div className="flex-1 space-y-4 overflow-y-auto p-6">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-slate-400">
            Start a new thread from the sidebar and send your first message.
          </div>
        ) : (
          messages.map((message) => <MessageBubble key={message.id} message={message} />)
        )}
        <div ref={endRef} />
      </div>
      <MessageInput onSend={onSendMessage} disabled={isStreaming} />
    </section>
  )
}
