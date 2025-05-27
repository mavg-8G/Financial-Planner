
"use client";
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';

export default function SettingsPage() {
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
            <h3 className="text-lg font-medium text-foreground mb-3">Localization</h3>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="multi-currency-switch" className="text-base font-medium">
                    Multi-Currency Support
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Enable this to manage transactions and accounts in different currencies.
                  </p>
                   <p className="text-xs text-destructive/80 mt-0.5">
                    (This feature is not yet implemented)
                  </p>
                </div>
                <Switch id="multi-currency-switch" disabled aria-label="Toggle multi-currency support" />
              </div>
              {/* Future localization settings like date format, language, etc. */}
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
