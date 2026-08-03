'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowDown, Check, Copy, FileText, TrendingUp, Wallet } from 'lucide-react'
import type { AnonymousMessage, AnonymousSession } from '@/types/api'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { Logo } from '@/components/ui/Logo'
import TypingIndicator from './TypingIndicator'
import { cn } from '@/lib/utils'

interface ChatMessagesProps {
  messages: AnonymousMessage[]
  isLoading: boolean
  isLoadingMore: boolean
  hasMore: boolean
  onLoadMore: () => void
  currentSession?: AnonymousSession
  streamingMessage?: string
  isStreaming?: boolean
  /** Awaiting a reply over the non-streaming REST path. */
  isPending?: boolean
  onSuggestionSelect?: (prompt: string) => void
}

const SUGGESTIONS = [
  {
    icon: Wallet,
    title: 'Explain a fee',
    prompt: 'What fees apply to international transfers, and how are they calculated?',
  },
  {
    icon: FileText,
    title: 'Summarise a policy',
    prompt: 'Summarise the account closure policy in plain language.',
  },
  {
    icon: TrendingUp,
    title: 'Compare options',
    prompt: 'Compare the savings and checking account options and who each suits.',
  },
]

function formatTime(dateString: string) {
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard unavailable (insecure context) — silently no-op.
    }
  }

  return (
    <button
      onClick={handleCopy}
      className="grid h-7 w-7 place-items-center rounded-lg text-ink-faint opacity-0 transition-all hover:bg-elevated hover:text-ink focus-visible:opacity-100 group-hover:opacity-100"
      aria-label={copied ? 'Copied' : 'Copy message'}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" style={{ color: 'var(--good)' }} />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  )
}

function AssistantAvatar() {
  return <Logo size={28} className="mt-0.5 shrink-0" />
}

export function ChatMessages({
  messages,
  isLoading,
  isLoadingMore,
  hasMore,
  onLoadMore,
  currentSession,
  streamingMessage = '',
  isStreaming = false,
  isPending = false,
  onSuggestionSelect,
}: ChatMessagesProps) {
  // Either transport should show the assistant working
  const isAwaitingReply = isStreaming || isPending
  const endRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [pinnedToBottom, setPinnedToBottom] = useState(true)

  useEffect(() => {
    if (pinnedToBottom) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, streamingMessage, isAwaitingReply, pinnedToBottom])

  const handleScroll = () => {
    const element = containerRef.current
    if (!element) return

    const { scrollTop, scrollHeight, clientHeight } = element
    setPinnedToBottom(scrollHeight - scrollTop - clientHeight < 120)

    if (scrollTop < 120 && hasMore && !isLoadingMore) {
      onLoadMore()
    }
  }

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <LoadingSpinner size="lg" />
          <p className="text-[13px] text-ink-muted">Loading conversation…</p>
        </div>
      </div>
    )
  }

  // ---- Empty state: the hero moment -------------------------------------
  // Must yield as soon as a reply is pending, or the thinking indicator is
  // hidden behind the hero on the very first message of a conversation.
  if (!isLoading && messages.length === 0 && !isAwaitingReply) {
    return (
      <div className="flex flex-1 items-center justify-center overflow-y-auto px-6 py-10">
        <div className="w-full max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="text-center"
          >
            <div className="relative mx-auto mb-6 w-fit">
              <span className="absolute inset-0 rounded-[14px] bg-accent opacity-25 blur-2xl" />
              <Logo size={54} className="relative" />
            </div>

            <h2 className="display text-[34px] text-ink sm:text-[40px]">
              {currentSession ? 'Ask anything' : 'Welcome to Eloquent AI'}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-muted">
              Grounded answers drawn from your knowledge base, streamed as they are written.
            </p>
          </motion.div>

          <div className="mt-9 grid gap-2.5 sm:grid-cols-3">
            {SUGGESTIONS.map((suggestion, index) => (
              <motion.button
                key={suggestion.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: 0.12 + index * 0.07,
                  ease: [0.16, 1, 0.3, 1],
                }}
                onClick={() => onSuggestionSelect?.(suggestion.prompt)}
                disabled={!onSuggestionSelect}
                className={cn(
                  'group panel edge-light rounded-2xl p-4 text-left transition-all duration-200',
                  'hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--accent)_35%,transparent)]',
                  'disabled:pointer-events-none disabled:opacity-60'
                )}
              >
                <suggestion.icon className="h-4 w-4 text-accent" />
                <p className="mt-2.5 text-[13px] font-medium text-ink">{suggestion.title}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                  {suggestion.prompt}
                </p>
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // ---- Conversation ------------------------------------------------------
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-6 sm:px-6"
      >
        <div className="mx-auto max-w-3xl space-y-6">
          {isLoadingMore && (
            <div className="flex justify-center py-2">
              <LoadingSpinner size="sm" />
            </div>
          )}

          {messages.map((message, index) => {
            const isUser = message.role?.toLowerCase() === 'user'
            const previous = messages[index - 1]
            const startsGroup = !previous || previous.role !== message.role

            return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className={cn('group flex gap-3', isUser ? 'justify-end' : 'justify-start')}
              >
                {!isUser && (
                  <div className="w-7 shrink-0">{startsGroup && <AssistantAvatar />}</div>
                )}

                <div className={cn('min-w-0 max-w-[min(100%,42rem)]', isUser && 'flex flex-col items-end')}>
                  {isUser ? (
                    <div className="rounded-2xl rounded-br-md border border-[color-mix(in_oklab,var(--accent)_28%,transparent)] bg-accent-soft px-4 py-2.5">
                      <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-ink">
                        {message.content}
                      </p>
                    </div>
                  ) : (
                    <div className="prose-chat text-[14.5px] leading-[1.7] text-ink-secondary">
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                  )}

                  <div
                    className={cn(
                      'mt-1 flex items-center gap-1',
                      isUser ? 'flex-row-reverse' : 'flex-row'
                    )}
                  >
                    <span className="text-[11px] text-ink-faint opacity-0 transition-opacity group-hover:opacity-100">
                      {formatTime(message.created_at)}
                    </span>
                    <CopyButton text={message.content} />
                  </div>
                </div>
              </motion.div>
            )
          })}

          {/* Assistant turn in progress — streamed tokens, or a thinking row
              while we wait for the first byte on either transport */}
          {isAwaitingReply && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="flex gap-3"
            >
              <div className="w-7 shrink-0">
                <AssistantAvatar />
              </div>
              <div className="min-w-0 max-w-[min(100%,42rem)]">
                {streamingMessage ? (
                  <div className="prose-chat text-[14.5px] leading-[1.7] text-ink-secondary">
                    <p className="whitespace-pre-wrap">
                      {streamingMessage}
                      <span className="stream-caret" />
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 py-1">
                    <TypingIndicator />
                    <span className="text-[12px] text-ink-faint">
                      {isStreaming ? 'Responding…' : 'Searching the knowledge base…'}
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          <div ref={endRef} className="h-px" />
        </div>
      </div>

      <AnimatePresence>
        {!pinnedToBottom && (
          <motion.button
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              setPinnedToBottom(true)
              endRef.current?.scrollIntoView({ behavior: 'smooth' })
            }}
            className="panel absolute bottom-4 left-1/2 grid h-9 w-9 -translate-x-1/2 place-items-center rounded-full text-ink-secondary transition-colors hover:text-ink"
            aria-label="Scroll to latest message"
          >
            <ArrowDown className="h-4 w-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
