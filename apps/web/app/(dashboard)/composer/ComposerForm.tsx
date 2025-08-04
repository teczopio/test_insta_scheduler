'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import MediaDropzone from '@/components/composer/MediaDropzone';
import CaptionEditor from '@/components/composer/CaptionEditor';
import ScheduleForm from '@/components/jobs/ScheduleForm';

interface Post {
  id: string;
  platform: 'INSTAGRAM' | 'TIKTOK';
  caption: string;
  mediaUrl: string | null;
  scheduledAt: Date | null;
  status: string;
}

interface ComposerFormProps {
  existingPost: Post | null;
}

export default function ComposerForm({ existingPost }: ComposerFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [platform, setPlatform] = useState<'INSTAGRAM' | 'TIKTOK'>(
    existingPost?.platform || 'INSTAGRAM'
  );
  const [caption, setCaption] = useState(existingPost?.caption || '');
  const [mediaUrl, setMediaUrl] = useState(existingPost?.mediaUrl || '');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [scheduledAt, setScheduledAt] = useState<Date | null>(
    existingPost?.scheduledAt || null
  );
  
  // Handle media change
  const handleMediaChange = (url: string, file: File) => {
    setMediaUrl(url);
    setMediaFile(file);
  };
  
  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!mediaUrl) {
      setError('Please upload media for your post');
      return;
    }
    
    if (!caption.trim()) {
      setError('Please add a caption for your post');
      return;
    }
    
    try {
      setIsSubmitting(true);
      setError(null);
      
      // Prepare post data
      const postData = {
        id: existingPost?.id,
        platform,
        caption,
        mediaUrl,
        scheduledAt: scheduledAt ? scheduledAt.toISOString() : null,
      };
      
      // Send to API
      const response = await fetch('/api/posts/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(postData),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to save post');
      }
      
      // Redirect to calendar view
      router.push('/dashboard/calendar');
      router.refresh();
      
    } catch (err) {
      console.error('Error saving post:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while saving your post');
      setIsSubmitting(false);
    }
  };
  
  // Handle delete post
  const handleDelete = async () => {
    if (!existingPost?.id) return;
    
    if (!confirm('Are you sure you want to delete this post?')) {
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      const response = await fetch(`/api/posts/delete?id=${existingPost.id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete post');
      }
      
      // Redirect to calendar view
      router.push('/dashboard/calendar');
      router.refresh();
      
    } catch (err) {
      console.error('Error deleting post:', err);
      setError(err instanceof Error ? err.message : 'An error occurred while deleting your post');
      setIsSubmitting(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Platform selection */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Platform</h2>
        <div className="flex space-x-4">
          <label className="flex items-center">
            <input
              type="radio"
              name="platform"
              value="INSTAGRAM"
              checked={platform === 'INSTAGRAM'}
              onChange={() => setPlatform('INSTAGRAM')}
              className="mr-2"
            />
            <span className="flex items-center">
              <svg className="w-5 h-5 mr-1 text-pink-600" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
              Instagram
            </span>
          </label>
          
          <label className="flex items-center">
            <input
              type="radio"
              name="platform"
              value="TIKTOK"
              checked={platform === 'TIKTOK'}
              onChange={() => setPlatform('TIKTOK')}
              className="mr-2"
            />
            <span className="flex items-center">
              <svg className="w-5 h-5 mr-1" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-5.2 1.74 2.89 2.89 0 012.31-4.64 2.93 2.93 0 01.88.13V9.4a6.84 6.84 0 00-1-.05A6.33 6.33 0 005 20.1a6.34 6.34 0 0010.86-4.43v-7a8.16 8.16 0 004.77 1.52v-3.4a4.85 4.85 0 01-1-.1z" />
              </svg>
              TikTok
            </span>
          </label>
        </div>
      </div>
      
      {/* Media upload */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Media</h2>
        <MediaDropzone 
          onMediaChange={handleMediaChange}
          existingMediaUrl={mediaUrl}
        />
      </div>
      
      {/* Caption */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Caption</h2>
        <CaptionEditor 
          value={caption}
          onChange={setCaption}
          platform={platform}
        />
      </div>
      
      {/* Schedule */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h2 className="text-lg font-medium mb-4">Schedule</h2>
        <ScheduleForm 
          initialDate={scheduledAt || undefined}
          onSchedule={setScheduledAt}
        />
      </div>
      
      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md">
          {error}
        </div>
      )}
      
      {/* Form actions */}
      <div className="flex justify-between">
        <div>
          {existingPost && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSubmitting}
              className="bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-md"
            >
              Delete Post
            </button>
          )}
        </div>
        
        <div className="flex space-x-4">
          <button
            type="button"
            onClick={() => router.push('/dashboard/calendar')}
            disabled={isSubmitting}
            className="bg-gray-200 hover:bg-gray-300 py-2 px-4 rounded-md"
          >
            Cancel
          </button>
          
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-md"
          >
            {isSubmitting ? 'Saving...' : existingPost ? 'Update Post' : 'Create Post'}
          </button>
        </div>
      </div>
    </form>
  );
}
