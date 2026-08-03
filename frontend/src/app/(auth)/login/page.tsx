'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { AuthLayout } from '@/components/Auth/AuthLayout'
import { LoginForm } from '@/components/Auth/LoginForm'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { ROUTES } from '@/lib/constants'

function LoginPageContent() {
  const searchParams = useSearchParams()
  // Only same-origin relative paths are honoured, so `next` can't be used
  // to bounce a signed-in user off to another site.
  const next = searchParams.get('next')
  const redirectTo = next && next.startsWith('/') && !next.startsWith('//') ? next : ROUTES.ADMIN

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to sync your conversations and manage the knowledge base."
      footerText="Don't have an account?"
      footerLink={{ text: 'Create one', href: ROUTES.REGISTER }}
    >
      <LoginForm redirectTo={redirectTo} />
    </AuthLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-canvas">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  )
}
