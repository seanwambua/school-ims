import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button"; // Import Button if needed elsewhere, or remove if not
import { SidebarTrigger } from "@/components/ui/sidebar"; // Import SidebarTrigger
import { ModeToggle } from "@/components/mode-toggle"; // Import ModeToggle
import { UserNav } from "@/components/user-nav"; // Placeholder for user auth/profile
import Link from "next/link"; // Import Link
import { Icons } from "./icons"; // Import Icons

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center px-4 md:px-6 lg:px-8"> {/* Added responsive padding */}
        <div className="flex items-center space-x-2 mr-auto"> {/* Ensure this group takes available space */}
          <SidebarTrigger className="md:hidden" /> {/* Trigger for mobile */}
          {/* Keep the logo/name visible on mobile and desktop */}
          <Link href="/" className="flex items-center space-x-2">
            <Icons.logo className="h-6 w-6" />
            <span className="hidden sm:inline-block font-bold">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        <div className="flex flex-shrink-0 items-center justify-end space-x-2"> {/* Use flex-shrink-0 */}
          <nav className="flex items-center">
             <ModeToggle /> {/* Add ModeToggle for dark/light mode */}
             <UserNav /> {/* Placeholder for User Authentication/Profile Dropdown */}
          </nav>
        </div>
      </div>
    </header>
  );
}
