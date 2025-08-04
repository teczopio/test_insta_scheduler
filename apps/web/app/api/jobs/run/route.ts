import { NextRequest, NextResponse } from 'next/server';
import { processDueJobs } from '@/lib/cron';

/**
 * This endpoint is called by the Vercel cron job every 5 minutes
 * It processes all due jobs (reminders and publishing)
 */
export async function GET(request: NextRequest) {
  try {
    // Verify the request is from Vercel Cron
    // In production, you might want to add additional security checks
    const authHeader = request.headers.get('authorization');
    
    // Simple security check - in production, use a proper secret
    if (process.env.NODE_ENV === 'production' && !authHeader) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Process all due jobs
    const results = await processDueJobs();

    return NextResponse.json({
      success: true,
      processed: results.total,
      done: results.done,
      failed: results.failed,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Job processing error:', error);
    return NextResponse.json(
      { error: 'Failed to process jobs', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
