
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/contexts/theme-provider';
import { TransactionsProvider } from '@/contexts/transactions-provider';
import { CategoryProvider } from '@/contexts/category-provider';
import { PaymentMethodProvider } from '@/contexts/payment-method-provider';
import { Toaster } from "@/components/ui/toaster";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { AppLogo } from './_components/app-logo';
import { MainNavigation } from './_components/main-navigation';
import { DesktopHeaderNavigation } from './_components/desktop-header-navigation'; // Added
import { ThemeSwitcher } from './_components/theme-switcher';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'FiscalFlow - Manage Your Finances',
  description: 'Track income and expenses with FiscalFlow.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider defaultTheme="light">
          <PaymentMethodProvider>
            <TransactionsProvider>
              <CategoryProvider> 
                <SidebarProvider>
                  <Sidebar collapsible="icon">
                    {/* AppLogo in SidebarHeader now only for mobile display when sidebar is open */}
                    <SidebarHeader className="p-4 border-b md:hidden">
                      <AppLogo />
                    </SidebarHeader>
                    <SidebarContent>
                      {/* MainNavigation now primarily serves the mobile sidebar */}
                      <MainNavigation />
                    </SidebarContent>
                    <SidebarFooter className="p-2">
                      {/* UserNav can be placed here later if needed */}
                    </SidebarFooter>
                  </Sidebar>
                  <SidebarInset>
                    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
                      <div className="flex items-center gap-x-4">
                        {/* AppLogo is now always in the main header */}
                        <AppLogo />
                        {/* DesktopHeaderNavigation for desktop views */}
                        <DesktopHeaderNavigation />
                      </div>
                      <div className="flex items-center gap-x-2">
                        <ThemeSwitcher />
                        {/* SidebarTrigger remains for mobile */}
                        <SidebarTrigger className="md:hidden" />
                      </div>
                    </header>
                    <main className="flex-1 p-4 sm:p-6">
                      {children}
                    </main>
                  </SidebarInset>
                </SidebarProvider>
              </CategoryProvider>
              <Toaster />
            </TransactionsProvider>
          </PaymentMethodProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
