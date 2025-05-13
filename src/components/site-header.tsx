
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';

import { siteConfig } from '@/config/site';
import { cn } from '@/lib/utils';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/mode-toggle';
import { UserNav } from '@/components/user-nav';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';

export function SiteHeader() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 max-w-screen-2xl items-center justify-between px-4 md:px-6 lg:px-8">
        {/* Left Group: Mobile Menu Trigger, Logo */}
        <div className="flex items-center gap-x-2 lg:gap-x-4">
          {/* Mobile Menu Trigger - show only on smaller screens (up to lg) */}
          <div className="lg:hidden">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 p-0">
                <SheetHeader className="p-4 border-b">
                  <SheetTitle>
                    <SheetClose asChild>
                      <Link href="/" className="flex items-center gap-2">
                        <Icons.logo className="h-6 w-6" />
                        <span className="font-bold">{siteConfig.name}</span>
                      </Link>
                    </SheetClose>
                  </SheetTitle>
                </SheetHeader>
                <ScrollArea className="h-[calc(100vh-4rem-1px)]"> {/* Adjust height if header height changes */}
                  <nav className="flex flex-col gap-1 p-4">
                    {siteConfig.mainNav.map(
                      (item) =>
                        item.href && (
                          <SheetClose asChild key={item.href}>
                            <Button
                              variant={pathname === item.href ? 'secondary' : 'ghost'}
                              asChild
                              className="justify-start text-left h-auto py-2 px-3"
                              onClick={() => setIsMobileMenuOpen(false)}
                            >
                              <Link href={item.href} className="flex items-center gap-3 w-full">
                                {item.icon && <item.icon className="h-5 w-5" />}
                                <span className="text-sm">{item.title}</span>
                              </Link>
                            </Button>
                          </SheetClose>
                        )
                    )}
                  </nav>
                </ScrollArea>
              </SheetContent>
            </Sheet>
          </div>

          {/* Logo and Site Name */}
          <Link href="/" className="flex items-center space-x-2">
            <Icons.logo className="h-6 w-6" />
            <span className="hidden sm:inline-block font-bold">
              {siteConfig.name}
            </span>
          </Link>
        </div>

        {/* Desktop Navigation - hidden on smaller screens (up to lg) */}
        <nav className="hidden lg:flex items-center gap-2 flex-grow justify-center mx-4"> {/* Increased gap from 1 to 2 */}
          {siteConfig.mainNav.map((item) =>
            item.href ? (
              <Button
                key={item.href}
                variant={pathname.startsWith(item.href) && (item.href !== '/' || pathname === '/') ? 'secondary' : 'ghost'}
                asChild
                size="sm"
                className="px-3 py-1.5"
              >
                <Link href={item.href} className="flex items-center gap-1">
                  {item.icon && <item.icon className="h-4 w-4" />}
                  <span className="truncate text-sm">{item.title}</span>
                </Link>
              </Button>
            ) : null
          )}
        </nav>

        {/* Right side actions: ModeToggle, UserNav */}
        <div className="flex items-center space-x-2">
          <ModeToggle />
          <UserNav />
        </div>
      </div>
    </header>
  );
}
