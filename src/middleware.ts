import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// This function can be marked `async` if using `await` inside
export function middleware(request: NextRequest) {
  // This middleware is currently a passthrough.
  // It can be used for authentication, redirection, etc. in the future.
  return NextResponse.next()
}

// See "Matching Paths" below to learn more
/*
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
*/
