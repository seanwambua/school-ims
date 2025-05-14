
import { NextResponse, type NextRequest } from 'next/server';

// This is a basic middleware example.
// If you had specific logic for Clerk, it's removed now.
// You can add other middleware logic here if needed in the future.
export function middleware(request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!.*\\..*|_next).*)', '/', '/(api|trpc)(.*)'],
};
