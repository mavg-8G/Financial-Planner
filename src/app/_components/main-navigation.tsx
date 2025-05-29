
"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, TrendingUp, TrendingDown, Tags, Wallet, ArrowRightLeft, Target, ListOrdered } from 'lucide-react'; // Added ListOrdered
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/language-provider';
import type { AppLanguageCode } from '@/lib/constants';
import { useState, useEffect } from 'react';

interface NavItem {
  href: string;
  label: Record<AppLanguageCode, string>;
  icon: React.ElementType;
}

export const navItems: NavItem[] = [
  { href: '/', label: { en: 'Dashboard', es: 'Panel' }, icon: LayoutDashboard },
  { href: '/income', label: { en: 'Income', es: 'Ingresos' }, icon: TrendingUp },
  { href: '/expenses', label: { en: 'Expenses', es: 'Gastos' }, icon: TrendingDown },
  { href: '/transfers', label: { en: 'Transfers', es: 'Transferencias' }, icon: ArrowRightLeft },
  { href: '/goals', label: { en: 'Goals', es: 'Metas' }, icon: Target },
  { href: '/debts', label: { en: 'Debts', es: 'Deudas' }, icon: ListOrdered }, // New Item for Debts
  { href: '/categories', label: { en: 'Categories', es: 'Categorías' }, icon: Tags },
  { href: '/accounts', label: { en: 'Balance', es: 'Cuentas' }, icon: Wallet },
];

export function MainNavigation() {
  const pathname = usePathname();
  const { selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <SidebarMenu>
      {navItems.map((item) => {
        const currentLabel = mounted ? (item.label[selectedLanguage] || item.label['en']) : item.label['en'];
        return (
        <SidebarMenuItem key={item.href}>
          <Link href={item.href} passHref legacyBehavior>
            <SidebarMenuButton
              asChild
              isActive={pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')}
              tooltip={{ children: currentLabel, className: "capitalize"}}
              className={cn(
                "justify-start",
                 (pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')) && "bg-sidebar-accent text-sidebar-accent-foreground"
              )}
            >
              <a>
                <item.icon className="h-5 w-5" />
                <span>{currentLabel}</span>
              </a>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
