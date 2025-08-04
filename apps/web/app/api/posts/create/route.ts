import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { scheduleReminderJob, schedulePublishJob } from '@/lib/cron';
import { Platform, PostStatus } from '@prisma/client';
import { z } from 'zod';

// Validate the request body
const createPostSchema = z.object({
  platform: z.enum(['INSTAGRAM', 'TIKTOK']),
  mediaUrl: z.string().url(),
  caption: z.string().max(2200), // Instagram caption limit
  scheduledAt: z.string().datetime().optional(),
});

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
    const result = createPostSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: result.error.format() },
        { status: 400 }
      );
    }

    const { platform, mediaUrl, caption, scheduledAt } = result.data;
    const userId = session.user.id;

    // Create the post
    const post = await prisma.post.create({
      data: {
        userId,
        platform: platform as Platform,
        mediaUrl,
        caption,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        status: scheduledAt ? PostStatus.SCHEDULED : PostStatus.DRAFT,
      },
    });

    // If scheduledAt is provided, create reminder and publish jobs
    if (scheduledAt) {
      const scheduledDate = new Date(scheduledAt);
      
      // Create reminder job (5 minutes before scheduled time)
      await scheduleReminderJob(post.id, userId, scheduledDate);
      
      // Phase 2: Create publish job (at scheduled time)
      // Uncomment for Phase 2
      // await schedulePublishJob(post.id, userId, scheduledDate);
    }

    return NextResponse.json({
      success: true,
      post,
    });
  } catch (error) {
    console.error('Create post error:', error);
    return NextResponse.json(
      { error: 'Failed to create post', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
