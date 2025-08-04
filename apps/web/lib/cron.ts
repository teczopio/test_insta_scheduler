import { prisma } from './db';
import { JobStatus, JobType, Platform } from '@prisma/client';
import { sendReminderEmail, sendSuccessNotification, sendFailureNotification } from './mailer';

/**
 * Process pending jobs that are due to run
 * @returns Object containing counts of processed jobs by status
 */
export async function processDueJobs() {
  const now = new Date();
  
  // Find all pending jobs that are due to run
  const dueJobs = await prisma.scheduleJob.findMany({
    where: {
      status: JobStatus.PENDING,
      runAt: {
        lte: now,
      },
    },
    include: {
      user: true,
      post: true,
    },
  });
  
  console.log(`Found ${dueJobs.length} due jobs to process`);
  
  const results = {
    total: dueJobs.length,
    done: 0,
    failed: 0,
  };
  
  // Process each job
  for (const job of dueJobs) {
    try {
      // Mark job as running
      await prisma.scheduleJob.update({
        where: { id: job.id },
        data: { status: JobStatus.RUNNING },
      });
      
      if (job.type === JobType.REMINDER) {
        // Send reminder email
        await sendReminderEmail(
          job.user.email,
          job.post.platform as Platform,
          job.post.caption,
          job.post.mediaUrl,
          job.post.scheduledAt!,
          job.post.id
        );
        
        // Mark job as done
        await prisma.scheduleJob.update({
          where: { id: job.id },
          data: { status: JobStatus.DONE },
        });
        
        results.done++;
      } else if (job.type === JobType.PUBLISH) {
        // Phase 2: Implement platform publishing
        // This is a placeholder for Phase 2 implementation
        console.log(`Phase 2: Would publish to ${job.post.platform} here`);
        
        // For now, just mark as done
        await prisma.scheduleJob.update({
          where: { id: job.id },
          data: { status: JobStatus.DONE },
        });
        
        results.done++;
      }
    } catch (error) {
      console.error(`Error processing job ${job.id}:`, error);
      
      // Mark job as failed
      await prisma.scheduleJob.update({
        where: { id: job.id },
        data: { 
          status: JobStatus.FAILED,
          lastError: error instanceof Error ? error.message : String(error),
        },
      });
      
      // Send failure notification
      try {
        await sendFailureNotification(
          job.user.email,
          job.post.platform as Platform,
          error instanceof Error ? error.message : String(error),
          job.post.id
        );
      } catch (emailError) {
        console.error('Failed to send failure notification:', emailError);
      }
      
      results.failed++;
    }
  }
  
  return results;
}

/**
 * Schedule a reminder job for a post
 * @param postId - ID of the post to remind about
 * @param userId - ID of the user who owns the post
 * @param scheduledAt - When the post is scheduled to be published
 * @returns The created job
 */
export async function scheduleReminderJob(postId: string, userId: string, scheduledAt: Date) {
  // Schedule reminder 5 minutes before the post is due
  const reminderTime = new Date(scheduledAt);
  reminderTime.setMinutes(reminderTime.getMinutes() - 5);
  
  return prisma.scheduleJob.create({
    data: {
      type: JobType.REMINDER,
      status: JobStatus.PENDING,
      runAt: reminderTime,
      userId,
      postId,
    },
  });
}

/**
 * Schedule a publish job for a post (Phase 2)
 * @param postId - ID of the post to publish
 * @param userId - ID of the user who owns the post
 * @param scheduledAt - When the post should be published
 * @returns The created job
 */
export async function schedulePublishJob(postId: string, userId: string, scheduledAt: Date) {
  return prisma.scheduleJob.create({
    data: {
      type: JobType.PUBLISH,
      status: JobStatus.PENDING,
      runAt: scheduledAt,
      userId,
      postId,
    },
  });
}
