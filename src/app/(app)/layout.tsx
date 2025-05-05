import { SiteHeader } from "@/components/site-header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { VerticalNav } from "@/components/vertical-nav"; // Import the new VerticalNav

interface AppLayoutProps {
  children: React.ReactNode;
}

export default function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider>
      <div className="relative flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <div className="flex flex-1">
          <VerticalNav /> {/* Add the Vertical Sidebar Navigation */}
          <SidebarInset> {/* Wrap main content to adjust based on sidebar state */}
            <main className="flex-1 p-4 md:p-6 lg:p-8">{children}</main>
          </SidebarInset>
        </div>
        {/* Optional Footer can be added here */}
        {/* <SiteFooter /> */}
      </div>
    </SidebarProvider>
  );
}
