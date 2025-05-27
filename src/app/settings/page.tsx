
"use client";
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Minimal Button component for placeholder functionality
// In a real scenario, you'd import this from '@/components/ui/button'
const Button = ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {variant?: string}) => (
  <button 
    {...props} 
    className={`px-4 py-2 rounded-md text-sm font-medium border
      ${props.disabled ? 'opacity-50 cursor-not-allowed' : ''}
      ${props.variant === 'destructive' ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90 border-destructive' 
                                        : 'bg-background hover:bg-accent hover:text-accent-foreground border-input'}
    `}
  >
    {children}
  </button>
);

const popularCurrencies = [
  { code: 'USD', name: 'US Dollar' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'JPY', name: 'Japanese Yen' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'CHF', name: 'Swiss Franc' },
];

export default function SettingsPage() {
  const [defaultCurrency, setDefaultCurrency] = useState<string>('USD'); // Default to USD

  return (
    <div className="container mx-auto py-8 space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Settings</h1>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Preferences</CardTitle>
          <CardDescription>Manage your application preferences and settings.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-foreground mb-2">General</h3>
            {/* Future general settings can go here */}
            <p className="text-sm text-muted-foreground">No general settings available yet.</p>
          </div>

          <Separator />

          <div>
            <h3 className="text-lg font-medium text-foreground mb-3">Currency Settings</h3>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="default-currency-select" className="text-base font-medium">
                    Default Currency
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose the default currency for your financial entries.
                  </p>
                </div>
                <Select value={defaultCurrency} onValueChange={setDefaultCurrency}>
                  <SelectTrigger id="default-currency-select" className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {popularCurrencies.map(currency => (
                      <SelectItem key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
               <p className="text-xs text-muted-foreground mt-1">
                    Note: Changing the default currency here is currently a UI placeholder.
                    It does not yet affect calculations or transaction entries. Full multi-currency support is a future enhancement.
                </p>
            </div>
          </div>
          
           <Separator />

            <div>
                <h3 className="text-lg font-medium text-foreground mb-3">Data Management</h3>
                <div className="space-y-4">
                    <div className="p-4 border rounded-lg">
                        <Label className="text-base font-medium">
                            Export Data
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                            Export your financial data (transactions, categories, etc.) to a CSV file.
                        </p>
                        <Button variant="outline" className="mt-2" disabled>Export (Coming Soon)</Button>
                    </div>
                    <div className="p-4 border rounded-lg bg-destructive/5 border-destructive/20">
                         <Label className="text-base font-medium text-destructive">
                            Delete All Data
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                            Permanently delete all your financial data from this application. This action cannot be undone.
                        </p>
                        <Button variant="destructive" className="mt-2" disabled>Delete All Data (Coming Soon)</Button>
                    </div>
                </div>
            </div>
        </CardContent>
      </Card>
    </div>
  );
}
