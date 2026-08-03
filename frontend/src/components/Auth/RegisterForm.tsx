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
import { useRegister } from '@/hooks/useAuth'
import { signUpSchema, type SignUpFormData } from '@/lib/validators'
import { ROUTES } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface RegisterFormProps {
  onSuccess?: () => void
  redirectTo?: string
  className?: string
}

/** Scores a password 0–5 and maps it onto the reserved status colours. */
function scorePassword(password: string) {
  if (!password) return { percent: 0, label: '', color: 'var(--ink-faint)' }

  let score = 0
  if (password.length >= 8) score++
  if (/[a-z]/.test(password)) score++
  if (/[A-Z]/.test(password)) score++
  if (/\d/.test(password)) score++
  if (/[^a-zA-Z\d]/.test(password)) score++

  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong']
  const colors = [
    'var(--critical)',
    'var(--critical)',
    'var(--warning)',
    'var(--serious)',
    'var(--good)',
  ]

  return {
    percent: (score / 5) * 100,
    label: labels[score - 1] || '',
    color: colors[score - 1] || 'var(--critical)',
  }
}

export function RegisterForm({
  onSuccess,
  redirectTo = ROUTES.HOME,
  className,
}: RegisterFormProps) {
  const router = useRouter()
  const registerAccount = useRegister()
  const [showPassword, setShowPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<SignUpFormData>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: '', password: '', confirmPassword: '' },
  })

  const password = watch('password')
  const strength = scorePassword(password)
  const pending = isSubmitting || registerAccount.isPending

  const onSubmit = async (data: SignUpFormData) => {
    try {
      await registerAccount.mutateAsync({ email: data.email, password: data.password })

      if (onSuccess) onSuccess()
      else router.push(redirectTo)

      reset()
    } catch (err) {
      console.error('Registration failed:', err)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={cn('space-y-5', className)} noValidate>
      {registerAccount.error && (
        <Alert
          variant="error"
          title="Could not create account"
          description={
            registerAccount.error.message || 'That email may already be registered.'
          }
        />
      )}

      <FormField label="Email address" htmlFor="register-email">
        <Input
          {...register('email')}
          id="register-email"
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
        htmlFor="register-password"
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
          id="register-password"
          type={showPassword ? 'text' : 'password'}
          placeholder="At least 8 characters"
          startIcon={Lock}
          error={errors.password?.message}
          autoComplete="new-password"
          disabled={pending}
        />

        {password && (
          <div className="mt-2">
            <div className="h-1 w-full overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full rounded-full transition-[width,background-color] duration-300"
                style={{ width: `${strength.percent}%`, background: strength.color }}
              />
            </div>
            {/* The label carries the meaning — colour only reinforces it */}
            <p className="mt-1 text-[11px]" style={{ color: strength.color }}>
              {strength.label}
            </p>
          </div>
        )}
      </FormField>

      <FormField label="Confirm password" htmlFor="confirm-password">
        <Input
          {...register('confirmPassword')}
          id="confirm-password"
          type={showPassword ? 'text' : 'password'}
          placeholder="Repeat your password"
          startIcon={Lock}
          error={errors.confirmPassword?.message}
          autoComplete="new-password"
          disabled={pending}
        />
      </FormField>

      <Button type="submit" variant="primary" size="lg" fullWidth loading={pending}>
        Create account
      </Button>

      <p className="text-center text-[11px] leading-relaxed text-ink-faint">
        Your existing guest conversations move across to the new account.
      </p>
    </form>
  )
}
