
import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/contexts/theme-provider';
import { TransactionsProvider } from '@/contexts/transactions-provider';
import { CategoryProvider } from '@/contexts/category-provider';
import { PaymentMethodProvider } from '@/contexts/payment-method-provider'; // Added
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
import { ThemeSwitcher } from './_components/theme-switcher';
// import { Button } from '@/components/ui/button'; // For UserNav example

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
          <PaymentMethodProvider> {/* Added PaymentMethodProvider wrapper */}
            <TransactionsProvider>
              <CategoryProvider> 
                <SidebarProvider>
                  <Sidebar collapsible="icon">
                    <SidebarHeader className="p-4">
                      <AppLogo />
                    </SidebarHeader>
                    <SidebarContent>
                      <MainNavigation />
                    </SidebarContent>
                    <SidebarFooter className="p-2">
                      {/* UserNav can be placed here later if needed */}
                    </SidebarFooter>
                  </Sidebar>
                  <SidebarInset>
                    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-sm sm:h-16 sm:px-6">
                      <SidebarTrigger className="md:hidden" />
                      <div className="flex-1">
                        {/* Header content, e.g., page title or search bar */}
                      </div>
                      <ThemeSwitcher />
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
