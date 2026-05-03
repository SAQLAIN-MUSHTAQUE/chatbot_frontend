import { useState } from 'react'
import type { ConversationSummary } from '../types/chat'

interface SidebarProps {
  conversations: ConversationSummary[]
  activeConversationId: string | null
  onSelectConversation: (conversationId: string) => void
  onCreateConversation: () => void
  onRenameConversation: (conversationId: string, title: string) => Promise<void>
  onDeleteConversation: (conversationId: string) => Promise<void>
  onLogout: () => Promise<void>
  onLogoutAll: () => Promise<void>
}

export function Sidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
  onLogout,
  onLogoutAll,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  return (
    <aside className="flex h-full w-full max-w-sm flex-col border-r border-slate-800 bg-slate-900">
      <div className="border-b border-slate-800 p-4">
        <h1 className="text-lg font-semibold text-slate-100">Chatbot</h1>
        <p className="text-xs text-slate-400">Reasoning + thread history</p>
      </div>

      <div className="flex gap-2 border-b border-slate-800 p-4">
        <button
          type="button"
          className="flex-1 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
          onClick={onCreateConversation}
        >
          New Chat
        </button>
        <button
          type="button"
          className="rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-300"
          onClick={() => void onLogout()}
        >
          Sign out
        </button>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {conversations.map((conversation) => {
          const isActive = conversation.conversation_id === activeConversationId
          const isEditing = editingId === conversation.conversation_id

          return (
            <div
              key={conversation.conversation_id}
              className={`rounded-lg border p-3 ${
                isActive
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-slate-700 bg-slate-800 hover:border-slate-500'
              }`}
            >
              {isEditing ? (
                <form
                  className="space-y-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void onRenameConversation(conversation.conversation_id, editingTitle)
                    setEditingId(null)
                  }}
                >
                  <input
                    className="w-full rounded border border-slate-600 bg-slate-900 px-2 py-1 text-xs text-slate-100"
                    autoFocus
                    value={editingTitle}
                    onChange={(event) => setEditingTitle(event.target.value)}
                  />
                  <div className="flex justify-end gap-2 text-xs">
                    <button
                      type="button"
                      className="text-slate-400"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="text-indigo-300">
                      Save
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className="w-full text-left text-sm font-medium text-slate-100"
                    onClick={() => onSelectConversation(conversation.conversation_id)}
                    onDoubleClick={() => {
                      setEditingId(conversation.conversation_id)
                      setEditingTitle(conversation.title)
                    }}
                  >
                    {conversation.title}
                  </button>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>${conversation.total_cost_usd.toFixed(4)}</span>
                    <button
                      type="button"
                      className="text-red-300"
                      onClick={() => void onDeleteConversation(conversation.conversation_id)}
                    >
                      Delete
                    </button>
                  </div>
                </>
              )}
            </div>
          )
        })}
        {conversations.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-400">
            No conversations yet.
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 p-4">
        <button
          type="button"
          className="w-full rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-300"
          onClick={() => void onLogoutAll()}
        >
          Sign out all devices
        </button>
      </div>
    </aside>
  )
}
