
import { NextResponse, type NextRequest } from 'next/server';

// Basic middleware example (can be expanded if needed)
export function middleware(_request: NextRequest) {
  // You can add custom logic here if needed in the future,
  // for example, for localization, A/B testing, etc.
  return NextResponse.next();
}

export const config = {
  /*
   * Match all request paths except for the ones starting with:
   * - api (API routes)
   * - _next/static (static files)
   * - _next/image (image optimization files)
   * - favicon.ico (favicon file)
   */
  matcher: '/((?!api|_next/static|_next/image|favicon.ico).*)',
};
