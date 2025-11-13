'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Mail, Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Alert } from '@/components/ui/Alert'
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
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const onSubmit = async (data: LoginFormData, event?: React.BaseSyntheticEvent) => {
    // Prevent default form submission
    event?.preventDefault()
    
    try {
      await loginUser.mutateAsync({
        email: data.email,
        password: data.password,
      })
      if (onSuccess) {
        onSuccess()
      } else {
        router.push(redirectTo)
      }
      
      reset()
    } catch (err) {
      console.error('Login failed:', err)
    }
  }

  const togglePasswordVisibility = (e: React.MouseEvent) => {
    e.preventDefault()
    setShowPassword(!showPassword)
  }

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    handleSubmit(onSubmit)(event)
  }

  return (
    <form 
      onSubmit={handleFormSubmit}
      className={cn('space-y-6', className)}
      noValidate
    >
      {loginUser.error && (
        <Alert 
          variant="error" 
          title="Login Failed" 
          description={loginUser.error.message || 'An error occurred during login'} 
        />
      )}

      <div className="space-y-4">
        {/* Email Field */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium">Email Address</span>
          </label>
          <Input
            {...register('email')}
            type="email"
            placeholder="Enter your email"
            startIcon={Mail}
            error={errors.email?.message}
            autoComplete="email"
            disabled={isSubmitting || loginUser.isPending}
          />
          {errors.email && (
            <label className="label">
              <span className="label-text-alt text-error">{errors.email.message}</span>
            </label>
          )}
        </div>

        {/* Password Field */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium">Password</span>
          </label>
          <div className="relative">
            <Input
              {...register('password')}
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              startIcon={Lock}
              error={errors.password?.message}
              autoComplete="current-password"
              disabled={isSubmitting || loginUser.isPending}
            />
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/60 hover:text-base-content transition-colors"
              disabled={isSubmitting || loginUser.isPending}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <label className="label">
              <span className="label-text-alt text-error">{errors.password.message}</span>
            </label>
          )}
        </div>
      </div>

      {/* Forgot Password Link */}
      <div className="text-right">
        <button
          type="button"
          className="link link-primary text-sm"
          onClick={(e) => {
            e.preventDefault()
            // TODO: Implement forgot password
            console.log('Forgot password clicked')
          }}
        >
          Forgot your password?
        </button>
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isSubmitting || loginUser.isPending}
        disabled={isSubmitting || loginUser.isPending}
      >
        Sign In
      </Button>

      {/* Demo Credentials (for development) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-4 p-3 bg-base-200 rounded-lg">
          <p className="text-xs text-base-content/70 mb-2">Demo Credentials:</p>
          <p className="text-xs font-mono">admin@eloquent.ai / password123</p>
        </div>
      )}
    </form>
  )
}
