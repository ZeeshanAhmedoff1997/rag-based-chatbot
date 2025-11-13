'use client'

import { Suspense } from 'react'
import { AuthLayout } from '@/components/Auth/AuthLayout'
import { RegisterForm } from '@/components/Auth/RegisterForm'
import { ROUTES } from '@/lib/constants'

function RegisterPageContent() {
  return (
    <AuthLayout
      title="Join Eloquent AI"
      subtitle="Create your account to start intelligent conversations"
      footerText="Already have an account?"
      footerLink={{
        text: "Sign in here",
        href: ROUTES.LOGIN
      }}
    >
      <RegisterForm />
    </AuthLayout>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    }>
      <RegisterPageContent />
    </Suspense>
  )
}
