
"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, TrendingUp, TrendingDown, Tags, Wallet, ArrowRightLeft, Settings } from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/language-provider';
import type { AppLanguageCode } from '@/lib/constants';

interface NavItem {
  href: string;
  label: Record<AppLanguageCode, string>;
  icon: React.ElementType;
}

// Export navItems to be used by DesktopHeaderNavigation
export const navItems: NavItem[] = [
  { href: '/', label: { en: 'Dashboard', es: 'Panel' }, icon: LayoutDashboard },
  { href: '/income', label: { en: 'Income', es: 'Ingresos' }, icon: TrendingUp },
  { href: '/expenses', label: { en: 'Expenses', es: 'Gastos' }, icon: TrendingDown },
  { href: '/transfers', label: { en: 'Transfers', es: 'Transferencias' }, icon: ArrowRightLeft },
  { href: '/categories', label: { en: 'Categories', es: 'Categorías' }, icon: Tags },
  { href: '/accounts', label: { en: 'Balance', es: 'Cuentas' }, icon: Wallet },
  // Settings is no longer in main nav, accessed via user dropdown
];

export function MainNavigation() {
  const pathname = usePathname();
  const { selectedLanguage } = useLanguage();

  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <Link href={item.href} passHref legacyBehavior>
            <SidebarMenuButton
              asChild
              isActive={pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')}
              tooltip={{ children: item.label[selectedLanguage] || item.label['en'], className: "capitalize"}}
              className={cn(
                "justify-start",
                 (pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')) && "bg-sidebar-accent text-sidebar-accent-foreground"
              )}
            >
              <a>
                <item.icon className="h-5 w-5" />
                <span>{item.label[selectedLanguage] || item.label['en']}</span>
              </a>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
