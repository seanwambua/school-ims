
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
          <main className={cn("flex-1 overflow-y-auto min-w-80")}>
            {/* Adjusted padding: increased vertical padding (py-8), standardized horizontal padding steps (px-4, md:px-6, lg:px-8) */}
            <div className="mx-auto max-w-7xl px-4 py-8 md:px-6 lg:px-8"> 
              {children}
            </div>
          </main>
        </div>
        {/* Optional Footer can be added here */}
        {/* <SiteFooter /> */}
      </div>
    </SidebarProvider>
  );
}

