'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff, Mail, Lock, User } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Alert } from '@/components/ui/Alert'
import { LoadingSpinner } from '@/components/ui/LoadingScreen'
import { useAuthStore } from '@/store/authStore'
import { registerSchema, type RegisterFormData } from '@/lib/validators'
import { ROUTES } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface RegisterFormProps {
  onSuccess?: () => void
  redirectTo?: string
  className?: string
}

export function RegisterForm({ onSuccess, redirectTo = ROUTES.DASHBOARD, className }: RegisterFormProps) {
  const router = useRouter()
  const registerUser = useAuthStore((state) => state.register)
  const isLoading = useAuthStore((state) => state.isLoading)
  const error = useAuthStore((state) => state.error)
  const clearError = useAuthStore((state) => state.clearError)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      username: '',
    },
  })

  const password = watch('password')

  const onSubmit = async (data: RegisterFormData) => {
    try {
      clearError()
      await registerUser(data.email, data.password, data.username)
      
      // Success callback or redirect
      if (onSuccess) {
        onSuccess()
      } else {
        router.push(redirectTo)
      }
      
      reset()
    } catch (err) {
      // Error is handled by useAuth hook
      console.error('Registration failed:', err)
    }
  }

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword)
  }

  const getPasswordStrength = (password: string): { strength: number; label: string; color: string } => {
    if (!password) return { strength: 0, label: '', color: '' }
    
    let strength = 0
    if (password.length >= 8) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/\d/.test(password)) strength++
    if (/[^a-zA-Z\d]/.test(password)) strength++

    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong']
    const colors = ['error', 'warning', 'warning', 'info', 'success']
    
    return {
      strength: (strength / 5) * 100,
      label: labels[strength - 1] || '',
      color: colors[strength - 1] || 'error'
    }
  }

  const passwordStrength = getPasswordStrength(password)

  return (
    <form 
      onSubmit={handleSubmit(onSubmit)} 
      className={cn('space-y-6', className)}
      noValidate
    >
      {error && (
        <Alert variant="error" title="Registration Failed" description={error} />
      )}

      <div className="space-y-4">
        {/* Username Field */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium">Username</span>
          </label>
          <Input
            {...register('username')}
            type="text"
            placeholder="Choose a username"
            startIcon={User}
            error={errors.username?.message}
            autoComplete="username"
            disabled={isSubmitting || isLoading}
          />
          {errors.username && (
            <label className="label">
              <span className="label-text-alt text-error">{errors.username.message}</span>
            </label>
          )}
        </div>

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
            disabled={isSubmitting || isLoading}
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
              placeholder="Create a password"
              startIcon={Lock}
              error={errors.password?.message}
              autoComplete="new-password"
              disabled={isSubmitting || isLoading}
            />
            <button
              type="button"
              onClick={togglePasswordVisibility}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/60 hover:text-base-content transition-colors"
              disabled={isSubmitting || isLoading}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          
          {/* Password Strength Indicator */}
          {password && (
            <div className="mt-2">
              <div className="flex justify-between text-xs mb-1">
                <span>Password Strength</span>
                <span className={`text-${passwordStrength.color}`}>
                  {passwordStrength.label}
                </span>
              </div>
              <progress 
                className={`progress progress-${passwordStrength.color} w-full h-2`}
                value={passwordStrength.strength} 
                max="100"
              />
            </div>
          )}
          
          {errors.password && (
            <label className="label">
              <span className="label-text-alt text-error">{errors.password.message}</span>
            </label>
          )}
        </div>

        {/* Confirm Password Field */}
        <div className="form-control">
          <label className="label">
            <span className="label-text font-medium">Confirm Password</span>
          </label>
          <div className="relative">
            <Input
              {...register('confirmPassword')}
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirm your password"
              startIcon={Lock}
              error={errors.confirmPassword?.message}
              autoComplete="new-password"
              disabled={isSubmitting || isLoading}
            />
            <button
              type="button"
              onClick={toggleConfirmPasswordVisibility}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/60 hover:text-base-content transition-colors"
              disabled={isSubmitting || isLoading}
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <label className="label">
              <span className="label-text-alt text-error">{errors.confirmPassword.message}</span>
            </label>
          )}
        </div>
      </div>

      {/* Terms and Privacy */}
      <div className="text-sm text-base-content/70">
        By creating an account, you agree to our{' '}
        <button type="button" className="link link-primary">
          Terms of Service
        </button>{' '}
        and{' '}
        <button type="button" className="link link-primary">
          Privacy Policy
        </button>
        .
      </div>

      {/* Submit Button */}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        loading={isSubmitting || isLoading}
        disabled={isSubmitting || isLoading}
      >
        Create Account
      </Button>
    </form>
  )
}
