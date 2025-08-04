/**
 * TikTok API adapter for Phase 2
 * 
 * This file contains the implementation for the TikTok Content Posting API
 * integration. It will be used in Phase 2 to directly publish content to TikTok.
 */

import { prisma } from '../db';

interface TikTokTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

/**
 * Get valid access token for a user
 * Handles token refresh if needed
 */
async function getValidAccessToken(userId: string): Promise<string> {
  // Find the user's TikTok account
  const account = await prisma.account.findFirst({
    where: {
      userId,
      provider: 'tiktok',
    },
  });

  if (!account) {
    throw new Error('User has not connected their TikTok account');
  }

  // Check if token is expired and needs refresh
  const now = Math.floor(Date.now() / 1000);
  if (account.expires_at && account.expires_at < now) {
    // Token is expired, refresh it
    if (!account.refresh_token) {
      throw new Error('No refresh token available');
    }

    const newTokens = await refreshTikTokToken(account.refresh_token);
    
    // Update the account with new tokens
    await prisma.account.update({
      where: { id: account.id },
      data: {
        access_token: newTokens.accessToken,
        refresh_token: newTokens.refreshToken,
        expires_at: newTokens.expiresAt,
      },
    });

    return newTokens.accessToken;
  }

  // Token is still valid
  if (!account.access_token) {
    throw new Error('No access token available');
  }

  return account.access_token;
}

/**
 * Refresh TikTok access token
 */
async function refreshTikTokToken(refreshToken: string): Promise<TikTokTokens> {
  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;

  if (!clientKey || !clientSecret) {
    throw new Error('TikTok API credentials not configured');
  }

  try {
    const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }).toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`TikTok token refresh failed: ${JSON.stringify(error)}`);
    }

    const data = await response.json();
    
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: Math.floor(Date.now() / 1000) + data.expires_in,
    };
  } catch (error) {
    console.error('Error refreshing TikTok token:', error);
    throw new Error(`Failed to refresh TikTok token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Upload video to TikTok
 */
export async function uploadVideo(userId: string, videoUrl: string, caption: string): Promise<string> {
  try {
    const accessToken = await getValidAccessToken(userId);
    
    // Step 1: Initiate video upload
    const initiateResponse = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        post_info: {
          title: caption,
          privacy_level: 'PUBLIC_TO_EVERYONE',
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
        },
      }),
    });

    if (!initiateResponse.ok) {
      const error = await initiateResponse.json();
      throw new Error(`Failed to initiate TikTok upload: ${JSON.stringify(error)}`);
    }

    const initiateData = await initiateResponse.json();
    const { upload_url, publish_id } = initiateData.data;

    // Step 2: Download video from our storage and upload to TikTok
    const videoResponse = await fetch(videoUrl);
    const videoBlob = await videoResponse.blob();

    const uploadResponse = await fetch(upload_url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
      },
      body: videoBlob,
    });

    if (!uploadResponse.ok) {
      throw new Error(`Failed to upload video to TikTok: ${uploadResponse.statusText}`);
    }

    // Step 3: Publish the video
    const publishResponse = await fetch('https://open.tiktokapis.com/v2/post/publish/video/status/', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        publish_id,
      }),
    });

    if (!publishResponse.ok) {
      const error = await publishResponse.json();
      throw new Error(`Failed to publish TikTok video: ${JSON.stringify(error)}`);
    }

    const publishData = await publishResponse.json();
    
    // Return the TikTok post ID
    return publishData.data.post_id;
  } catch (error) {
    console.error('Error publishing to TikTok:', error);
    throw new Error(`TikTok publishing failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Check the status of a TikTok post
 */
export async function checkPostStatus(userId: string, platformPostId: string): Promise<string> {
  try {
    const accessToken = await getValidAccessToken(userId);
    
    const response = await fetch(`https://open.tiktokapis.com/v2/post/info/?post_id=${platformPostId}`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to check TikTok post status: ${JSON.stringify(error)}`);
    }

    const data = await response.json();
    return data.data.status;
  } catch (error) {
    console.error('Error checking TikTok post status:', error);
    throw new Error(`Failed to check TikTok post status: ${error instanceof Error ? error.message : String(error)}`);
  }
}
