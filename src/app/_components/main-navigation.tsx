
"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, TrendingUp, TrendingDown, Settings, Tags, Wallet, ArrowRightLeft } from 'lucide-react'; // Added ArrowRightLeft
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';

// Export navItems to be used by DesktopHeaderNavigation
export const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/income', label: 'Income', icon: TrendingUp },
  { href: '/expenses', label: 'Expenses', icon: TrendingDown },
  { href: '/transfers', label: 'Transfers', icon: ArrowRightLeft }, // Added Transfers
  { href: '/categories', label: 'Categories', icon: Tags },
  { href: '/payment-methods', label: 'Payment Methods', icon: Wallet },
  // { href: '/settings', label: 'Settings', icon: Settings }, // Example for future
];

export function MainNavigation() {
  const pathname = usePathname();

  return (
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <Link href={item.href} passHref legacyBehavior>
            <SidebarMenuButton
              asChild
              isActive={pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')}
              tooltip={{ children: item.label, className: "capitalize"}}
              className={cn(
                "justify-start",
                 (pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')) && "bg-sidebar-accent text-sidebar-accent-foreground"
              )}
            >
              <a>
                <item.icon className="h-5 w-5" />
                <span>{item.label}</span>
              </a>
            </SidebarMenuButton>
          </Link>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}
