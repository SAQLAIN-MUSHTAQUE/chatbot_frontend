import { useMemo, useState } from 'react'

interface ReasoningBlockProps {
  reasoning: string
  isStreaming?: boolean
}

export function ReasoningBlock({ reasoning, isStreaming = false }: ReasoningBlockProps) {
  const [isOpen, setIsOpen] = useState(true)

  const header = useMemo(() => {
    if (isStreaming) {
      return 'Thinking...'
    }
    return 'Reasoning'
  }, [isStreaming])

  if (!reasoning.trim()) {
    return null
  }

  return (
    <div className="mb-2 rounded-xl border border-slate-700 bg-slate-900/70">
      <button
        type="button"
        className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-medium text-slate-300"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span>{header}</span>
        <span>{isOpen ? 'Hide' : 'Show'}</span>
      </button>
      {isOpen && (
        <div className="border-t border-slate-700 px-3 py-2 text-xs leading-relaxed text-slate-300">
          {reasoning}
        </div>
      )}
    </div>
  )
}
