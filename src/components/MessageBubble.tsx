import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import type { Components } from 'react-markdown'
import type { UiMessage } from '../types/chat'
import { ReasoningBlock } from './ReasoningBlock'
import { ToolUseIndicator } from './ToolUseIndicator'

interface MessageBubbleProps {
  message: UiMessage
}

const markdownComponents: Components = {
  code(props) {
    const { children, className, ...rest } = props
    const match = /language-(\w+)/.exec(className ?? '')
    const code = String(children).replace(/\n$/, '')

    if (!match) {
      return (
        <code className="rounded bg-slate-900 px-1 py-0.5 text-xs text-slate-100" {...rest}>
          {children}
        </code>
      )
    }

    return (
      <SyntaxHighlighter
        language={match[1]}
        style={oneDark}
        customStyle={{ margin: 0, borderRadius: '0.5rem' }}
      >
        {code}
      </SyntaxHighlighter>
    )
  },
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-3xl rounded-2xl px-4 py-3 shadow ${
          isUser ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-100'
        }`}
      >
        {!isUser && (
          <>
            <ReasoningBlock reasoning={message.reasoning ?? ''} isStreaming={message.streaming} />
            {message.tool_queries?.map((query) => (
              <ToolUseIndicator key={`${message.id}-${query}`} query={query} />
            ))}
          </>
        )}

        <div className="markdown-body">
          {isUser ? (
            <p className="whitespace-pre-wrap">{message.content}</p>
          ) : (
            <ReactMarkdown components={markdownComponents}>{message.content || '...'}</ReactMarkdown>
          )}
        </div>
      </div>
    </div>
  )
}
