import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Image from 'next/image';

interface MediaDropzoneProps {
  onMediaChange: (url: string, file: File) => void;
  existingMediaUrl?: string;
}

export default function MediaDropzone({ onMediaChange, existingMediaUrl }: MediaDropzoneProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(existingMediaUrl);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Check file size (250MB max)
    const maxSize = 250 * 1024 * 1024; // 250MB in bytes
    if (file.size > maxSize) {
      setError(`File is too large. Maximum size is 250MB.`);
      return;
    }

    try {
      setIsUploading(true);
      setError(null);
      
      // Create a local preview
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);
      
      // Get a signed upload URL from the server
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fileName: file.name,
          contentType: file.type,
        }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to get upload URL');
      }
      
      const { uploadUrl, url } = await response.json();
      
      // Upload the file directly to storage
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });
      
      if (!uploadResponse.ok) {
        throw new Error('Failed to upload file');
      }
      
      // Call the callback with the final URL
      onMediaChange(url, file);
      setIsUploading(false);
      setUploadProgress(100);
    } catch (error) {
      console.error('Upload error:', error);
      setError(error instanceof Error ? error.message : 'Upload failed');
      setIsUploading(false);
    }
  }, [onMediaChange]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif'],
      'video/*': ['.mp4', '.mov', '.avi'],
    },
    maxFiles: 1,
  });

  const isVideo = previewUrl?.match(/\.(mp4|mov|avi)$/i);
  
  return (
    <div className="w-full">
      <div 
        {...getRootProps()} 
        className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
          ${isDragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${previewUrl ? 'h-auto' : 'h-64'}`}
      >
        <input {...getInputProps()} />
        
        {previewUrl ? (
          <div className="relative">
            {isVideo ? (
              <video 
                src={previewUrl} 
                className="mx-auto max-h-64 rounded" 
                controls
              />
            ) : (
              <Image 
                src={previewUrl} 
                alt="Preview" 
                width={300}
                height={300}
                className="mx-auto max-h-64 object-contain rounded" 
              />
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewUrl(undefined);
                onMediaChange('', new File([], ''));
              }}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full">
            <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-gray-500">
              {isDragActive ? 'Drop your media here' : 'Drag & drop your media here, or click to select'}
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Supports images and videos up to 250MB
            </p>
          </div>
        )}
      </div>
      
      {isUploading && (
        <div className="mt-4">
          <div className="w-full bg-gray-200 rounded-full h-2.5">
            <div 
              className="bg-blue-600 h-2.5 rounded-full" 
              style={{ width: `${uploadProgress}%` }}
            ></div>
          </div>
          <p className="text-sm text-gray-500 mt-1">Uploading... {uploadProgress}%</p>
        </div>
      )}
      
      {error && (
        <p className="text-red-500 text-sm mt-2">{error}</p>
      )}
    </div>
  );
}
