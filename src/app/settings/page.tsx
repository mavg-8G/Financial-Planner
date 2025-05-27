
"use client";
import type React from 'react';
import { useState } from 'react';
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
import { useTransactions } from '@/contexts/transactions-provider';
import { useCategories } from '@/contexts/category-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useTransfers } from '@/contexts/transfer-provider';
import { popularCurrencies } from '@/lib/constants';
import { convertToCSV, downloadCSV } from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const {
    defaultCurrencyCode,
    updateDefaultCurrencyCode,
    conversionRates,
    updateConversionRate,
    getSymbol,
  } = useCurrency();
  const { toast } = useToast();

  const { transactions } = useTransactions();
  const { incomeCategories, expenseCategories } = useCategories();
  const { paymentMethods } = usePaymentMethods();
  const { transfers } = useTransfers();


  const handleRateChange = (code: string, value: string) => {
    const rate = parseFloat(value);
    if (!isNaN(rate) && rate > 0) {
      updateConversionRate(code, rate);
    } else if (value === '') {
      updateConversionRate(code, null); // Allow clearing the rate
    }
  };

  const handleExportData = async () => {
    try {
      // 1. Transactions
      const transactionsCSV = convertToCSV(transactions.map(t => ({
        id: t.id,
        type: t.type,
        amount_usd: t.amount, // Amount is stored in USD
        category: t.category,
        date: t.date,
        description: t.description || '',
        paymentMethodId: t.paymentMethodId
      })), ['id', 'type', 'amount_usd', 'category', 'date', 'description', 'paymentMethodId']);
      downloadCSV(transactionsCSV, 'transactions.csv');

      // 2. Income Categories
      const incomeCategoriesCSV = convertToCSV(incomeCategories.map(cat => ({ category_name: cat })), ['category_name']);
      downloadCSV(incomeCategoriesCSV, 'income_categories.csv');

      // 3. Expense Categories
      const expenseCategoriesCSV = convertToCSV(expenseCategories.map(cat => ({ category_name: cat })), ['category_name']);
      downloadCSV(expenseCategoriesCSV, 'expense_categories.csv');

      // 4. Payment Methods (Balance Accounts)
      const paymentMethodsCSV = convertToCSV(paymentMethods.map(pm => ({
        id: pm.id,
        name: pm.name,
        type: pm.type,
        initialBalance_usd: pm.initialBalance, // Stored in USD
        currentBalance_usd: pm.currentBalance  // Stored in USD
      })), ['id', 'name', 'type', 'initialBalance_usd', 'currentBalance_usd']);
      downloadCSV(paymentMethodsCSV, 'balance_accounts.csv');

      // 5. Transfers
      const transfersCSV = convertToCSV(transfers.map(tr => ({
        id: tr.id,
        fromPaymentMethodId: tr.fromPaymentMethodId,
        toPaymentMethodId: tr.toPaymentMethodId,
        amount_usd: tr.amount, // Stored in USD
        fee_usd: tr.fee,       // Stored in USD
        date: tr.date,
        description: tr.description || ''
      })), ['id', 'fromPaymentMethodId', 'toPaymentMethodId', 'amount_usd', 'fee_usd', 'date', 'description']);
      downloadCSV(transfersCSV, 'transfers.csv');
      
      toast({
        title: "Data Exported",
        description: "Your data has been exported to CSV files.",
      });

    } catch (error) {
      console.error("Error exporting data:", error);
      toast({
        title: "Export Failed",
        description: "An error occurred while exporting your data.",
        variant: "destructive",
      });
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
                    Stored values are always in USD.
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
             
              {/* Conversion Rates Inputs */}
              <div className="pt-4">
                <Label className="text-base font-medium block mb-2">
                  Conversion Rates (for display purposes)
                </Label>
                <p className="text-xs text-muted-foreground mb-3 px-1">
                  Define how many units of each currency are equivalent to 1 US Dollar.
                  These rates are used to display values in your selected default currency.
                  All data is stored in USD.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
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
                          className="w-full sm:w-[120px] text-right bg-background"
                        />
                        <span className="font-medium text-foreground">{currency.code} ({currency.symbol})</span>
                      </div>
                    </div>
                  ))}
                  {popularCurrencies.filter(c => c.code !== 'USD').length === 0 && (
                    <p className="text-sm text-muted-foreground px-1 md:col-span-2">No other popular currencies configured for conversion rates.</p>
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
                  Export your financial data (transactions, categories, balance accounts, transfers) to individual CSV files. All monetary values will be in USD.
                </p>
                <Button variant="outline" className="mt-2" onClick={handleExportData}>Export Data</Button>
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
