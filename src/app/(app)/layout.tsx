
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
        <div className="flex flex-auto"> {/* Flex container for sidebar and main content */}
          <VerticalNav /> {/* Sidebar and its placeholder space */}
          {/* Main content area: takes remaining space, responsive padding. It does not scroll itself. */}
          <main className={cn(
            "flex flex-1 flex-col", // main takes up remaining space and arranges its children vertically
            "min-w-0"               // Allows main to shrink if content is narrower, important in flex layouts
          )}>
            {/* This inner div applies consistent padding and allows its content to scroll if it overflows */}
            <div className="w-auto flex-grow p-4 sm:p-6 lg:p-8 overflow-y-auto"> 
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

