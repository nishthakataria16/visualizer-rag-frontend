'use client';

import { useCallback, useState } from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DocumentTextIcon,
  CloudArrowUpIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import {
  FileIcon,
  FileTextIcon,
  FileType
} from 'lucide-react';
import toast from 'react-hot-toast';
import { documentAPI } from '@/lib/api';
import { formatBytes } from '@/lib/utils';
import { Progress } from '@/components/ui/progress';

interface UploadingFile {
  file: File;
  progress: number;
  status: 'uploading' | 'success' | 'error';
  error?: string;
}

export function DocumentUpload() {
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
  const queryClient = useQueryClient();

  const uploadMutation = useMutation({
    mutationFn: documentAPI.upload,
    onSuccess: async (response, file) => {
      setUploadingFiles(prev =>
        prev.map(f =>
          f.file === file
            ? { ...f, progress: 100, status: 'success' }
            : f
        )
      );

      toast.success(
        `Document uploaded: ${response.data.filename}`,
        { duration: 3000 }
      );

      // Invalidate and refetch immediately to update the document list
      await queryClient.invalidateQueries({ queryKey: ['documents'] });
      await new Promise(resolve => setTimeout(resolve, 100));
      await queryClient.refetchQueries({ queryKey: ['documents'] });

      // Clear success after 3 seconds
      setTimeout(() => {
        setUploadingFiles(prev => prev.filter(f => f.file !== file));
      }, 3000);
    },
    onError: (error: unknown, file) => {
      const errorMessage =
        error && typeof error === 'object' && 'response' in error
          ? (error.response as { data?: { detail?: string } })?.data
              ?.detail || 'Upload failed'
          : 'Upload failed';

      setUploadingFiles(prev =>
        prev.map(f =>
          f.file === file
            ? { ...f, status: 'error', error: errorMessage }
            : f
        )
      );

      toast.error(errorMessage);
    }
  });

  const onDrop = useCallback(
    (acceptedFiles: File[], fileRejections: FileRejection[]) => {
      // Handle rejected files
      fileRejections.forEach(({ file, errors }) => {
        errors.forEach((error) => {
          if (error.code === 'file-too-large') {
            toast.error(
              `${file.name} is too large. Maximum size is 50MB.`
            );
          } else if (error.code === 'file-invalid-type') {
            toast.error(
              `${file.name} is not a supported file type.`
            );
          }
        });
      });

      // Process accepted files
      acceptedFiles.forEach(file => {
        // Validate file type (double-check)
        const allowedTypes = [
          'application/pdf',
          'text/plain',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];

        if (!allowedTypes.includes(file.type)) {
          toast.error(
            'Unsupported file type. Please upload PDF, TXT, or DOCX files.'
          );
          return;
        }

        // Add to uploading files with simulated progress
        setUploadingFiles(prev => [
          ...prev,
          { file, progress: 0, status: 'uploading' }
        ]);

        // Simulate progress (since we don't have real progress from API)
        const progressInterval = setInterval(() => {
          setUploadingFiles(prev =>
            prev.map(f =>
              f.file === file && f.progress < 90
                ? { ...f, progress: f.progress + 10 }
                : f
            )
          );
        }, 200);

        // Start actual upload
        uploadMutation.mutate(file);

        // Clear interval after upload completes (timeout as fallback)
        setTimeout(() => clearInterval(progressInterval), 3000);
      });
    },
    [uploadMutation]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': [
        '.docx'
      ]
    },
    multiple: false,
    maxSize: 50 * 1024 * 1024, // 50MB
    disabled: uploadingFiles.some(f => f.status === 'uploading')
  });

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf':
        return <FileType className="h-5 w-5 text-red-500" />;
      case 'txt':
        return <FileTextIcon className="h-5 w-5 text-gray-500" />;
      case 'docx':
        return <FileIcon className="h-5 w-5 text-blue-500" />;
      default:
        return <DocumentTextIcon className="h-5 w-5 text-gray-400" />;
    }
  };

  const removeUploadingFile = (file: File) => {
    setUploadingFiles(prev => prev.filter(f => f.file !== file));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-gray-900">
          Upload Document
        </h3>
        <span className="text-[10px] text-gray-500">Max 50MB</span>
      </div>

      {/* Drop Zone */}
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed rounded-lg p-3 text-center
          cursor-pointer transition-all duration-200
          ${
            isDragActive
              ? 'border-blue-500 bg-blue-50 scale-[1.02]'
              : uploadingFiles.some(f => f.status === 'uploading')
              ? 'border-gray-300 bg-gray-50 cursor-not-allowed'
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
          }
        `}
      >
        <input {...getInputProps()} />

        <div className="flex flex-col items-center space-y-2">
          {uploadingFiles.some(f => f.status === 'uploading') ? (
            <div className="animate-pulse">
              <CloudArrowUpIcon className="h-7 w-7 text-blue-500" />
            </div>
          ) : (
            <div
              className={`p-2 rounded-full transition-colors ${
                isDragActive ? 'bg-blue-100' : 'bg-gray-100'
              }`}
            >
              <CloudArrowUpIcon
                className={`h-6 w-6 ${
                  isDragActive ? 'text-blue-600' : 'text-gray-400'
                }`}
              />
            </div>
          )}

          <div className="space-y-0.5">
            {uploadingFiles.some(f => f.status === 'uploading') ? (
              <p className="text-xs font-medium text-gray-700">
                Uploading...
              </p>
            ) : isDragActive ? (
              <p className="text-xs font-medium text-blue-600">
                Drop the file here
              </p>
            ) : (
              <>
                <p className="text-xs text-gray-600">
                  <span className="font-semibold text-blue-600 hover:text-blue-700">
                    Click to upload
                  </span>{' '}
                  or drag and drop
                </p>
                <p className="text-[10px] text-gray-500">
                  PDF, TXT, or DOCX files
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Supported Formats */}
      <div className="flex items-center justify-center space-x-3 text-[10px]">
        <div className="flex items-center space-x-0.5 text-gray-500">
          <FileType className="h-3 w-3 text-red-500" />
          <span>PDF</span>
        </div>
        <div className="flex items-center space-x-0.5 text-gray-500">
          <FileTextIcon className="h-3 w-3 text-gray-500" />
          <span>TXT</span>
        </div>
        <div className="flex items-center space-x-0.5 text-gray-500">
          <FileIcon className="h-3 w-3 text-blue-500" />
          <span>DOCX</span>
        </div>
      </div>

      {/* Upload Progress */}
      {uploadingFiles.length > 0 && (
        <div className="space-y-1.5">
          {uploadingFiles.map(({ file, progress, status, error }) => (
            <div
              key={file.name}
              className="bg-white border border-gray-200 rounded-lg p-2"
            >
              <div className="flex items-start space-x-2">
                <div className="flex-shrink-0 mt-0.5">
                  {getFileIcon(file.name)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-gray-900 truncate">
                      {file.name}
                    </p>
                    {status === 'success' && (
                      <CheckCircleIcon className="h-4 w-4 text-green-500" />
                    )}
                    {status === 'error' && (
                      <XCircleIcon className="h-4 w-4 text-red-500" />
                    )}
                    {status === 'uploading' && (
                      <button
                        onClick={() => removeUploadingFile(file)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <XCircleIcon className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <p className="text-[10px] text-gray-500 mt-0.5">
                    {formatBytes(file.size)}
                  </p>

                  {status === 'uploading' && (
                    <div className="mt-1.5">
                      <Progress value={progress} className="h-1" />
                      <p className="text-[10px] text-gray-500 mt-0.5">
                        {progress}% uploaded
                      </p>
                    </div>
                  )}

                  {status === 'success' && (
                    <p className="text-[10px] text-green-600 mt-0.5">
                      Upload complete
                    </p>
                  )}

                  {status === 'error' && error && (
                    <p className="text-[10px] text-red-600 mt-0.5">{error}</p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
