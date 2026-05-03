export type Role = 'user' | 'assistant'

export interface MessageCost {
  input_tokens: number
  output_tokens: number
  cached_input_tokens: number
  total_usd: number
}

export interface MessageLog {
  id: string
  role: Role
  content: string
  created_at: string
  cost?: MessageCost | null
}

export interface ConversationSummary {
  conversation_id: string
  user_id: string
  title: string
  total_cost_usd: number
  created_at: string
  updated_at: string
}

export interface ConversationDetail extends ConversationSummary {
  message_logs: MessageLog[]
}

export interface StreamCallbacks {
  onReasoningStart?: () => void
  onReasoningDelta?: (delta: string) => void
  onReasoningEnd?: () => void
  onTextDelta?: (delta: string) => void
  onToolUse?: (query: string) => void
  onDone?: (payload: { message_id: string; conversation_id: string }) => void
}

export interface UiMessage {
  id: string
  role: Role
  content: string
  created_at: string
  cost?: MessageCost | null
  reasoning?: string
  tool_queries?: string[]
  streaming?: boolean
}
