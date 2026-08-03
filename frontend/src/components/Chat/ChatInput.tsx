'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ChatInputProps {
  onSendMessage: (message: string) => void
  disabled?: boolean
  isLoading?: boolean
  error?: string
  placeholder?: string
  maxLength?: number
  isStreaming?: boolean
  onStop?: () => void
}

export function ChatInput({
  onSendMessage,
  disabled = false,
  isLoading = false,
  error,
  placeholder = 'Ask anything…',
  maxLength = 4000,
  isStreaming = false,
  onStop,
}: ChatInputProps) {
  const [message, setMessage] = useState('')
  const [focused, setFocused] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Grow with content up to a ceiling, then scroll internally
  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`
  }, [message])

  useEffect(() => {
    if (!disabled) textareaRef.current?.focus()
  }, [disabled])

  const canSend = message.trim().length > 0 && !disabled && !isLoading

  const submit = () => {
    if (!canSend) return
    onSendMessage(message.trim())
    setMessage('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  const remaining = maxLength - message.length
  const showCount = message.length > maxLength * 0.8

  return (
    <div className="shrink-0 px-4 pb-4 sm:px-6 sm:pb-6">
      <div className="mx-auto max-w-3xl">
        {error && (
          <div
            role="alert"
            className="mb-2 rounded-xl border px-3 py-2 text-[13px]"
            style={{
              color: 'var(--critical)',
              borderColor: 'color-mix(in oklab, var(--critical) 30%, transparent)',
              backgroundColor: 'color-mix(in oklab, var(--critical) 10%, transparent)',
            }}
          >
            {error}
          </div>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
          className={cn(
            'panel edge-light relative rounded-[22px] px-3 py-2.5 transition-shadow duration-300',
            focused && 'accent-glow'
          )}
        >
          <div className="flex items-end gap-2">
            <textarea
              ref={textareaRef}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder={placeholder}
              disabled={disabled}
              maxLength={maxLength}
              rows={1}
              aria-label="Message"
              className={cn(
                'max-h-[200px] min-h-[28px] flex-1 resize-none bg-transparent px-1.5 py-1.5',
                'text-[15px] leading-relaxed text-ink placeholder:text-ink-faint',
                'focus:outline-none disabled:cursor-not-allowed disabled:opacity-50'
              )}
            />

            {isStreaming && onStop ? (
              <button
                type="button"
                onClick={onStop}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-hairline bg-elevated text-ink transition-colors hover:border-hairline-strong"
                aria-label="Stop generating"
                title="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                className={cn(
                  'grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-all duration-200',
                  canSend
                    ? 'bg-accent text-accent-contrast hover:brightness-110 active:translate-y-px'
                    : 'cursor-not-allowed border border-hairline bg-elevated/60 text-ink-faint'
                )}
                aria-label={isLoading ? 'Sending message' : 'Send message'}
              >
                {isLoading ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                ) : (
                  <ArrowUp className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </form>

        <div className="mt-2 flex items-center justify-between px-1">
          <p className="text-[11px] text-ink-faint">
            <kbd className="rounded border border-hairline bg-elevated px-1 py-0.5 font-sans text-[10px] text-ink-muted">
              Enter
            </kbd>{' '}
            to send ·{' '}
            <kbd className="rounded border border-hairline bg-elevated px-1 py-0.5 font-sans text-[10px] text-ink-muted">
              Shift + Enter
            </kbd>{' '}
            for a new line
          </p>

          {showCount && (
            <span
              className={cn('tnum text-[11px]', remaining < 0 ? 'text-[var(--critical)]' : 'text-ink-faint')}
            >
              {remaining}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
