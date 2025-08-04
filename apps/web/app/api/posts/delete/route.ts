import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { z } from 'zod';

// Validate the request query
const deletePostSchema = z.object({
  id: z.string().uuid(),
});

export async function DELETE(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse and validate request query
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    const result = deletePostSchema.safeParse({ id });
    
    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: result.error.format() },
        { status: 400 }
      );
    }

    // Check if post exists and belongs to the user
    const post = await prisma.post.findUnique({
      where: {
        id: result.data.id,
      },
    });

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    if (post.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Delete associated jobs first
    await prisma.scheduleJob.deleteMany({
      where: {
        postId: result.data.id,
      },
    });

    // Delete the post
    await prisma.post.delete({
      where: {
        id: result.data.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Post deleted successfully',
    });
  } catch (error) {
    console.error('Delete post error:', error);
    return NextResponse.json(
      { error: 'Failed to delete post', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
