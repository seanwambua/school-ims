import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button"; // Import Button if needed elsewhere, or remove if not
import { SidebarTrigger } from "@/components/ui/sidebar"; // Import SidebarTrigger
// import { ModeToggle } from "@/components/mode-toggle"; // Optional: if dark mode is needed
import { UserNav } from "@/components/user-nav"; // Placeholder for user auth/profile

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <div className="flex items-center space-x-2">
          <SidebarTrigger className="md:hidden" /> {/* Trigger for mobile */}
          {/* Keep the logo/name if desired, or move it fully to the sidebar */}
          {/* <Link href="/" className="flex items-center space-x-2">
            <Icons.logo className="h-6 w-6" />
            <span className="hidden font-bold sm:inline-block">
              {siteConfig.name}
            </span>
          </Link> */}
        </div>

        <div className="flex flex-1 items-center justify-end space-x-2">
          <nav className="flex items-center">
            {/* Optional: Add ModeToggle for dark/light mode */}
            {/* <ModeToggle /> */}
            {/* Placeholder for User Authentication/Profile Dropdown */}
             <UserNav />
          </nav>
        </div>
      </div>
    </header>
  );
}
