import { apiFetch } from './client'
import type { StreamCallbacks } from '../types/chat'

interface ChatPayload {
  user_message: string
  conversation_id?: string | null
}

interface StreamEvent {
  type: string
  delta?: string
  query?: string
  message_id?: string
  conversation_id?: string
}

const STREAM_RENDER_DELAY_MS = Number(import.meta.env.VITE_STREAM_RENDER_DELAY_MS ?? 8)

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function emitDeltaGradually(
  delta: string,
  emit: (chunk: string) => void,
  splitLargeBlocks = false,
) {
  if (!delta) {
    return
  }

  if (STREAM_RENDER_DELAY_MS <= 0) {
    emit(delta)
    return
  }

  const chunks =
    splitLargeBlocks && delta.length > 120 ? delta.split(/(\s+)/).filter(Boolean) : [delta]

  for (const chunk of chunks) {
    emit(chunk)
    await sleep(STREAM_RENDER_DELAY_MS)
  }
}

async function processStreamEvent(event: StreamEvent, callbacks: StreamCallbacks) {
  if (event.type === 'reasoning_section_start') {
    callbacks.onReasoningStart?.()
    return
  }

  if (event.type === 'reasoning') {
    await emitDeltaGradually(event.delta ?? '', (chunk) => callbacks.onReasoningDelta?.(chunk), true)
    return
  }

  if (event.type === 'reasoning_section_end') {
    callbacks.onReasoningEnd?.()
    return
  }

  if (event.type === 'text') {
    await emitDeltaGradually(event.delta ?? '', (chunk) => callbacks.onTextDelta?.(chunk))
    return
  }

  if (event.type === 'tool_use') {
    callbacks.onToolUse?.(event.query ?? '')
    return
  }

  if (event.type === 'done') {
    callbacks.onDone?.({
      message_id: event.message_id ?? '',
      conversation_id: event.conversation_id ?? '',
    })
  }
}

export async function streamChat(payload: ChatPayload, callbacks: StreamCallbacks) {
  const response = await apiFetch<Response>('/chat', {
    method: 'POST',
    body: JSON.stringify(payload),
    rawResponse: true,
  })

  if (!response.body) {
    throw new Error('No stream body from backend')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })
    const chunks = buffer.split('\n\n')
    buffer = chunks.pop() ?? ''

    for (const chunk of chunks) {
      const lines = chunk
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.startsWith('data: '))

      for (const line of lines) {
        const jsonText = line.replace(/^data:\s*/, '')
        if (!jsonText) {
          continue
        }

        try {
          const parsed = JSON.parse(jsonText) as StreamEvent
          await processStreamEvent(parsed, callbacks)
        } catch {
          // Ignore malformed stream chunks and keep reading.
        }
      }
    }
  }
}
