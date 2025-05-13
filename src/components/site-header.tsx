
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
        {/* Left Group: Mobile Menu, Logo, Desktop Nav */}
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

          {/* Logo and Site Name */}
          <Link href="/" className="flex items-center space-x-2">
            <Icons.logo className="h-6 w-6" />
            <span className="hidden sm:inline-block font-bold">
              {siteConfig.name}
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {siteConfig.mainNav.map((item) =>
              item.href ? (
                <Button
                  key={item.href}
                  variant={pathname.startsWith(item.href) && (item.href !== '/' || pathname === '/') ? 'secondary' : 'ghost'}
                  asChild
                  size="sm"
                  className="px-3 py-1.5" // Adjusted padding
                >
                  <Link href={item.href} className="flex items-center gap-1">
                    {item.icon && <item.icon className="h-4 w-4" />}
                    {item.title}
                  </Link>
                </Button>
              ) : null
            )}
          </nav>
        </div>

        {/* Right side actions */}
        <div className="flex items-center space-x-2">
          <ModeToggle />
          <UserNav />
        </div>
      </div>
    </header>
  );
}
