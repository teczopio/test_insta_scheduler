import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import ComposerForm from './ComposerForm';

interface ComposerPageProps {
  searchParams: {
    postId?: string;
  };
}

export default async function ComposerPage({ searchParams }: ComposerPageProps) {
  const session = await getServerSession();
  
  if (!session) {
    redirect('/login');
  }
  
  // If postId is provided, fetch the post
  let existingPost = null;
  if (searchParams.postId) {
    existingPost = await prisma.post.findUnique({
      where: {
        id: searchParams.postId,
        userId: session.user.id, // Ensure the post belongs to the user
      },
    });
    
    if (!existingPost) {
      // Post not found or doesn't belong to user
      redirect('/dashboard/composer');
    }
  }
  
  return (
    <div className="container mx-auto max-w-4xl">
      <h1 className="text-2xl font-bold mb-6">
        {existingPost ? 'Edit Post' : 'Create New Post'}
      </h1>
      
      <Suspense fallback={<div>Loading...</div>}>
        <ComposerForm existingPost={existingPost} />
      </Suspense>
    </div>
  );
}
