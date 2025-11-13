'use client'

import { Suspense } from 'react'
import { AuthLayout } from '@/components/Auth/AuthLayout'
import { LoginForm } from '@/components/Auth/LoginForm'
import { ROUTES } from '@/lib/constants'

function LoginPageContent() {
  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to continue your AI-powered conversations"
      footerText="Don't have an account?"
      footerLink={{
        text: "Sign up here",
        href: ROUTES.REGISTER
      }}
    >
      <LoginForm />
    </AuthLayout>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading loading-spinner loading-lg"></div>
      </div>
    }>
      <LoginPageContent />
    </Suspense>
  )
}
