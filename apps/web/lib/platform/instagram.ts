/**
 * Instagram Graph API adapter for Phase 2
 * 
 * This file contains the implementation for the Instagram Graph API
 * integration. It will be used in Phase 2 to directly publish content to Instagram.
 */

import { prisma } from '../db';

interface MetaTokens {
  accessToken: string;
  expiresAt: number;
}

/**
 * Get valid access token for a user
 * Handles token refresh if needed
 */
async function getValidAccessToken(userId: string): Promise<string> {
  // Find the user's Meta account
  const account = await prisma.account.findFirst({
    where: {
      userId,
      provider: 'meta',
    },
  });

  if (!account) {
    throw new Error('User has not connected their Meta account');
  }

  // Check if token is expired and needs refresh
  const now = Math.floor(Date.now() / 1000);
  if (account.expires_at && account.expires_at < now) {
    // Token is expired, refresh it
    if (!account.access_token) {
      throw new Error('No access token available for refresh');
    }

    const newTokens = await refreshMetaToken(account.access_token);
    
    // Update the account with new tokens
    await prisma.account.update({
      where: { id: account.id },
      data: {
        access_token: newTokens.accessToken,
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
 * Refresh Meta access token
 */
async function refreshMetaToken(accessToken: string): Promise<MetaTokens> {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;

  if (!appId || !appSecret) {
    throw new Error('Meta API credentials not configured');
  }

  try {
    const response = await fetch(`https://graph.facebook.com/v18.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${accessToken}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Meta token refresh failed: ${JSON.stringify(error)}`);
    }

    const data = await response.json();
    
    return {
      accessToken: data.access_token,
      expiresAt: Math.floor(Date.now() / 1000) + data.expires_in,
    };
  } catch (error) {
    console.error('Error refreshing Meta token:', error);
    throw new Error(`Failed to refresh Meta token: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Get Instagram Business Account ID for a user
 */
async function getInstagramBusinessAccountId(userId: string, accessToken: string): Promise<string> {
  try {
    // First get the user's Facebook pages
    const pagesResponse = await fetch(`https://graph.facebook.com/v18.0/me/accounts?access_token=${accessToken}`);
    
    if (!pagesResponse.ok) {
      const error = await pagesResponse.json();
      throw new Error(`Failed to get Facebook pages: ${JSON.stringify(error)}`);
    }
    
    const pagesData = await pagesResponse.json();
    
    if (!pagesData.data || pagesData.data.length === 0) {
      throw new Error('No Facebook pages found for this user');
    }
    
    // For each page, try to find an Instagram Business Account
    for (const page of pagesData.data) {
      const igResponse = await fetch(`https://graph.facebook.com/v18.0/${page.id}?fields=instagram_business_account&access_token=${accessToken}`);
      
      if (!igResponse.ok) continue;
      
      const igData = await igResponse.json();
      
      if (igData.instagram_business_account && igData.instagram_business_account.id) {
        return igData.instagram_business_account.id;
      }
    }
    
    throw new Error('No Instagram Business Account found');
  } catch (error) {
    console.error('Error getting Instagram Business Account ID:', error);
    throw new Error(`Failed to get Instagram Business Account: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Post an image to Instagram
 */
export async function postImage(userId: string, imageUrl: string, caption: string): Promise<string> {
  try {
    const accessToken = await getValidAccessToken(userId);
    const igAccountId = await getInstagramBusinessAccountId(userId, accessToken);
    
    // Step 1: Create a container
    const containerResponse = await fetch(`https://graph.facebook.com/v18.0/${igAccountId}/media?image_url=${encodeURIComponent(imageUrl)}&caption=${encodeURIComponent(caption)}&access_token=${accessToken}`, {
      method: 'POST',
    });

    if (!containerResponse.ok) {
      const error = await containerResponse.json();
      throw new Error(`Failed to create Instagram container: ${JSON.stringify(error)}`);
    }

    const containerData = await containerResponse.json();
    const containerId = containerData.id;

    // Step 2: Publish the container
    const publishResponse = await fetch(`https://graph.facebook.com/v18.0/${igAccountId}/media_publish?creation_id=${containerId}&access_token=${accessToken}`, {
      method: 'POST',
    });

    if (!publishResponse.ok) {
      const error = await publishResponse.json();
      throw new Error(`Failed to publish Instagram post: ${JSON.stringify(error)}`);
    }

    const publishData = await publishResponse.json();
    
    // Return the Instagram post ID
    return publishData.id;
  } catch (error) {
    console.error('Error publishing to Instagram:', error);
    throw new Error(`Instagram publishing failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Post a video to Instagram
 */
export async function postVideo(userId: string, videoUrl: string, caption: string): Promise<string> {
  try {
    const accessToken = await getValidAccessToken(userId);
    const igAccountId = await getInstagramBusinessAccountId(userId, accessToken);
    
    // Step 1: Create a container
    const containerResponse = await fetch(`https://graph.facebook.com/v18.0/${igAccountId}/media?media_type=VIDEO&video_url=${encodeURIComponent(videoUrl)}&caption=${encodeURIComponent(caption)}&access_token=${accessToken}`, {
      method: 'POST',
    });

    if (!containerResponse.ok) {
      const error = await containerResponse.json();
      throw new Error(`Failed to create Instagram video container: ${JSON.stringify(error)}`);
    }

    const containerData = await containerResponse.json();
    const containerId = containerData.id;

    // Step 2: Check status until ready
    let status = 'IN_PROGRESS';
    let attempts = 0;
    const maxAttempts = 10;
    
    while (status === 'IN_PROGRESS' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      const statusResponse = await fetch(`https://graph.facebook.com/v18.0/${containerId}?fields=status_code&access_token=${accessToken}`);
      
      if (!statusResponse.ok) {
        const error = await statusResponse.json();
        throw new Error(`Failed to check Instagram container status: ${JSON.stringify(error)}`);
      }
      
      const statusData = await statusResponse.json();
      status = statusData.status_code;
      attempts++;
    }
    
    if (status !== 'FINISHED') {
      throw new Error(`Instagram video processing failed or timed out. Status: ${status}`);
    }

    // Step 3: Publish the container
    const publishResponse = await fetch(`https://graph.facebook.com/v18.0/${igAccountId}/media_publish?creation_id=${containerId}&access_token=${accessToken}`, {
      method: 'POST',
    });

    if (!publishResponse.ok) {
      const error = await publishResponse.json();
      throw new Error(`Failed to publish Instagram video: ${JSON.stringify(error)}`);
    }

    const publishData = await publishResponse.json();
    
    // Return the Instagram post ID
    return publishData.id;
  } catch (error) {
    console.error('Error publishing video to Instagram:', error);
    throw new Error(`Instagram video publishing failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Get Instagram post details
 */
export async function getPostDetails(userId: string, platformPostId: string): Promise<any> {
  try {
    const accessToken = await getValidAccessToken(userId);
    
    const response = await fetch(`https://graph.facebook.com/v18.0/${platformPostId}?fields=id,permalink,timestamp,media_type,media_url,caption&access_token=${accessToken}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Failed to get Instagram post details: ${JSON.stringify(error)}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting Instagram post details:', error);
    throw new Error(`Failed to get Instagram post details: ${error instanceof Error ? error.message : String(error)}`);
  }
}
