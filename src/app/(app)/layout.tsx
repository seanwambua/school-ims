
import { SiteHeader } from "@/components/site-header";
import { SidebarProvider } from "@/components/ui/sidebar"; 
import { VerticalNav } from "@/components/vertical-nav";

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
          <main className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"> {/* Constrain content width and add padding */}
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
