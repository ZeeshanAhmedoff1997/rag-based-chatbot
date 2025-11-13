'use client'

import { AdminDocumentUpload } from '@/components/Admin/AdminDocumentUpload'
import { useAuthContext } from '@/providers/AuthProvider'
import { Button } from '@/components/ui/Button'
import { LogOut, MessageCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'

export default function AdminIngestPage() {
  const { logout, user } = useAuthContext()
  const router = useRouter()

  const handleLogout = () => {
    logout()
    router.push('/') // Redirect to chat interface
  }

  const handleGoToChat = () => {
    router.push('/') // Go to chat without logging out
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900">
      {/* Header with logout */}
      <div className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Admin Panel
              </h1>
              {user && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Welcome, {user.is_admin ? 'Admin' : 'User'}
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-3 gap-4">
              <Button
                variant="outline"
                size="sm"
                onClick={handleGoToChat}
                className="flex items-center space-x-2"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Go to Chat</span>
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="flex items-center space-x-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Document Management
          </h1>
          <p className="text-slate-600 dark:text-slate-300 mt-2">
            Upload and manage documents for the RAG knowledge base
          </p>
        </div>
        
        <AdminDocumentUpload />
      </div>
    </div>
  )
}

