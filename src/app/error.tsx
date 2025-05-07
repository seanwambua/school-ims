
'use client';

import type { FC } from 'react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle } from 'lucide-react';
// Removed import for logAuditEvent as we'll use console.error directly

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const GlobalError: FC<ErrorProps> = ({ error, reset }) => {
  useEffect(() => {
    // Log the error to an error reporting service or console
    console.error("Unhandled error caught by global error boundary:", error, error.digest ? `Digest: ${error.digest}`: '');
    // Example of logging directly to console instead of using a custom audit logger here
    // if you want to log specific audit events for errors, ensure they don't rely on a removed logger.
  }, [error]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-4">
      <Card className="w-full max-w-md text-center shadow-2xl">
        <CardHeader>
          <div className="mx-auto bg-destructive/10 p-3 rounded-full w-fit">
            <AlertTriangle className="h-10 w-10 text-destructive" />
          </div>
          <CardTitle className="mt-4 text-2xl">Oops! Something went wrong.</CardTitle>
          <CardDescription className="mt-2">
            We encountered an unexpected issue. Please try again.
            {process.env.NODE_ENV === 'development' && (
              <pre className="mt-2 text-xs text-left bg-muted p-2 rounded-md overflow-auto max-h-40">
                {error.message}
                {error.stack && `\n\nStack:\n${error.stack}`}
                {error.digest && `\n\nDigest: ${error.digest}`}
              </pre>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* You can add more specific information or suggestions here if needed */}
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => reset()} className="w-full sm:w-auto">
            Try Again
          </Button>
          <Button variant="outline" onClick={() => window.location.href = '/'} className="w-full sm:w-auto">
            Go to Dashboard
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default GlobalError;
