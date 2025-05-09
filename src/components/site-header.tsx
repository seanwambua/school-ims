
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button"; 
import { SidebarTrigger } from "@/components/ui/sidebar"; 
import { ModeToggle } from "@/components/mode-toggle"; 
import { UserNav } from "@/components/user-nav"; 
import Link from "next/link"; 
import { Icons } from "./icons"; 

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center px-4 md:px-6 lg:px-8"> {/* Adjusted responsive padding */}
        <div className="flex items-center space-x-2 mr-auto"> 
          <SidebarTrigger className="md:hidden" /> 
          <Link href="/" className="flex items-center space-x-2">
            <Icons.logo className="h-6 w-6" />
            <span className="hidden sm:inline-block font-bold">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        <div className="flex flex-shrink-0 items-center justify-end space-x-2"> 
          <nav className="flex items-center">
             <ModeToggle /> 
             <UserNav /> 
          </nav>
        </div>
      </div>
    </header>
  );
}

