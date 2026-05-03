import { useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'

interface MessageInputProps {
  onSend: (value: string) => Promise<void>
  disabled?: boolean
}

export function MessageInput({ onSend, disabled = false }: MessageInputProps) {
  const [value, setValue] = useState('')

  const submit = async (event?: FormEvent) => {
    event?.preventDefault()
    const trimmed = value.trim()
    if (!trimmed || disabled) {
      return
    }
    setValue('')
    await onSend(trimmed)
  }

  const onKeyDown = async (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      await submit()
    }
  }

  return (
    <form className="border-t border-slate-700 p-4" onSubmit={submit}>
      <div className="flex items-end gap-3">
        <textarea
          className="min-h-[64px] flex-1 resize-y rounded-xl border border-slate-600 bg-slate-800 p-3 text-sm text-slate-100 focus:border-indigo-400 focus:outline-none"
          placeholder="Ask something..."
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={onKeyDown}
          disabled={disabled}
        />
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {disabled ? 'Streaming...' : 'Send'}
        </button>
      </div>
    </form>
  )
}
