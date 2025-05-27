
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navItems } from './main-navigation';
import { cn } from '@/lib/utils';

export function DesktopHeaderNavigation() {
  const pathname = usePathname();

  return (
    <nav className="hidden md:flex items-center gap-1">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors rounded-md",
            (pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/'))
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
          )}
          aria-label={item.label}
        >
          <item.icon className="h-4 w-4" />
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
