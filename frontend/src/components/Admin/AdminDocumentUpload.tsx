'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, CheckCircle, XCircle, Clock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Alert } from '@/components/ui/Alert'
import { ingestService } from '@/services/ingestService'

interface UploadedFile {
  id: string
  file: File
  status: 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  error?: string
  documentId?: string
}

export function AdminDocumentUpload() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return

    setIsUploading(true)

    // Add files to state with uploading status
    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      status: 'uploading',
      progress: 0,
    }))

    setUploadedFiles(prev => [...prev, ...newFiles])

    // Upload each file
    for (const fileData of newFiles) {
      try {
        // Update progress during upload
        const documentId = await ingestService.uploadFile(
          fileData.file,
          'general', // Default category
          (progress) => {
            setUploadedFiles(prev =>
              prev.map(f =>
                f.id === fileData.id
                  ? { ...f, progress: Math.round(progress) }
                  : f
              )
            )
          }
        )

        // Mark as processing
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === fileData.id
              ? { ...f, status: 'processing', documentId, progress: 100 }
              : f
          )
        )

        // Poll the backend for actual processing status
        pollDocumentStatus(documentId, fileData.id)

      } catch (error) {
        console.error('Upload failed:', error)
        setUploadedFiles(prev =>
          prev.map(f =>
            f.id === fileData.id
              ? { 
                  ...f, 
                  status: 'error', 
                  error: error instanceof Error ? error.message : 'Upload failed' 
                }
              : f
          )
        )
      }
    }

    setIsUploading(false)
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 50 * 1024 * 1024, // 50MB
    disabled: isUploading,
  })

  const removeFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id))
  }

  const pollDocumentStatus = async (documentId: string, fileId: string) => {
    const maxAttempts = 60 // 5 minutes max (60 * 5 seconds)
    let attempts = 0

    // const poll = async () => {
    //   try {
    //     attempts++
    //     const response = await ingestService.getDocument(documentId)
        
    //     if (response.document.status === 'indexed') {
    //       // Document is ready
    //       setUploadedFiles(prev =>
    //         prev.map(f =>
    //           f.id === fileId
    //             ? { ...f, status: 'completed' }
    //             : f
    //         )
    //       )
    //     } else if (response.document.status === 'failed') {
    //       // Document processing failed
    //       setUploadedFiles(prev =>
    //         prev.map(f =>
    //           f.id === fileId
    //             ? { 
    //                 ...f, 
    //                 status: 'error', 
    //                 error: response.document.error_message || 'Processing failed' 
    //               }
    //             : f
    //         )
    //       )
    //     } else if (attempts < maxAttempts) {
    //       // Still processing, poll again in 5 seconds
    //       setTimeout(poll, 5000)
    //     } else {
    //       // Timeout - mark as error
    //       setUploadedFiles(prev =>
    //         prev.map(f =>
    //           f.id === fileId
    //             ? { 
    //                 ...f, 
    //                 status: 'error', 
    //                 error: 'Processing timeout - please check document status manually' 
    //               }
    //             : f
    //         )
    //       )
    //     }
    //   } catch (error) {
    //     console.error('Error polling document status:', error)
    //     if (attempts < maxAttempts) {
    //       // Retry on error
    //       setTimeout(poll, 5000)
    //     } else {
    //       setUploadedFiles(prev =>
    //         prev.map(f =>
    //           f.id === fileId
    //             ? { 
    //                 ...f, 
    //                 status: 'error', 
    //                 error: 'Failed to check processing status' 
    //               }
    //             : f
    //         )
    //       )
    //     }
    //   }
    // }

    // Start polling after a 2-second delay to give processing time to start
    // setTimeout(poll, 2000)
  }

  const getStatusIcon = (status: UploadedFile['status']) => {
    switch (status) {
      case 'uploading':
        return <Clock className="h-5 w-5 text-blue-500 animate-spin" />
      case 'processing':
        return <Clock className="h-5 w-5 text-yellow-500 animate-pulse" />
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />
    }
  }

  const getStatusText = (status: UploadedFile['status']) => {
    switch (status) {
      case 'uploading':
        return 'Uploading to S3...'
      case 'processing':
        return 'Processing document (chunking, embedding, indexing)...'
      case 'completed':
        return 'Indexed and ready for queries ✓'
      case 'error':
        return 'Processing failed'
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <Card className="p-8">
        <div
          {...getRootProps()}
          className={`
            border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
            ${isDragActive 
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
              : 'border-gray-300 dark:border-gray-600 hover:border-blue-400'
            }
            ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          <input {...getInputProps()} />
          <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          
          {isDragActive ? (
            <p className="text-lg text-blue-600 dark:text-blue-400">
              Drop the files here...
            </p>
          ) : (
            <div>
              <p className="text-lg text-gray-600 dark:text-gray-300 mb-2">
                Drag & drop files here, or click to select
              </p>
              <p className="text-sm text-gray-500">
                Supports PDF, TXT, DOC, DOCX (max 50MB)
              </p>
            </div>
          )}
          
          {isUploading && (
            <p className="text-sm text-blue-600 mt-2">
              Uploading files...
            </p>
          )}
        </div>
      </Card>

      {/* Upload Status */}
      {uploadedFiles.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Upload Status</h3>
          <div className="space-y-3">
            {uploadedFiles.map((fileData) => (
              <div
                key={fileData.id}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"
              >
                <div className="flex items-center space-x-3 flex-1">
                  <FileText className="h-5 w-5 text-gray-500" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                      {fileData.file.name}
                    </p>
                    <div className="flex items-center space-x-2">
                      {getStatusIcon(fileData.status)}
                      <p className="text-xs text-gray-500">
                        {getStatusText(fileData.status)}
                      </p>
                    </div>
                    
                    {/* Progress Bar */}
                    {(fileData.status === 'uploading' || fileData.status === 'processing') && (
                      <div className="mt-2">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                          <div
                            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${fileData.progress}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {fileData.progress}%
                        </p>
                      </div>
                    )}
                    
                    {/* Error Message */}
                    {fileData.error && (
                      <p className="text-xs text-red-500 mt-1">
                        {fileData.error}
                      </p>
                    )}
                    
                    {/* Document ID */}
                    {fileData.documentId && (
                      <p className="text-xs text-gray-400 mt-1">
                        ID: {fileData.documentId}
                      </p>
                    )}
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeFile(fileData.id)}
                  className="ml-2"
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Instructions */}
      <Alert variant="info" title="How it works">
        <div className="text-sm space-y-2">
          <p><strong>1. Upload:</strong> Files are uploaded directly to S3 using presigned URLs</p>
          <p><strong>2. Processing:</strong> Celery workers download and process files through the RAG pipeline</p>
          <p><strong>3. Indexing:</strong> Documents are chunked, embedded, and stored in Pinecone for retrieval</p>
          <p><strong>4. Ready:</strong> Documents become available for chat queries</p>
        </div>
      </Alert>
    </div>
  )
}
