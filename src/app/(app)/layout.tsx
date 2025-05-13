
import { SiteHeader } from "@/components/site-header";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className={cn(
        "flex-1 flex flex-col min-w-0", // Ensures main can shrink and arranges children vertically
        "pt-14" // Add padding top to account for sticky header height
      )}>
        {/* This inner div applies consistent padding and allows its content to scroll if it overflows vertically */}
        <div className="w-full flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto"> 
          {children}
        </div>
      </main>
    </div>
  );
}
