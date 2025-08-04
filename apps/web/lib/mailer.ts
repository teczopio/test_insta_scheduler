import nodemailer from 'nodemailer';
import { Platform } from '@prisma/client';

// Configure nodemailer transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Send a reminder email for a scheduled post
 * @param to - Recipient email address
 * @param platform - The platform the post is scheduled for
 * @param caption - The post caption
 * @param mediaUrl - URL to the media file
 * @param scheduledAt - When the post is scheduled
 * @param postId - ID of the post (for deep linking)
 */
export async function sendReminderEmail(
  to: string,
  platform: Platform,
  caption: string,
  mediaUrl: string,
  scheduledAt: Date,
  postId: string
) {
  const formattedDate = scheduledAt.toLocaleString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Truncate caption if it's too long
  const truncatedCaption = caption.length > 100 
    ? `${caption.substring(0, 100)}...` 
    : caption;

  // Create post URL for the dashboard
  const postUrl = `${process.env.NEXTAUTH_URL}/dashboard/composer?postId=${postId}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">⏰ It's posting time!</h2>
      <p>Your scheduled post for <strong>${platform}</strong> is ready to be published.</p>
      
      <div style="margin: 20px 0; padding: 15px; border: 1px solid #eee; border-radius: 5px;">
        <p style="color: #666;"><strong>Caption:</strong><br>${truncatedCaption}</p>
        <p style="color: #666;"><strong>Scheduled for:</strong><br>${formattedDate}</p>
        ${mediaUrl ? `<p><img src="${mediaUrl}" alt="Media preview" style="max-width: 100%; max-height: 300px; border-radius: 5px;" /></p>` : ''}
      </div>
      
      <p>
        <a href="${postUrl}" style="background-color: #0070f3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Post Now
        </a>
      </p>
      
      <p style="color: #999; font-size: 0.8em; margin-top: 30px;">
        This is an automated message from Zopio Social Scheduler.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: `⏰ It's posting time — ${platform}`,
    html,
  });
}

/**
 * Send a notification about a failed post
 * @param to - Recipient email address
 * @param platform - The platform the post was scheduled for
 * @param error - Error message
 * @param postId - ID of the post (for deep linking)
 */
export async function sendFailureNotification(
  to: string,
  platform: Platform,
  error: string,
  postId: string
) {
  const postUrl = `${process.env.NEXTAUTH_URL}/dashboard/composer?postId=${postId}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #d32f2f;">⚠️ Post Publishing Failed</h2>
      <p>We encountered an issue while trying to publish your post to <strong>${platform}</strong>.</p>
      
      <div style="margin: 20px 0; padding: 15px; border: 1px solid #ffcdd2; border-radius: 5px; background-color: #ffebee;">
        <p style="color: #d32f2f;"><strong>Error:</strong><br>${error}</p>
      </div>
      
      <p>
        <a href="${postUrl}" style="background-color: #d32f2f; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
          View Post Details
        </a>
      </p>
      
      <p style="color: #999; font-size: 0.8em; margin-top: 30px;">
        This is an automated message from Zopio Social Scheduler.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: `⚠️ Publishing Failed — ${platform}`,
    html,
  });
}

/**
 * Send a notification when a post is successfully published
 * @param to - Recipient email address
 * @param platform - The platform the post was published to
 * @param postId - ID of the post (for deep linking)
 * @param platformPostId - ID of the post on the platform (Phase 2)
 */
export async function sendSuccessNotification(
  to: string,
  platform: Platform,
  postId: string,
  platformPostId?: string
) {
  const postUrl = `${process.env.NEXTAUTH_URL}/dashboard/composer?postId=${postId}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2e7d32;">✅ Post Published Successfully</h2>
      <p>Your post has been published to <strong>${platform}</strong>.</p>
      
      <p>
        <a href="${postUrl}" style="background-color: #2e7d32; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block; margin-right: 10px;">
          View Post Details
        </a>
        ${platformPostId ? `<a href="#" style="background-color: #0070f3; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; display: inline-block;">
          View on ${platform}
        </a>` : ''}
      </p>
      
      <p style="color: #999; font-size: 0.8em; margin-top: 30px;">
        This is an automated message from Zopio Social Scheduler.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to,
    subject: `✅ Post Published — ${platform}`,
    html,
  });
}
