
import type { Metadata } from 'next';
import Link from 'next/link'; // Added Link
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/contexts/theme-provider';
import { TransactionsProvider } from '@/contexts/transactions-provider';
import { CategoryProvider } from '@/contexts/category-provider';
import { PaymentMethodProvider } from '@/contexts/payment-method-provider';
import { TransferProvider } from '@/contexts/transfer-provider';
import { CurrencyProvider } from '@/contexts/currency-provider'; // Import CurrencyProvider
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
import { SheetTitle } from '@/components/ui/sheet';
import { AppLogo } from './_components/app-logo';
import { MainNavigation } from './_components/main-navigation';
import { DesktopHeaderNavigation } from './_components/desktop-header-navigation';
import { ThemeSwitcher } from './_components/theme-switcher';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserCircle } from 'lucide-react';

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
          <CurrencyProvider> {/* Wrap with CurrencyProvider */}
            <PaymentMethodProvider>
              <CategoryProvider> 
                <TransactionsProvider> {/* TransactionsProvider needs CategoryProvider */}
                  <TransferProvider> {/* TransferProvider needs Transactions & PaymentMethods */}
                    <SidebarProvider>
                      <Sidebar collapsible="icon">
                        <SidebarHeader className="p-4 border-b md:hidden">
                          <AppLogo />
                          <SheetTitle className="sr-only">Main Menu</SheetTitle>
                        </SidebarHeader>
                        <SidebarContent>
                          <MainNavigation />
                        </SidebarContent>
                        <SidebarFooter className="p-2">
                        </SidebarFooter>
                      </Sidebar>
                      <SidebarInset>
                        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
                          <div className="flex items-center gap-x-4">
                            <AppLogo />
                            <DesktopHeaderNavigation />
                          </div>
                          <div className="flex items-center gap-x-2">
                            <ThemeSwitcher />
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="rounded-full">
                                  <UserCircle className="h-6 w-6" />
                                  <span className="sr-only">User menu</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                  <Link href="/settings">Settings</Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem disabled>Support</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem disabled>Log out</DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                            <SidebarTrigger className="md:hidden" />
                          </div>
                        </header>
                        <main className="flex-1 p-4 sm:p-6">
                          {children}
                        </main>
                      </SidebarInset>
                    </SidebarProvider>
                  </TransferProvider>
                </TransactionsProvider>
              </CategoryProvider>
              <Toaster />
            </PaymentMethodProvider>
          </CurrencyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
