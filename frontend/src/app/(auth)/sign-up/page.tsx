'use client'

import { Suspense } from 'react'
import { AuthLayout } from '@/components/Auth/AuthLayout'
import { RegisterForm } from '@/components/Auth/RegisterForm'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { ROUTES } from '@/lib/constants'

function RegisterPageContent() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Keep your conversations across devices and pick up where you left off."
      footerText="Already have an account?"
      footerLink={{ text: 'Sign in', href: ROUTES.LOGIN }}
    >
      <RegisterForm />
    </AuthLayout>
  )
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center bg-canvas">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <RegisterPageContent />
    </Suspense>
  )
}
