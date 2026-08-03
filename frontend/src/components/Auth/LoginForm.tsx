'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Alert } from '@/components/ui/Alert'
import { FormField } from './FormField'
import { useLogin } from '@/hooks/useAuth'
import { loginSchema, type LoginFormData } from '@/lib/validators'
import { ROUTES } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface LoginFormProps {
  onSuccess?: () => void
  redirectTo?: string
  className?: string
}

export function LoginForm({ onSuccess, redirectTo = ROUTES.ADMIN, className }: LoginFormProps) {
  const router = useRouter()
  const loginUser = useLogin()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const pending = isSubmitting || loginUser.isPending

  const onSubmit = async (data: LoginFormData) => {
    try {
      await loginUser.mutateAsync({ email: data.email, password: data.password })

      if (onSuccess) onSuccess()
      else router.push(redirectTo)

      reset()
    } catch (err) {
      console.error('Login failed:', err)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn('space-y-5', className)} noValidate>
      {loginUser.error && (
        <Alert
          variant="error"
          title="Could not sign in"
          description={loginUser.error.message || 'Check your email and password, then try again.'}
        />
      )}

      <FormField label="Email address" htmlFor="email">
        <Input
          {...register('email')}
          id="email"
          type="email"
          placeholder="you@company.com"
          startIcon={Mail}
          error={errors.email?.message}
          autoComplete="email"
          disabled={pending}
        />
      </FormField>

      <FormField
        label="Password"
        htmlFor="password"
        hint={
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="flex items-center gap-1 text-[12px] text-ink-faint transition-colors hover:text-ink-secondary"
          >
            {showPassword ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
            {showPassword ? 'Hide' : 'Show'}
          </button>
        }
      >
        <Input
          {...register('password')}
          id="password"
          type={showPassword ? 'text' : 'password'}
          placeholder="••••••••"
          startIcon={Lock}
          error={errors.password?.message}
          autoComplete="current-password"
          disabled={pending}
        />
      </FormField>

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
        Sign in
      </Button>

      {process.env.NODE_ENV === 'development' && (
        <div className="rounded-xl border border-hairline bg-elevated/50 px-3.5 py-3">
          <p className="text-[11px] font-medium uppercase tracking-[0.07em] text-ink-faint">
            Development
          </p>
          <p className="mt-1.5 font-mono text-[12px] text-ink-secondary">
            admin@company.com / admin123
          </p>
        </div>
      )}
    </form>
  )
}
