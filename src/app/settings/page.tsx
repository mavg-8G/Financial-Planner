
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
import { useLanguage } from '@/contexts/language-provider';
import { useTransactions } from '@/contexts/transactions-provider';
import { useCategories } from '@/contexts/category-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useTransfers } from '@/contexts/transfer-provider';
import { popularCurrencies, APP_LANGUAGES, LOCAL_STORAGE_KEYS, type AppLanguageCode } from '@/lib/constants';
import { convertToCSV, downloadCSV } from '@/lib/export-utils';
import { parseCSVToObjects } from '@/lib/import-utils';
import { useToast } from '@/hooks/use-toast';
import type { Transaction, PaymentMethod, Transfer } from '@/lib/types';
import { commonTranslations } from '@/lib/localization-utils';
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
  const { getUIText, selectedLanguage, setSelectedLanguage } = useLanguage();
  const { toast } = useToast();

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
      title: getUIText({ en: "Language Preference Updated", es: "Preferencia de Idioma Actualizada" }),
      description: getUIText({ en: `Selected language: ${APP_LANGUAGES.find(l => l.code === newLang)?.name}. Note: This is currently a UI placeholder and does not translate the app.`, es: `Idioma seleccionado: ${APP_LANGUAGES.find(l => l.code === newLang)?.name}. Nota: Actualmente esto es un marcador de posición y no traduce la aplicación.` }),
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
        title: getUIText({ en: "Data Exported", es: "Datos Exportados" }),
        description: getUIText({ en: "Your data has been exported to CSV files.", es: "Tus datos han sido exportados a archivos CSV." }),
      });

    } catch (error) {
      console.error("Error exporting data:", error);
      toast({
        title: getUIText({ en: "Export Failed", es: "Exportación Fallida" }),
        description: getUIText({ en: "An error occurred while exporting your data.", es: "Ocurrió un error al exportar tus datos." }),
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

    toast({ title: getUIText({ en: "Importing Data...", es: "Importando Datos..." }), description: getUIText({ en: "Please wait while your data is being imported and replaced.", es: "Por favor espera mientras tus datos son importados y reemplazados." }) });

    try {
      if (filesToImport.incomeCategories && filesToImport.expenseCategories) {
        const incomeText = await filesToImport.incomeCategories.text();
        const expenseText = await filesToImport.expenseCategories.text();
        const parsedIncome = (await parseCSVToObjects(incomeText)).map(obj => String(obj.category_name));
        const parsedExpense = (await parseCSVToObjects(expenseText)).map(obj => String(obj.category_name));
        replaceAllCategories(parsedIncome, parsedExpense);
      } else if (filesToImport.incomeCategories || filesToImport.expenseCategories) {
        errors.push(getUIText({en: "Both income and expense category files must be provided for category import.", es: "Ambos archivos de categorías de ingresos y gastos deben ser provistos para la importación."}));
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
          date: String(obj.date),
          description: obj.description ? String(obj.description) : undefined,
          paymentMethodId: String(obj.paymentMethodId),
        }));
        replaceAllTransactions(typedTransactions);
        toast({ title: getUIText({en: "Manual Balance Recalculation Needed", es: "Recálculo Manual de Saldos Necesario"}), description: getUIText({en: "Transactions imported. Balance account current balances were not automatically updated and may be incorrect. Future imports may improve this.", es: "Transacciones importadas. Los saldos actuales de las cuentas de saldo no se actualizaron automáticamente y pueden ser incorrectos. Futuras importaciones podrían mejorar esto."}), variant: "default", duration: 10000 });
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
          date: String(obj.date),
          description: obj.description ? String(obj.description) : undefined,
        }));
        replaceAllTransfers(typedTransfers);
      }

    } catch (error: any) {
      console.error("Error during import:", error);
      errors.push(`${getUIText({en: "Import failed:", es: "Importación fallida:"})} ${error.message || getUIText({en: "Unknown error", es: "Error desconocido"})}`);
      importSuccess = false;
    }

    if (importSuccess && errors.length === 0) {
      toast({
        title: getUIText({ en: "Import Successful", es: "Importación Exitosa" }),
        description: getUIText({ en: "Selected data has been imported and replaced.", es: "Los datos seleccionados han sido importados y reemplazados." }),
      });
    } else {
      toast({
        title: getUIText({ en: "Import Issues", es: "Problemas de Importación" }),
        description: `${getUIText({en: "Some parts of the import may have failed. Errors:", es: "Algunas partes de la importación pudieron haber fallado. Errores:"})} ${errors.join(', ')}`,
        variant: "destructive",
      });
    }
    setFilesToImport({});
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
      title: getUIText({ en: "All Data Deleted", es: "Todos los Datos Eliminados" }),
      description: getUIText({ en: "All financial data has been cleared and reset to defaults where applicable.", es: "Todos los datos financieros han sido eliminados y restablecidos a los valores predeterminados cuando aplica." }),
    });
  };

  const fileInputFields: { labelKey: Record<AppLanguageCode, string>; fileType: FileType; id: string }[] = [
    { labelKey: { en: "Transactions (transactions.csv)", es: "Transacciones (transactions.csv)" }, fileType: "transactions", id: "import-transactions-file" },
    { labelKey: { en: "Income Categories (income_categories.csv)", es: "Categorías de Ingresos (income_categories.csv)" }, fileType: "incomeCategories", id: "import-income-categories-file" },
    { labelKey: { en: "Expense Categories (expense_categories.csv)", es: "Categorías de Gastos (expense_categories.csv)" }, fileType: "expenseCategories", id: "import-expense-categories-file" },
    { labelKey: { en: "Balance Accounts (balance_accounts.csv)", es: "Cuentas de Saldo (balance_accounts.csv)" }, fileType: "balanceAccounts", id: "import-balance-accounts-file" },
    { labelKey: { en: "Transfers (transfers.csv)", es: "Transferencias (transfers.csv)" }, fileType: "transfers", id: "import-transfers-file" },
  ];

  const pageTitle = getUIText({ en: "Settings", es: "Configuración" });
  const preferencesTitle = getUIText({ en: "Preferences", es: "Preferencias" });
  const prefDesc = getUIText({ en: "Manage your application preferences.", es: "Gestiona las preferencias de tu aplicación." });
  const currencySettingsTitle = getUIText({ en: "Currency Settings", es: "Configuración de Moneda" });
  const defaultCurrencyLabel = getUIText({ en: "Default Currency", es: "Moneda Predeterminada" });
  const defaultCurrencyDesc = getUIText({ en: "Choose the default currency for displaying amounts. Stored values are in USD.", es: "Elige la moneda predeterminada para mostrar las cantidades. Los valores almacenados están en USD." });
  const conversionRatesTitle = getUIText({ en: "Conversion Rates (against 1 USD)", es: "Tasas de Conversión (contra 1 USD)" });
  const conversionRatesDesc = getUIText({ en: "Define how many units of each currency are equivalent to 1 US Dollar. These rates are used to display values in your selected default currency. Saved values are always in USD.", es: "Define cuántas unidades de cada moneda equivalen a 1 Dólar Estadounidense. Estas tasas se utilizan para mostrar valores en tu moneda predeterminada seleccionada. Los valores guardados siempre están en USD." });
  const enterRatePlaceholder = getUIText({ en: "Enter rate", es: "Ingresar tasa" });
  const languageTitle = getUIText({ en: "Language", es: "Idioma" });
  const appLangLabel = getUIText({ en: "Application Language", es: "Idioma de la Aplicación" });
  const appLangDesc = getUIText({ en: "Select your preferred language.", es: "Selecciona tu idioma preferido." });
  const langPlaceholderNote = getUIText({ en: "Note: Language selection is currently a UI placeholder. It does not yet translate the application content. Full internationalization is a future enhancement.", es: "Nota: La selección de idioma es actualmente un marcador de posición. Todavía no traduce el contenido de la aplicación. La internacionalización completa es una mejora futura." });
  const dataMgmtTitle = getUIText({ en: "Data Management", es: "Gestión de Datos" });
  const exportDataLabel = getUIText({ en: "Export Data", es: "Exportar Datos" });
  const exportDataDesc = getUIText({ en: "Export your financial data to individual CSV files. Monetary values are in USD.", es: "Exporta tus datos financieros a archivos CSV individuales. Los valores monetarios están en USD." });
  const exportButtonText = getUIText({ en: "Export All Data", es: "Exportar Todos los Datos" });
  const importDataLabel = getUIText({ en: "Import Data from CSV", es: "Importar Datos desde CSV" });
  const importWarning = getUIText({ en: "WARNING: Importing data will permanently delete ALL existing application data (transactions, categories, balance accounts, transfers) and replace it with the data from your CSV files. This action cannot be undone.", es: "ADVERTENCIA: Importar datos eliminará permanentemente TODOS los datos existentes de la aplicación (transacciones, categorías, cuentas de saldo, transferencias) y los reemplazará con los datos de tus archivos CSV. Esta acción no se puede deshacer." });
  const importFormatNote = getUIText({ en: "Ensure your CSV files match the format of the exported files. All monetary values in CSVs (e.g., amount_usd) must be in USD.", es: "Asegúrate de que tus archivos CSV coincidan con el formato de los archivos exportados. Todos los valores monetarios en los CSV (ej: amount_usd) deben estar en USD." });
  const importButtonText = getUIText({ en: "Import Data & Replace All", es: "Importar Datos y Reemplazar Todo" });
  const deleteAllDataLabel = getUIText({ en: "Delete All Data", es: "Eliminar Todos los Datos" });
  const deleteAllDataDesc = getUIText({ en: "Permanently delete all your financial data (transactions, categories, balance accounts, transfers) from this application. Your settings (default currency, conversion rates, theme) will NOT be affected. This action cannot be undone.", es: "Elimina permanentemente todos tus datos financieros (transacciones, categorías, cuentas de saldo, transferencias) de esta aplicación. Tus configuraciones (moneda predeterminada, tasas de conversión, tema) NO se verán afectadas. Esta acción no se puede deshacer." });
  const deleteButtonText = getUIText({ en: "Delete All Financial Data", es: "Eliminar Todos los Datos Financieros" });
  const confirmImportTitle = getUIText({ en: "Confirm Data Import & Replacement", es: "Confirmar Importación y Reemplazo de Datos" });
  const confirmImportDesc = getUIText({ en: "You are about to PERMANENTLY DELETE ALL existing application data and replace it with data from the selected CSV files. This action CANNOT BE UNDONE. Are you absolutely sure you want to proceed?", es: "Estás a punto de ELIMINAR PERMANENTEMENTE TODOS los datos existentes de la aplicación y reemplazarlos con los datos de los archivos CSV seleccionados. Esta acción NO SE PUEDE DESHACER. ¿Estás absolutamente seguro de que quieres continuar?" });
  const confirmImportAction = getUIText({ en: "Yes, Delete All Data and Import", es: "Sí, Eliminar Todos los Datos e Importar" });
  const confirmDeleteTitle = getUIText({ en: "Confirm Delete All Financial Data", es: "Confirmar Eliminación de Todos los Datos Financieros" });
  const confirmDeleteDesc = getUIText({ en: "You are about to PERMANENTLY DELETE all your financial data including: transactions, categories, balance accounts, and transfers. Your application settings (like default currency, conversion rates, and theme) will NOT be affected. This action CANNOT BE UNDONE. Are you absolutely sure you want to proceed?", es: "Estás a punto de ELIMINAR PERMANENTEMENTE todos tus datos financieros, incluyendo: transacciones, categorías, cuentas de saldo y transferencias. Las configuraciones de tu aplicación (como moneda predeterminada, tasas de conversión y tema) NO se verán afectadas. Esta acción NO SE PUEDE DESHACER. ¿Estás absolutamente seguro de que quieres continuar?" });
  const confirmDeleteAction = getUIText({ en: "Yes, Delete All Financial Data", es: "Sí, Eliminar Todos los Datos Financieros" });


  return (
    <div className="container mx-auto py-8 space-y-8">
      <h1 className="text-3xl font-bold text-foreground">{pageTitle}</h1>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">{preferencesTitle}</CardTitle>
          <CardDescription>{prefDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h3 className="text-lg font-medium text-foreground mb-3">{currencySettingsTitle}</h3>
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="default-currency-select" className="text-base font-medium">
                    {defaultCurrencyLabel}
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    {defaultCurrencyDesc}
                  </p>
                </div>
                <Select value={defaultCurrencyCode} onValueChange={updateDefaultCurrencyCode}>
                  <SelectTrigger id="default-currency-select" className="w-full sm:w-[200px]">
                    <SelectValue placeholder={getUIText({ en: "Select currency", es: "Seleccionar moneda" })} />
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
                  {conversionRatesTitle}
                </Label>
                <p className="text-xs text-muted-foreground mb-3 px-1">
                  {conversionRatesDesc}
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                  {popularCurrencies.filter(c => c.code !== 'USD').map(currency => (
                    <div key={currency.code} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3 border rounded-lg bg-secondary/30">
                      <Label htmlFor={`rate-${currency.code}`} className="text-sm sm:text-base font-medium flex-shrink-0">
                        1 USD = <span className="font-semibold text-primary">{getSymbol('USD')}1.00</span>
                        <span className="mx-1 text-muted-foreground">{getUIText({ en: "equals", es: "equivale a" })}</span>
                      </Label>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Input
                          id={`rate-${currency.code}`}
                          type="number"
                          step="0.0001"
                          placeholder={enterRatePlaceholder}
                          value={conversionRates[currency.code] ?? ''}
                          onChange={(e) => handleRateChange(currency.code, e.target.value)}
                          className="w-full sm:w-[120px] text-right bg-background"
                        />
                        <span className="font-medium text-foreground">{currency.code} ({currency.symbol})</span>
                      </div>
                    </div>
                  ))}
                  {popularCurrencies.filter(c => c.code !== 'USD').length === 0 && (
                     <p className="text-sm text-muted-foreground px-1 md:col-span-2">{getUIText({ en: "No other popular currencies configured for conversion rates.", es: "No hay otras monedas populares configuradas para tasas de conversión."})}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
          <Separator />
           <div>
            <h3 className="text-lg font-medium text-foreground mb-3">{languageTitle}</h3>
             <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-4 border rounded-lg">
                <div>
                  <Label htmlFor="language-select" className="text-base font-medium">
                    {appLangLabel}
                  </Label>
                   <p className="text-xs text-muted-foreground mt-1">
                    {appLangDesc}
                  </p>
                </div>
                <Select value={selectedLanguage} onValueChange={(value) => handleLanguageChange(value as AppLanguageCode)}>
                  <SelectTrigger id="language-select" className="w-full sm:w-[200px]">
                    <SelectValue placeholder={getUIText({ en: "Select language", es: "Seleccionar idioma" })} />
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
                {langPlaceholderNote}
              </p>
          </div>
        </CardContent>
      </Card>
          
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">{dataMgmtTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 border rounded-lg">
            <Label className="text-base font-medium">
              {exportDataLabel}
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              {exportDataDesc}
            </p>
            <Button variant="outline" className="mt-3" onClick={handleExportData}>{exportButtonText}</Button>
          </div>

          <Separator />

          <div className="p-4 border rounded-lg border-destructive/50">
            <Label className="text-base font-medium text-destructive">
              {importDataLabel}
            </Label>
            <p className="text-xs text-destructive/90 mt-1 font-semibold">
              {importWarning}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {importFormatNote}
            </p>
            <div className="space-y-3 mt-4">
              {fileInputFields.map(field => (
                <div key={field.fileType}>
                  <Label htmlFor={field.id} className="text-sm font-medium">{getUIText(field.labelKey)}</Label>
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
              {importButtonText}
            </Button>
          </div>

          <Separator />
          
          <div className="p-4 border rounded-lg bg-destructive/5 border-destructive/20">
            <Label className="text-base font-medium text-destructive">
              {deleteAllDataLabel}
            </Label>
            <p className="text-xs text-muted-foreground mt-1">
              {deleteAllDataDesc}
            </p>
            <Button 
              variant="destructive" 
              className="mt-3" 
              onClick={() => setIsDeleteAllConfirmOpen(true)}
            >
              {deleteButtonText}
            </Button>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={isImportConfirmOpen} onOpenChange={setIsImportConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmImportTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-destructive font-semibold">
              {confirmImportDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleImportConfirmed}
              className="bg-destructive hover:bg-destructive/90"
            >
              {confirmImportAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isDeleteAllConfirmOpen} onOpenChange={setIsDeleteAllConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmDeleteTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-destructive font-semibold">
             {confirmDeleteDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setIsDeleteAllConfirmOpen(false)}>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAllDataConfirmed}
              className="bg-destructive hover:bg-destructive/90"
            >
              {confirmDeleteAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
