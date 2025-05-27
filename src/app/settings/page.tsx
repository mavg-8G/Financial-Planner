
"use client";
import type React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from '@/components/ui/button';
import { useCurrency } from '@/contexts/currency-provider';
import { popularCurrencies } from '@/lib/constants';

export default function SettingsPage() {
  const {
    defaultCurrencyCode,
    updateDefaultCurrencyCode,
    conversionRates,
    updateConversionRate,
    getSymbol,
  } = useCurrency();

  const handleRateChange = (code: string, value: string) => {
    const rate = parseFloat(value);
    if (!isNaN(rate) && rate > 0) {
      updateConversionRate(code, rate);
    } else if (value === '') {
      updateConversionRate(code, null); // Allow clearing the rate
    }
  };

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
            <h3 className="text-lg font-medium text-foreground mb-3">Currency Settings</h3>
            <div className="space-y-4">
              {/* Default Currency Selector */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="default-currency-select" className="text-base font-medium">
                    Default Currency
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose the default currency for displaying amounts.
                  </p>
                </div>
                <Select value={defaultCurrencyCode} onValueChange={updateDefaultCurrencyCode}>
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
              <p className="text-xs text-muted-foreground mt-1 px-1">
                Changing the default currency symbol affects display only.
                Values are not converted. Use conversion rates below for reference.
              </p>

              {/* Conversion Rates Inputs - Moved Here */}
              <div className="pt-4">
                <Label className="text-base font-medium block mb-2">
                  Conversion Rates (against 1 USD)
                </Label>
                <p className="text-xs text-muted-foreground mb-3 px-1">
                  Define how many units of each currency are equivalent to 1 US Dollar. These rates are for reference.
                </p>
                <div className="space-y-3">
                  {popularCurrencies.filter(c => c.code !== 'USD').map(currency => (
                    <div key={currency.code} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 border rounded-lg bg-secondary/30">
                      <Label htmlFor={`rate-${currency.code}`} className="text-sm sm:text-base font-medium flex-shrink-0">
                        1 USD = <span className="font-semibold text-primary">{getSymbol('USD')}1.00</span>
                        <span className="mx-1 text-muted-foreground">equals</span>
                      </Label>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Input
                          id={`rate-${currency.code}`}
                          type="number"
                          step="0.0001"
                          placeholder="Enter rate"
                          value={conversionRates[currency.code] ?? ''}
                          onChange={(e) => handleRateChange(currency.code, e.target.value)}
                          className="w-full sm:w-[150px] text-right bg-background"
                        />
                        <span className="font-medium text-foreground">{currency.code} ({currency.symbol})</span>
                      </div>
                    </div>
                  ))}
                  {popularCurrencies.filter(c => c.code !== 'USD').length === 0 && (
                    <p className="text-sm text-muted-foreground px-1">No other popular currencies configured for conversion rates.</p>
                  )}
                </div>
              </div>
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

      {/* The separate "Conversion Rates" Card is now removed */}
    </div>
  );
}
