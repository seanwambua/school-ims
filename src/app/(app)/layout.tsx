
import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    // Added a minimum width to ensure layout doesn't break on very small screens,
    // but this won't cause horizontal scroll unless viewport is narrower than 320px.
    // The main responsiveness comes from flex properties below.
    <div className="relative flex min-h-screen flex-col bg-background">
      <SiteHeader />
      {/* Main content area: takes remaining space, responsive padding. */}
      <main className={cn(
        "flex-1 flex flex-col min-w-0" // Ensures main can shrink and arranges children vertically
      )}>
        {/* This inner div applies consistent padding and allows its content to scroll if it overflows vertically */}
        <div className="w-full flex-grow p-4 sm:p-6 lg:p-8 overflow-y-auto"> 
          {children}
        </div>
      </main>
    </div>
  );
}

