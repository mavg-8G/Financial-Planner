
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { navItems } from './main-navigation';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/language-provider';
import { useState, useEffect } from 'react';

export function DesktopHeaderNavigation() {
  const pathname = usePathname();
  const { selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <nav className="hidden md:flex items-center gap-1">
      {navItems.map((item) => {
        const label = mounted ? (item.label[selectedLanguage] || item.label['en']) : item.label['en'];
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors rounded-md",
              (pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/'))
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
            )}
            aria-label={label}
          >
            <item.icon className="h-4 w-4" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
