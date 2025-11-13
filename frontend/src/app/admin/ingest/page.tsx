'use client'

import { AdminDocumentUpload } from '@/components/Admin/AdminDocumentUpload'

export default function AdminIngestPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-slate-900 dark:to-blue-900">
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

