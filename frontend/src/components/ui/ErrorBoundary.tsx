'use client'

import React from 'react'
import { RotateCcw, TriangleAlert } from 'lucide-react'

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  onError?: (error: Error, errorInfo: React.ErrorInfo) => void
}

interface ErrorBoundaryState {
  hasError: boolean
  error?: Error
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    this.props.onError?.(error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="flex flex-col items-center justify-center gap-3 p-8 text-center">
          <span
            className="grid h-11 w-11 place-items-center rounded-2xl border"
            style={{
              color: 'var(--critical)',
              borderColor: 'color-mix(in oklab, var(--critical) 30%, transparent)',
              backgroundColor: 'color-mix(in oklab, var(--critical) 10%, transparent)',
            }}
          >
            <TriangleAlert className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-ink">Something went wrong</h2>
            <p className="mt-1 max-w-sm text-[13px] text-ink-muted">
              {this.state.error?.message || 'An unexpected error occurred while rendering this view.'}
            </p>
          </div>
          <button
            onClick={() => this.setState({ hasError: false, error: undefined })}
            className="inline-flex items-center gap-2 rounded-xl border border-hairline bg-elevated px-3.5 py-2 text-[13px] font-medium text-ink transition-colors hover:border-hairline-strong"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Try again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}
