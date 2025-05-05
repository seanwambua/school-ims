import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { MainNav } from "@/components/main-nav";
import { MobileNav } from "@/components/mobile-nav";
// import { ModeToggle } from "@/components/mode-toggle"; // Optional: if dark mode is needed
import { UserNav } from "@/components/user-nav"; // Placeholder for user auth/profile

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center">
        <MainNav items={siteConfig.mainNav} />
        <MobileNav />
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
