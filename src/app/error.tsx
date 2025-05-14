
'use client';

import type { FC } from 'react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, Copy } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";


interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const GlobalError: FC<ErrorProps> = ({ error, reset }) => {
  const { toast } = useToast();

  useEffect(() => {
    console.error("Unhandled error caught by global error boundary:", error, error.digest ? `Digest: ${error.digest}`: '');
  }, [error]);

  const handleCopyErrorDetails = async () => {
    const errorDetails = `Error: ${error.message}\n${error.stack ? `\nStack:\n${error.stack}` : ''}${error.digest ? `\n\nDigest: ${error.digest}` : ''}`;
    try {
      await navigator.clipboard.writeText(errorDetails);
      toast({
        title: "Error Details Copied",
        description: "The error message and stack trace have been copied to your clipboard.",
      });
    } catch (err) {
      console.error("Failed to copy error details:", err);
      toast({
        title: "Copy Failed",
        description: "Could not copy error details to clipboard. Please try again or copy manually.",
        variant: "destructive",
      });
    }
  };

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
          </CardDescription>
            {process.env.NODE_ENV === 'development' && (
              <div className="mt-2 text-xs text-left bg-muted p-2 rounded-md overflow-auto max-h-40">
                <div className="font-semibold">Error: {error.message}</div>
                {error.stack && <pre className="mt-1 whitespace-pre-wrap">Stack: {error.stack}</pre>}
                {error.digest && <div className="mt-1">Digest: {error.digest}</div>}
              </div>
            )}
        </CardHeader>
        <CardContent>
          {process.env.NODE_ENV === 'development' && (
            <Button variant="outline" size="sm" onClick={handleCopyErrorDetails} className="w-full sm:w-auto">
              <Copy className="mr-2 h-4 w-4" />
              Copy Error Details
            </Button>
          )}
        </CardContent>
        <CardFooter className="flex flex-col sm:flex-row gap-2 justify-center pt-4">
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

