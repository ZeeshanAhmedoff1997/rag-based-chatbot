'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { Bot, Sparkles } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/Card'
import { APP_CONFIG } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface AuthLayoutProps {
  children: ReactNode
  title: string
  subtitle: string
  footerText: string
  footerLink: {
    text: string
    href: string
  }
  className?: string
}

export function AuthLayout({ 
  children, 
  title, 
  subtitle, 
  footerText, 
  footerLink,
  className 
}: AuthLayoutProps) {
  return (
    <div className={cn('min-h-screen bg-gradient-to-br from-primary/5 via-base-100 to-secondary/5', className)}>
      <div className="container mx-auto px-4 py-8">
        <div className="flex min-h-screen items-center justify-center">
          <div className="w-full max-w-md space-y-8">
            {/* Header */}
            <div className="text-center">
              {/* Logo */}
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-6">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              
              {/* App Name */}
              <div className="flex items-center justify-center gap-2 mb-4">
                <h1 className="text-2xl font-bold text-base-content">
                  {APP_CONFIG.NAME}
                </h1>
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              
              {/* Title and Subtitle */}
              <h2 className="text-xl font-semibold text-base-content mb-2">
                {title}
              </h2>
              <p className="text-base-content/70">
                {subtitle}
              </p>
            </div>

            {/* Auth Form Card */}
            <Card shadow="lg" className="border border-base-300">
              <CardContent className="p-8">
                {children}
              </CardContent>
            </Card>

            {/* Footer */}
            <div className="text-center">
              <p className="text-sm text-base-content/70">
                {footerText}{' '}
                <Link 
                  href={footerLink.href}
                  className="link link-primary font-medium"
                >
                  {footerLink.text}
                </Link>
              </p>
            </div>

            {/* Features */}
            <div className="grid grid-cols-1 gap-4 text-center">
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-base-content/80">
                  Powered by Advanced AI
                </h3>
                <div className="flex justify-center space-x-6 text-xs text-base-content/60">
                  <span className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-success"></div>
                    RAG Technology
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-info"></div>
                    Real-time Chat
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="h-2 w-2 rounded-full bg-warning"></div>
                    Smart Responses
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
