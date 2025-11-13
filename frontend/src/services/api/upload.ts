import axios from 'axios'
import { BaseApiClient } from './base'
import { PresignedUploadData, UploadProgress } from '@/types/api'
import { FileUploadError } from '@/types/errors'

export class UploadApiClient extends BaseApiClient {
  public async uploadFile<T>(
    url: string,
    file: File,
    onProgress?: (progress: UploadProgress) => void,
  ): Promise<T> {
    this.validateFile(file)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await this.client.post<T>(url, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const progress: UploadProgress = {
              loaded: progressEvent.loaded,
              total: progressEvent.total,
              percentage: Math.round((progressEvent.loaded * 100) / progressEvent.total),
            }
            onProgress(progress)
          }
        },
      })

      return response.data
    } catch (error) {
      throw new FileUploadError(`Failed to upload file: ${file.name}`, file.name)
    }
  }

  public async uploadToS3(
    presignedData: PresignedUploadData,
    file: File,
    onProgress?: (progress: UploadProgress) => void,
  ): Promise<void> {
    this.validateFile(file)

    const formData = this.createS3FormData(presignedData, file)

    try {
      await axios.post(presignedData.url, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress && progressEvent.total) {
            const progress: UploadProgress = {
              loaded: progressEvent.loaded,
              total: progressEvent.total,
              percentage: Math.round((progressEvent.loaded * 100) / progressEvent.total),
            }
            onProgress(progress)
          }
        },
      })
    } catch (error) {
      throw new FileUploadError(`Failed to upload file to S3: ${file.name}`, file.name)
    }
  }

  public async uploadChunked<T>(
    url: string,
    file: File,
    chunkSize: number,
    onProgress?: (progress: UploadProgress) => void,
  ): Promise<T> {
    this.validateFile(file)

    const totalChunks = Math.ceil(file.size / chunkSize)
    let uploadedBytes = 0

    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * chunkSize
      const end = Math.min(start + chunkSize, file.size)
      const chunk = file.slice(start, end)

      await this.uploadChunk(url, chunk, chunkIndex, totalChunks, file.name)

      uploadedBytes += chunk.size

      if (onProgress) {
        const progress: UploadProgress = {
          loaded: uploadedBytes,
          total: file.size,
          percentage: Math.round((uploadedBytes * 100) / file.size),
        }
        onProgress(progress)
      }
    }

    // Finalize upload
    return this.finalizeChunkedUpload<T>(url, file.name, totalChunks)
  }

  private validateFile(file: File): void {
    if (!file) {
      throw new FileUploadError('No file provided')
    }

    if (file.size === 0) {
      throw new FileUploadError('File is empty', file.name)
    }
  }

  private createS3FormData(presignedData: PresignedUploadData, file: File): FormData {
    const formData = new FormData()

    // Add presigned fields first
    Object.entries(presignedData.fields).forEach(([key, value]) => {
      formData.append(key, String(value))
    })

    // Add file last
    formData.append('file', file)

    return formData
  }

  private async uploadChunk(
    url: string,
    chunk: Blob,
    chunkIndex: number,
    totalChunks: number,
    fileName: string,
  ): Promise<void> {
    const formData = new FormData()
    formData.append('chunk', chunk)
    formData.append('chunkIndex', chunkIndex.toString())
    formData.append('totalChunks', totalChunks.toString())
    formData.append('fileName', fileName)

    try {
      await this.client.post(`${url}/chunk`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
    } catch (error) {
      throw new FileUploadError(
        `Failed to upload chunk ${chunkIndex + 1}/${totalChunks} for file: ${fileName}`,
        fileName,
      )
    }
  }

  private async finalizeChunkedUpload<T>(
    url: string,
    fileName: string,
    totalChunks: number,
  ): Promise<T> {
    try {
      return await this.post<T>(`${url}/finalize`, {
        fileName,
        totalChunks,
      })
    } catch (error) {
      throw new FileUploadError(`Failed to finalize upload for file: ${fileName}`, fileName)
    }
  }
}
