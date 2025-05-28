
"use client";
import type React from 'react';
import { useState, useCallback } from 'react';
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
import { popularCurrencies, APP_LANGUAGES, LOCAL_STORAGE_KEYS, type AppLanguageCode } from '@/lib/constants';
import { convertToCSV, downloadCSV } from '@/lib/export-utils';
import { parseCSVToObjects } from '@/lib/import-utils';
import { useToast } from '@/hooks/use-toast';
import type { Transaction, PaymentMethod, Transfer } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type FileType = 'transactions' | 'incomeCategories' | 'expenseCategories' | 'balanceAccounts' | 'transfers';

export default function SettingsPage() {
  const {
    defaultCurrencyCode,
    updateDefaultCurrencyCode,
    conversionRates,
    updateConversionRate,
    getSymbol,
  } = useCurrency();
  const { toast } = useToast();

  const [selectedLanguage, setSelectedLanguage] = useLocalStorage<AppLanguageCode>(
    LOCAL_STORAGE_KEYS.LANGUAGE_PREFERENCE,
    'en'
  );

  const { transactions, replaceAllTransactions, deleteAllTransactions } = useTransactions();
  const { incomeCategories, expenseCategories, replaceAllCategories, resetAllCategoriesToDefaults } = useCategories();
  const { paymentMethods, replaceAllPaymentMethods, resetAllPaymentMethodsToDefaults } = usePaymentMethods();
  const { transfers, replaceAllTransfers, deleteAllTransfers } = useTransfers();

  const [isImportConfirmOpen, setIsImportConfirmOpen] = useState(false);
  const [filesToImport, setFilesToImport] = useState<{ [key in FileType]?: File }>({});
  const [isDeleteAllConfirmOpen, setIsDeleteAllConfirmOpen] = useState(false);


  const handleRateChange = (code: string, value: string) => {
    const rate = parseFloat(value);
    if (!isNaN(rate) && rate > 0) {
      updateConversionRate(code, rate);
    } else if (value === '') {
      updateConversionRate(code, null); 
    }
  };

  const handleLanguageChange = (newLang: AppLanguageCode) => {
    setSelectedLanguage(newLang);
    toast({
      title: "Language Preference Updated",
      description: `Selected language: ${APP_LANGUAGES.find(l => l.code === newLang)?.name}. Note: This is currently a UI placeholder and does not translate the app.`,
    });
  };

  const handleExportData = async () => {
    try {
      const transactionsCSV = convertToCSV(transactions.map(t => ({
        id: t.id,
        type: t.type,
        amount_usd: t.amount,
        category: t.category,
        date: t.date,
        description: t.description || '',
        paymentMethodId: t.paymentMethodId
      })), ['id', 'type', 'amount_usd', 'category', 'date', 'description', 'paymentMethodId']);
      downloadCSV(transactionsCSV, 'transactions.csv');

      const incomeCategoriesCSV = convertToCSV(incomeCategories.map(cat => ({ category_name: cat })), ['category_name']);
      downloadCSV(incomeCategoriesCSV, 'income_categories.csv');

      const expenseCategoriesCSV = convertToCSV(expenseCategories.map(cat => ({ category_name: cat })), ['category_name']);
      downloadCSV(expenseCategoriesCSV, 'expense_categories.csv');

      const paymentMethodsCSV = convertToCSV(paymentMethods.map(pm => ({
        id: pm.id,
        name: pm.name,
        type: pm.type,
        initialBalance_usd: pm.initialBalance,
        currentBalance_usd: pm.currentBalance
      })), ['id', 'name', 'type', 'initialBalance_usd', 'currentBalance_usd']);
      downloadCSV(paymentMethodsCSV, 'balance_accounts.csv');

      const transfersCSV = convertToCSV(transfers.map(tr => ({
        id: tr.id,
        fromPaymentMethodId: tr.fromPaymentMethodId,
        toPaymentMethodId: tr.toPaymentMethodId,
        amount_usd: tr.amount,
        fee_usd: tr.fee,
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

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>, fileType: FileType) => {
    if (event.target.files && event.target.files[0]) {
      setFilesToImport(prev => ({ ...prev, [fileType]: event.target.files![0] }));
    } else {
      setFilesToImport(prev => {
        const newState = {...prev};
        delete newState[fileType];
        return newState;
      });
    }
  };

  const handleImportConfirmed = async () => {
    setIsImportConfirmOpen(false);
    let importSuccess = true;
    let errors: string[] = [];

    toast({ title: "Importing Data...", description: "Please wait while your data is being imported and replaced." });

    try {
      // Order of import: Categories, Balance Accounts, Transactions, Transfers
      if (filesToImport.incomeCategories && filesToImport.expenseCategories) {
        const incomeText = await filesToImport.incomeCategories.text();
        const expenseText = await filesToImport.expenseCategories.text();
        const parsedIncome = (await parseCSVToObjects(incomeText)).map(obj => String(obj.category_name));
        const parsedExpense = (await parseCSVToObjects(expenseText)).map(obj => String(obj.category_name));
        replaceAllCategories(parsedIncome, parsedExpense);
      } else if (filesToImport.incomeCategories || filesToImport.expenseCategories) {
        errors.push("Both income and expense category files must be provided for category import.");
        importSuccess = false;
      }
      
      if (filesToImport.balanceAccounts && importSuccess) {
        const text = await filesToImport.balanceAccounts.text();
        const parsed = await parseCSVToObjects(text);
        const typedMethods: PaymentMethod[] = parsed.map(obj => ({
          id: String(obj.id),
          name: String(obj.name),
          type: obj.type as PaymentMethod['type'],
          initialBalance: parseFloat(obj.initialBalance_usd) || 0,
          currentBalance: parseFloat(obj.currentBalance_usd) || 0,
        }));
        replaceAllPaymentMethods(typedMethods);
      }

      if (filesToImport.transactions && importSuccess) {
        const text = await filesToImport.transactions.text();
        const parsed = await parseCSVToObjects(text);
        const typedTransactions: Transaction[] = parsed.map(obj => ({
          id: String(obj.id),
          type: obj.type as Transaction['type'],
          amount: parseFloat(obj.amount_usd) || 0,
          category: String(obj.category),
          date: String(obj.date), // Assuming YYYY-MM-DD
          description: obj.description ? String(obj.description) : undefined,
          paymentMethodId: String(obj.paymentMethodId),
        }));
        replaceAllTransactions(typedTransactions);
        toast({ title: "Manual Balance Recalculation Needed", description: "Transactions imported. Balance account current balances were not automatically updated and may be incorrect. Future imports may improve this.", variant: "default", duration: 10000 });
      }
      
      if (filesToImport.transfers && importSuccess) {
        const text = await filesToImport.transfers.text();
        const parsed = await parseCSVToObjects(text);
        const typedTransfers: Transfer[] = parsed.map(obj => ({
          id: String(obj.id),
          fromPaymentMethodId: String(obj.fromPaymentMethodId),
          toPaymentMethodId: String(obj.toPaymentMethodId),
          amount: parseFloat(obj.amount_usd) || 0,
          fee: parseFloat(obj.fee_usd) || 0,
          date: String(obj.date), // Assuming YYYY-MM-DD
          description: obj.description ? String(obj.description) : undefined,
        }));
        replaceAllTransfers(typedTransfers);
      }

    } catch (error: any) {
      console.error("Error during import:", error);
      errors.push(`Import failed: ${error.message || "Unknown error"}`);
      importSuccess = false;
    }

    if (importSuccess && errors.length === 0) {
      toast({
        title: "Import Successful",
        description: "Selected data has been imported and replaced.",
      });
    } else {
      toast({
        title: "Import Issues",
        description: `Some parts of the import may have failed. Errors: ${errors.join(', ')}`,
        variant: "destructive",
      });
    }
    setFilesToImport({}); // Clear selected files
    (document.getElementById('import-transactions-file') as HTMLInputElement).value = '';
    (document.getElementById('import-income-categories-file') as HTMLInputElement).value = '';
    (document.getElementById('import-expense-categories-file') as HTMLInputElement).value = '';
    (document.getElementById('import-balance-accounts-file') as HTMLInputElement).value = '';
    (document.getElementById('import-transfers-file') as HTMLInputElement).value = '';
  };

  const handleDeleteAllDataConfirmed = () => {
    deleteAllTransactions();
    resetAllCategoriesToDefaults();
    resetAllPaymentMethodsToDefaults();
    deleteAllTransfers();
    setIsDeleteAllConfirmOpen(false);
    toast({
      title: "All Data Deleted",
      description: "All financial data has been cleared and reset to defaults where applicable.",
    });
  };

  const fileInputFields: { label: string; fileType: FileType; id: string }[] = [
    { label: "Transactions (transactions.csv)", fileType: "transactions", id: "import-transactions-file" },
    { label: "Income Categories (income_categories.csv)", fileType: "incomeCategories", id: "import-income-categories-file" },
    { label: "Expense Categories (expense_categories.csv)", fileType: "expenseCategories", id: "import-expense-categories-file" },
    { label: "Balance Accounts (balance_accounts.csv)", fileType: "balanceAccounts", id: "import-balance-accounts-file" },
    { label: "Transfers (transfers.csv)", fileType: "transfers", id: "import-transfers-file" },
  ];


  return (
    <div className="container mx-auto py-8 space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Settings</h1>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Preferences</CardTitle>
          <CardDescription>Manage your application preferences.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-foreground mb-3">Currency Settings</h3>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="default-currency-select" className="text-base font-medium">
                    Default Currency
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose the default currency for displaying amounts. Stored values are in USD.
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
             
              <div className="pt-4">
                <Label className="text-base font-medium block mb-2">
                  Conversion Rates (against 1 USD)
                </Label>
                <p className="text-xs text-muted-foreground mb-3 px-1">
                  Define how many units of each currency are equivalent to 1 US Dollar.
                  These rates are used to display values in your selected default currency.
                  Saved values are always in USD.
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
            <h3 className="text-lg font-medium text-foreground mb-3">Language</h3>
             <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="language-select" className="text-base font-medium">
                    Application Language
                  </Label>
                   <p className="text-xs text-muted-foreground mt-1">
                    Select your preferred language.
                  </p>
                </div>
                <Select value={selectedLanguage} onValueChange={(value) => handleLanguageChange(value as AppLanguageCode)}>
                  <SelectTrigger id="language-select" className="w-full sm:w-[200px]">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    {APP_LANGUAGES.map(lang => (
                      <SelectItem key={lang.code} value={lang.code}>
                        {lang.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <p className="text-xs text-muted-foreground mt-2 px-1">
                Note: Language selection is currently a UI placeholder. It does not yet translate the application content. Full internationalization is a future enhancement.
              </p>
          </div>
        </CardContent>
      </Card>
          
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Data Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 border rounded-lg">
            <Label className="text-base font-medium">
              Export Data
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Export your financial data to individual CSV files. Monetary values are in USD.
            </p>
            <Button variant="outline" className="mt-3" onClick={handleExportData}>Export All Data</Button>
          </div>

          <Separator />

          <div className="p-4 border rounded-lg border-destructive/50">
            <Label className="text-base font-medium text-destructive">
              Import Data from CSV
            </Label>
            <p className="text-xs text-destructive/90 mt-1 font-semibold">
              WARNING: Importing data will permanently delete ALL existing application data
              (transactions, categories, balance accounts, transfers) and replace it with the
              data from your CSV files. This action cannot be undone.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Ensure your CSV files match the format of the exported files. All monetary values in CSVs (e.g., amount_usd) must be in USD.
            </p>
            <div className="space-y-3 mt-4">
              {fileInputFields.map(field => (
                <div key={field.fileType}>
                  <Label htmlFor={field.id} className="text-sm font-medium">{field.label}</Label>
                  <Input
                    id={field.id}
                    type="file"
                    accept=".csv"
                    onChange={(e) => handleFileChange(e, field.fileType)}
                    className="mt-1"
                  />
                </div>
              ))}
            </div>
            <Button 
              variant="destructive" 
              className="mt-4" 
              onClick={() => setIsImportConfirmOpen(true)}
              disabled={Object.keys(filesToImport).length === 0}
            >
              Import Data & Replace All
            </Button>
          </div>

          <Separator />
          
          <div className="p-4 border rounded-lg bg-destructive/5 border-destructive/20">
            <Label className="text-base font-medium text-destructive">
              Delete All Data
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              Permanently delete all your financial data (transactions, categories, balance accounts, transfers) from this application. 
              Your settings (default currency, conversion rates, theme) will NOT be affected. This action cannot be undone.
            </p>
            <Button 
              variant="destructive" 
              className="mt-3" 
              onClick={() => setIsDeleteAllConfirmOpen(true)}
            >
              Delete All Financial Data
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={isImportConfirmOpen} onOpenChange={setIsImportConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Data Import & Replacement</AlertDialogTitle>
            <AlertDialogDescription className="text-destructive font-semibold">
              You are about to PERMANENTLY DELETE ALL existing application data and replace it
              with data from the selected CSV files. This action CANNOT BE UNDONE.
              <br /><br />
              Are you absolutely sure you want to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleImportConfirmed}
              className="bg-destructive hover:bg-destructive/90"
            >
              Yes, Delete All Data and Import
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDeleteAllConfirmOpen} onOpenChange={setIsDeleteAllConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Delete All Financial Data</AlertDialogTitle>
            <AlertDialogDescription className="text-destructive font-semibold">
              You are about to PERMANENTLY DELETE all your financial data including:
              transactions, categories, balance accounts, and transfers.
              <br /><br />
              Your application settings (like default currency, conversion rates, and theme) will NOT be affected.
              <br /><br />
              This action CANNOT BE UNDONE. Are you absolutely sure you want to proceed?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteAllConfirmOpen(false)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAllDataConfirmed}
              className="bg-destructive hover:bg-destructive/90"
            >
              Yes, Delete All Financial Data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
