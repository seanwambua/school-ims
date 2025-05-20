
import { NextResponse, type NextRequest } from 'next/server';

// Basic middleware example (can be expanded if needed)
export function middleware(_request: NextRequest) { // Prefixed 'request' with '_'
  // You can add custom logic here if needed in the future,
  // for example, for localization, A/B testing, etc.
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes (though API routes now handle their own auth/logic)
    "/(api|trpc)(.*)",
  ],
};
