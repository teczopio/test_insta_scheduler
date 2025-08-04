import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from '@/lib/auth';
import { getSignedUploadUrl } from '@/lib/storage';
import { z } from 'zod';

// Validate the request body
const uploadRequestSchema = z.object({
  fileName: z.string().min(1).max(255),
  contentType: z.string().min(1).max(255),
});

// Allowed content types for security
const ALLOWED_CONTENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'video/mp4',
  'video/quicktime',
  'video/x-msvideo',
];

// Maximum file size (250MB)
const MAX_FILE_SIZE = 250 * 1024 * 1024;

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
    const result = uploadRequestSchema.safeParse(body);
    
    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid request', details: result.error.format() },
        { status: 400 }
      );
    }

    const { fileName, contentType } = result.data;

    // Validate content type for security
    if (!ALLOWED_CONTENT_TYPES.includes(contentType)) {
      return NextResponse.json(
        { error: 'Unsupported file type' },
        { status: 400 }
      );
    }

    // Generate signed URL for upload
    const uploadData = await getSignedUploadUrl(fileName, contentType);

    return NextResponse.json({
      success: true,
      uploadUrl: uploadData.uploadUrl,
      url: uploadData.url,
      fields: uploadData.fields,
      maxSize: MAX_FILE_SIZE,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to generate upload URL', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
