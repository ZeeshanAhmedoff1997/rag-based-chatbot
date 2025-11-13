"use client"

import { useState, useRef, useEffect } from 'react'
import { Send, Paperclip, Mic, Square } from 'lucide-react'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

interface ChatInputProps {
  onSendMessage: (message: string) => void
  disabled?: boolean
  isLoading?: boolean
  error?: string
  placeholder?: string
  maxLength?: number
}

export function ChatInput({
  onSendMessage,
  disabled = false,
  isLoading = false,
  error,
  placeholder = "Type your message...",
  maxLength = 4000,
}: ChatInputProps) {
  const [message, setMessage] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [message])

  // Focus textarea on mount
  useEffect(() => {
    if (textareaRef.current && !disabled) {
      textareaRef.current.focus()
    }
  }, [disabled])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!message.trim() || disabled || isLoading) return
    
    onSendMessage(message.trim())
    setMessage('')
    
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const handleFileUpload = () => {
    // TODO: Implement file upload
    console.log('File upload clicked')
  }

  const handleVoiceRecord = () => {
    // TODO: Implement voice recording
    setIsRecording(!isRecording)
    console.log('Voice record clicked')
  }

  const canSend = message.trim().length > 0 && !disabled && !isLoading
  const remainingChars = maxLength - message.length

  return (
    <div className="border-t border-gray-100 bg-white spacing-section">
      {/* Error Message */}
      {error && (
        <div className="px-4 py-2 bg-error/10 border-b border-error/20 mb-4 mx-auto max-w-4xl">
          <p className="text-sm text-error">{error}</p>
        </div>
      )}

      {/* Input Container */}
      <div className="max-w-4xl mx-auto">
        <form onSubmit={handleSubmit} className="card-clean p-6">
          <div className="flex items-end gap-4">
            {/* File Upload Button */}
            <button
              type="button"
              onClick={handleFileUpload}
              disabled={disabled}
              className="p-3 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-xl transition-all duration-200 flex-shrink-0"
              title="Attach file"
            >
              <Paperclip className="h-5 w-5" />
            </button>

            {/* Message Input */}
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type your message..."
                disabled={disabled}
                maxLength={maxLength}
                rows={1}
                className={`
                  input-outstanding w-full resize-none min-h-[3.5rem] max-h-32 pr-16 text-lg leading-relaxed
                  ${error ? 'border-red-300 focus:border-red-500' : ''}
                  ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              />

            {/* Character Count */}
            {message.length > maxLength * 0.8 && (
              <div className={`
                absolute bottom-2 right-2 text-xs
                ${remainingChars < 0 ? 'text-error' : 'text-base-content/50'}
              `}>
                {remainingChars}
              </div>
            )}
          </div>

          {/* Voice Record Button */}
          <button
            type="button"
            onClick={handleVoiceRecord}
            disabled={disabled}
            className={`
              btn btn-circle btn-sm flex-shrink-0
              ${isRecording ? 'btn-error' : 'btn-ghost'}
            `}
            title={isRecording ? 'Stop recording' : 'Voice message'}
          >
            {isRecording ? (
              <Square className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>

            {/* Send Button */}
            <button
              type="submit"
              disabled={!canSend}
              className={`
                p-4 rounded-xl flex-shrink-0 transition-all duration-200 font-semibold
                ${canSend 
                  ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:shadow-lg hover:scale-105' 
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }
              `}
              title="Send message"
            >
              {isLoading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </button>
          </div>
        </form>

        {/* Helper Text */}
        <div className="flex items-center justify-between mt-4 px-2">
          <span className="text-sm text-gray-500">Press Enter to send, Shift+Enter for new line</span>
          {isRecording && (
            <span className="flex items-center gap-2 text-red-500 font-medium">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
              Recording...
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
