import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Define paths that don't require authentication
const publicPaths = [
  '/',
  '/login',
  '/register',
  '/api/auth',
  '/api/webhook',
];

// Check if a path should be public
const isPublic = (path: string) => {
  return publicPaths.some(publicPath => 
    path === publicPath || 
    path.startsWith(`${publicPath}/`)
  );
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Skip middleware for public paths and static assets
  if (
    isPublic(pathname) || 
    pathname.startsWith('/_next/') || 
    pathname.includes('/api/auth/') ||
    pathname.includes('.') // Static files
  ) {
    return NextResponse.next();
  }

  // Check for authentication token
  const token = await getToken({ req: request });

  // Redirect to login if not authenticated
  if (!token) {
    const url = new URL('/login', request.url);
    url.searchParams.set('callbackUrl', encodeURI(request.url));
    return NextResponse.redirect(url);
  }

  // Continue for authenticated users
  return NextResponse.next();
}

// Configure which paths the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
};
