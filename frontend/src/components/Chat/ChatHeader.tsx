"use client"

import { Menu, Plus, User, Sparkles } from 'lucide-react'
import Link from 'next/link'
import type { AnonymousUser, AnonymousSession } from '@/types/api'

interface ChatHeaderProps {
  user: AnonymousUser | null
  currentSession?: AnonymousSession
  onMenuClick: () => void
  onNewSession: () => void
}

export function ChatHeader({ 
  user, 
  currentSession, 
  onMenuClick, 
  onNewSession 
}: ChatHeaderProps) {
  return (
    <header className="flex items-center justify-between px-8 py-6 bg-white border-b border-gray-100 shadow-sm">
      {/* Left Section */}
      <div className="flex items-center gap-3">
        {/* Mobile Menu Button */}
        <button
          onClick={onMenuClick}
          className="p-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Session Title */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-linear-to-r from-blue-500 to-purple-600 rounded-xl">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gradient truncate">
                {currentSession?.title || 'Conversation 1'}
              </h1>
              {currentSession && (
                <p className="text-sm text-gray-500 mt-1">
                  Started {new Date(currentSession.created_at).toLocaleDateString()}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-3">
        {/* Authentication Buttons for Anonymous Users */}
        {user?.is_anonymous && (
          <>
            <Link 
              href="/login"
              className="flex items-center gap-2 px-4 py-2 bg-linear-to-r from-blue-500 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg transition-all duration-200 hover:scale-105 text-sm"
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
            <Link 
              href="/sign-up"
              className="flex items-center gap-2 px-4 py-2 bg-linear-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:shadow-lg transition-all duration-200 hover:scale-105 text-sm"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create Account</span>
            </Link>
          </>
        )}

        {/* New Chat Button */}
        <button
          onClick={onNewSession}
          className="flex items-center gap-2 px-6 py-3 bg-linear-to-r from-green-500 to-teal-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 hover:scale-105"
          title="Start new conversation"
        >
          <Plus className="h-5 w-5" />
          <span className="hidden sm:inline">New Chat</span>
        </button>

        {/* User Avatar/Menu for Authenticated Users */}
        {!user?.is_anonymous && (
          <div className="relative">
            <button
              className="w-10 h-10 rounded-full bg-linear-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold hover:shadow-lg transition-all duration-200"
              title="User Menu"
            >
              <User className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
