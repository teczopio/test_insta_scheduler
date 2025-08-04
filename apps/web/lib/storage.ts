import { put, list, del } from '@vercel/blob';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// Configure S3 client if using S3-compatible storage
const s3Client = process.env.S3_ENDPOINT ? new S3Client({
  region: process.env.S3_REGION || 'auto',
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
}) : null;

// Helper to determine if we're using Vercel Blob or S3
const useVercelBlob = !!process.env.BLOB_READ_WRITE_TOKEN;

/**
 * Generate a signed URL for uploading media
 * @param fileName - The name of the file to upload
 * @param contentType - The MIME type of the file
 * @returns Object containing the URL and any fields needed for upload
 */
export async function getSignedUploadUrl(fileName: string, contentType: string) {
  // Sanitize filename to prevent path traversal
  const sanitizedFileName = fileName.replace(/[^\w\s.-]/g, '');
  const uniqueFileName = `${Date.now()}-${sanitizedFileName}`;
  
  if (useVercelBlob) {
    // Use Vercel Blob
    const { url, uploadUrl } = await put(uniqueFileName, {
      access: 'public',
      contentType,
    });
    
    return {
      uploadUrl,
      url,
      fields: {},
    };
  } else if (s3Client) {
    // Use S3-compatible storage
    const bucket = process.env.S3_BUCKET;
    const key = `uploads/${uniqueFileName}`;
    
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });
    
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 3600 });
    const publicUrl = `${process.env.S3_ENDPOINT}/${bucket}/${key}`;
    
    return {
      uploadUrl,
      url: publicUrl,
      fields: {},
    };
  }
  
  throw new Error('No storage provider configured');
}

/**
 * Get a signed URL for downloading/viewing media
 * @param url - The URL of the media to access
 * @returns Signed URL for accessing the media
 */
export async function getSignedDownloadUrl(url: string) {
  if (useVercelBlob) {
    // Vercel Blob URLs are already accessible if public
    return url;
  } else if (s3Client) {
    // For S3, extract bucket and key from URL
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/').filter(Boolean);
    const bucket = pathParts[0];
    const key = pathParts.slice(1).join('/');
    
    const command = new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    });
    
    return getSignedUrl(s3Client, command, { expiresIn: 3600 });
  }
  
  throw new Error('No storage provider configured');
}

/**
 * Delete a file from storage
 * @param url - The URL of the file to delete
 */
export async function deleteFile(url: string) {
  if (useVercelBlob) {
    await del(url);
  } else if (s3Client) {
    // Extract bucket and key from URL
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/').filter(Boolean);
    const bucket = pathParts[0];
    const key = pathParts.slice(1).join('/');
    
    await s3Client.send({
      Bucket: bucket,
      Key: key,
    });
  }
}
