import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { Platform, PostStatus } from '@prisma/client';
import { z } from 'zod';
import * as tiktok from '@/lib/platform/tiktok';
import * as instagram from '@/lib/platform/instagram';
import { sendSuccessNotification, sendFailureNotification } from '@/lib/mailer';

// Validate the request body
const publishPostSchema = z.object({
  postId: z.string().min(1),
});

/**
 * Phase 2: Direct publishing to social platforms
 * This endpoint handles manual publishing of posts to Instagram and TikTok
 */
export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession();
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    const result = publishPostSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: result.error.format() },
        { status: 400 }
      );
    }

    const { postId } = result.data;
    const userId = session.user.id;

    // Get the post
    const post = await prisma.post.findFirst({
      where: {
        id: postId,
        userId,
      },
    });

    if (!post) {
      return NextResponse.json(
        { error: 'Post not found' },
        { status: 404 }
      );
    }

    // Check if post is already published
    if (post.status === PostStatus.PUBLISHED) {
      return NextResponse.json(
        { error: 'Post is already published' },
        { status: 400 }
      );
    }

    let platformPostId: string | undefined;

    // Publish to the appropriate platform
    try {
      if (post.platform === Platform.TIKTOK) {
        platformPostId = await tiktok.uploadVideo(userId, post.mediaUrl, post.caption);
      } else if (post.platform === Platform.INSTAGRAM) {
        // Determine if it's an image or video based on the media URL
        const isVideo = post.mediaUrl.toLowerCase().endsWith('.mp4') || 
                        post.mediaUrl.toLowerCase().endsWith('.mov');
        
        if (isVideo) {
          platformPostId = await instagram.postVideo(userId, post.mediaUrl, post.caption);
        } else {
          platformPostId = await instagram.postImage(userId, post.mediaUrl, post.caption);
        }
      }

      // Update the post status
      await prisma.post.update({
        where: { id: postId },
        data: {
          status: PostStatus.PUBLISHED,
          publishedAt: new Date(),
          platformPostId,
        },
      });

      // Send success notification
      await sendSuccessNotification(
        session.user.email,
        post.platform,
        post.id,
        platformPostId
      );

      return NextResponse.json({
        success: true,
        platformPostId,
      });
    } catch (error) {
      console.error(`Failed to publish to ${post.platform}:`, error);
      
      // Update post status to failed
      await prisma.post.update({
        where: { id: postId },
        data: {
          status: PostStatus.FAILED,
        },
      });

      // Send failure notification
      await sendFailureNotification(
        session.user.email,
        post.platform,
        error instanceof Error ? error.message : String(error),
        post.id
      );

      return NextResponse.json(
        { 
          error: `Failed to publish to ${post.platform}`, 
          message: error instanceof Error ? error.message : 'Unknown error' 
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Publish error:', error);
    return NextResponse.json(
      { error: 'Failed to publish post', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
