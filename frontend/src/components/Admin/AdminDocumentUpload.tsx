'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { useQueryClient } from '@tanstack/react-query'
import { CloudUpload, FileText, X } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { StatusBadge } from '@/components/ui/Badge'
import { ingestService } from '@/services/ingestService'
import { cn, formatFileSize } from '@/lib/utils'

interface UploadedFile {
  id: string
  file: File
  status: 'uploading' | 'processing' | 'completed' | 'error'
  progress: number
  error?: string
  documentId?: string
}

const POLL_INTERVAL_MS = 4000
const MAX_POLL_ATTEMPTS = 75 // ~5 minutes

export function AdminDocumentUpload() {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const queryClient = useQueryClient()
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  // Any poll still in flight when this unmounts must not keep firing
  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  const patchFile = useCallback((id: string, patch: Partial<UploadedFile>) => {
    setUploadedFiles((files) => files.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }, [])

  const pollDocumentStatus = useCallback(
    (documentId: string, fileId: string, attempt = 0) => {
      const timer = setTimeout(async () => {
        try {
          const response = await ingestService.getDocument(documentId)

          if (response.status === 'indexed') {
            patchFile(fileId, { status: 'completed' })
            queryClient.invalidateQueries({ queryKey: ['admin'] })
            return
          }

          if (response.status === 'failed') {
            patchFile(fileId, {
              status: 'error',
              error: response.error_message || 'Processing failed',
            })
            queryClient.invalidateQueries({ queryKey: ['admin'] })
            return
          }

          if (attempt < MAX_POLL_ATTEMPTS) {
            pollDocumentStatus(documentId, fileId, attempt + 1)
          } else {
            patchFile(fileId, {
              status: 'error',
              error: 'Timed out waiting for indexing — check the worker logs',
            })
          }
        } catch {
          if (attempt < MAX_POLL_ATTEMPTS) {
            pollDocumentStatus(documentId, fileId, attempt + 1)
          } else {
            patchFile(fileId, { status: 'error', error: 'Could not read processing status' })
          }
        }
      }, POLL_INTERVAL_MS)

      timers.current.push(timer)
    },
    [patchFile, queryClient]
  )

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return

      setIsUploading(true)

      const newFiles: UploadedFile[] = acceptedFiles.map((file) => ({
        id: `${Date.now()}-${file.name}`,
        file,
        status: 'uploading',
        progress: 0,
      }))

      setUploadedFiles((files) => [...files, ...newFiles])

      for (const entry of newFiles) {
        try {
          const documentId = await ingestService.uploadFile(entry.file, 'general', (progress) =>
            patchFile(entry.id, { progress: Math.round(progress) })
          )

          patchFile(entry.id, { status: 'processing', documentId, progress: 100 })
          queryClient.invalidateQueries({ queryKey: ['admin'] })
          pollDocumentStatus(documentId, entry.id)
        } catch (error) {
          patchFile(entry.id, {
            status: 'error',
            error: error instanceof Error ? error.message : 'Upload failed',
          })
        }
      }

      setIsUploading(false)
    },
    [patchFile, pollDocumentStatus, queryClient]
  )

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    maxSize: 50 * 1024 * 1024,
    disabled: isUploading,
  })

  const removeFile = (id: string) => {
    setUploadedFiles((files) => files.filter((f) => f.id !== id))
  }

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          'panel edge-light group relative cursor-pointer rounded-[var(--radius-panel)] p-10 text-center',
          'transition-all duration-300',
          isDragActive && !isDragReject && 'accent-glow scale-[1.005]',
          isDragReject && 'border-[color-mix(in_oklab,var(--critical)_50%,transparent)]',
          isUploading && 'pointer-events-none opacity-60'
        )}
      >
        <input {...getInputProps()} />

        <span
          className={cn(
            'mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-hairline bg-elevated',
            'transition-transform duration-300 group-hover:-translate-y-0.5'
          )}
        >
          <CloudUpload
            className={cn(
              'h-6 w-6 transition-colors',
              isDragActive ? 'text-accent' : 'text-ink-muted'
            )}
          />
        </span>

        <p className="mt-4 text-[15px] font-medium text-ink">
          {isDragActive ? 'Drop to upload' : 'Drag files here, or click to browse'}
        </p>
        <p className="mt-1.5 text-[13px] text-ink-muted">
          PDF, TXT, MD, DOC or DOCX — up to 50 MB each
        </p>

        <p className="mt-5 text-[12px] leading-relaxed text-ink-faint">
          Files upload straight to S3, then a worker chunks, embeds and indexes them into Pinecone.
        </p>
      </div>

      {uploadedFiles.length > 0 && (
        <Card title="Upload queue" subtitle={`${uploadedFiles.length} file(s) this session`}>
          <ul className="space-y-2.5">
            {uploadedFiles.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-3 rounded-xl border border-hairline bg-elevated/40 p-3"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-hairline bg-elevated">
                  <FileText className="h-4 w-4 text-ink-muted" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-[13px] font-medium text-ink">{entry.file.name}</p>
                    <StatusBadge status={entry.status} size="sm" />
                  </div>

                  <p className="mt-0.5 text-[11px] text-ink-faint">
                    {formatFileSize(entry.file.size)}
                    {entry.error ? ` · ${entry.error}` : ''}
                  </p>

                  {(entry.status === 'uploading' || entry.status === 'processing') && (
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className={cn(
                          'h-full rounded-full bg-accent transition-[width] duration-300',
                          entry.status === 'processing' && 'animate-pulse'
                        )}
                        style={{ width: `${entry.status === 'processing' ? 100 : entry.progress}%` }}
                      />
                    </div>
                  )}
                </div>

                <button
                  onClick={() => removeFile(entry.id)}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-elevated hover:text-ink"
                  aria-label={`Remove ${entry.file.name}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
