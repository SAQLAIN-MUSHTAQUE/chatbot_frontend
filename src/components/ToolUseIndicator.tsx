interface ToolUseIndicatorProps {
  query: string
}

export function ToolUseIndicator({ query }: ToolUseIndicatorProps) {
  return (
    <div className="mb-2 inline-flex max-w-full rounded-full border border-indigo-500/50 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-200">
      <span className="truncate">Searching the web for: {query}</span>
    </div>
  )
}
