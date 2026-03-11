import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const session = request.cookies.get('session')?.value;
  const pathname = request.nextUrl.pathname;

  // Public routes that don't require authentication
  const publicPaths = [
    '/',
    '/login',
    '/auth',
    '/documentation',
    '/api-reference',
    '/support',
    '/status',
    '/privacy-policy',
    '/terms-of-service',
    '/cookie-policy',
  ];

  const isPublicRoute = publicPaths.some(
    (p) => pathname === p || pathname.startsWith(p + '/')
  );

  // Redirect unauthenticated users to login (except public routes)
  if (!session && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    return NextResponse.redirect(url);
  }

  // Redirect authenticated users away from login/auth to dashboard
  if (session && (pathname.startsWith('/login') || pathname.startsWith('/auth/login') || pathname.startsWith('/auth/signup'))) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
};
