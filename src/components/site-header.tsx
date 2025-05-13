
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
      <div className="container flex h-auto min-h-14 max-w-screen-2xl items-center justify-between px-4 md:px-6 lg:px-8 py-2 flex-wrap md:flex-nowrap">
        {/* Left Group: Mobile Menu, Logo, Desktop Nav */}
        {/* min-w-0 here allows this flex group to shrink and its children to wrap if necessary */}
        <div className="flex items-center gap-x-2 md:gap-x-4 min-w-0 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-x-2 md:gap-x-4">
            {/* Mobile Menu Trigger */}
            <div className="md:hidden">
              <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <Menu className="h-6 w-6" />
                    <span className="sr-only">Toggle Menu</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-72 p-0">
                  <SheetHeader className="p-4 border-b">
                    <SheetTitle>
                      <Link href="/" className="flex items-center gap-2" onClick={() => setIsMobileMenuOpen(false)}>
                        <Icons.logo className="h-6 w-6" />
                        <span className="font-bold">{siteConfig.name}</span>
                      </Link>
                    </SheetTitle>
                  </SheetHeader>
                  <ScrollArea className="h-[calc(100vh-4rem-1px)]">
                    <nav className="flex flex-col gap-1 p-4">
                      {siteConfig.mainNav.map(
                        (item) =>
                          item.href && (
                            <Button
                              key={item.href}
                              variant={pathname === item.href ? 'secondary' : 'ghost'}
                              asChild
                              className="justify-start"
                              onClick={() => setIsMobileMenuOpen(false)}
                            >
                              <Link href={item.href} className="flex items-center gap-3">
                                {item.icon && <item.icon className="h-4 w-4" />}
                                {item.title}
                              </Link>
                            </Button>
                          )
                      )}
                    </nav>
                  </ScrollArea>
                </SheetContent>
              </Sheet>
            </div>

            {/* Logo and Site Name - flex-shrink-0 to prevent logo from being squished */}
            <Link href="/" className="flex items-center space-x-2 flex-shrink-0">
              <Icons.logo className="h-6 w-6" />
              <span className="hidden sm:inline-block font-bold">
                {siteConfig.name}
              </span>
            </Link>
          </div>
          
          {/* Right side actions - for mobile, shown next to logo, then hidden and shown at end for md+ */}
          <div className="flex items-center space-x-2 flex-shrink-0 md:hidden">
            <ModeToggle />
            <UserNav />
          </div>
        </div>
        
        {/* Desktop Navigation - flex-wrap allows nav to wrap if items don't fit */}
        <nav className="hidden md:flex items-center gap-1 flex-wrap w-full md:w-auto justify-center md:justify-start mt-2 md:mt-0 order-last md:order-none md:flex-grow md:mx-4">
          {siteConfig.mainNav.map((item) =>
            item.href ? (
              <Button
                key={item.href}
                variant={pathname.startsWith(item.href) && (item.href !== '/' || pathname === '/') ? 'secondary' : 'ghost'}
                asChild
                size="sm"
                className="px-3 py-1.5 flex-shrink-0" // flex-shrink-0 ensures buttons don't shrink too much
              >
                <Link href={item.href} className="flex items-center gap-1">
                  {item.icon && <item.icon className="h-4 w-4" />}
                  <span className="truncate">{item.title}</span> {/* Truncate long titles */}
                </Link>
              </Button>
            ) : null
          )}
        </nav>

        {/* Right side actions - for desktop, hidden on mobile */}
        <div className="hidden md:flex items-center space-x-2 flex-shrink-0">
          <ModeToggle />
          <UserNav />
        </div>
      </div>
    </header>
  );
}
