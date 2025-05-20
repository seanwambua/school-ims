
import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs"; // Import Sentry

export const dynamic = "force-dynamic";
class SentryExampleAPIError extends Error {
  constructor(message: string | undefined) {
    super(message);
    this.name = "SentryExampleAPIError";
  }
}
// A faulty API route to test Sentry's error monitoring
export function GET() {
  Sentry.captureMessage("Sentry Server Test Message - API Route Hit"); // ADDED TEST MESSAGE
  try {
    throw new SentryExampleAPIError("This error is raised on the backend called by the example page.");
  } catch (error) {
    Sentry.captureException(error); // Explicitly capture the error
    // Optionally, rethrow or return an error response
    return NextResponse.json({ error: "SentryExampleAPIError occurred and was captured." }, { status: 500 });
  }
  // This line will not be reached if the error is thrown and handled as above
  // return NextResponse.json({ data: "Testing Sentry Error..." }); 
}

