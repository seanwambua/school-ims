
import { SiteHeader } from "@/components/site-header";
import { SidebarProvider } from "@/components/ui/sidebar"; 
import { VerticalNav } from "@/components/vertical-nav";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <div className="relative flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <div className="flex flex-1"> {/* Flex container for sidebar and main content */}
          <VerticalNav /> {/* Sidebar and its placeholder space */}
          {/* Main content area: takes remaining space, responsive padding, vertical scroll */}
          <main className={cn(
            "flex flex-1 flex-col", // main takes up remaining space and arranges its children vertically
            "overflow-y-auto",      // content within main can scroll vertically
            "min-w-0"               // Allows main to shrink if content is narrower, important in flex layouts
                                    // Replaces min-w-80 to be more flexible.
          )}>
            {/* This inner div applies consistent padding to all page content and allows content to grow */}
            <div className="w-full flex-grow p-4 sm:p-6 lg:p-8"> 
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
