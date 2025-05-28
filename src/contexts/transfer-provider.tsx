
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import type { Transfer } from '@/lib/types';
import { useTransactions } from '@/contexts/transactions-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCategories } from '@/contexts/category-provider';
import { useCurrency } from './currency-provider'; 
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from './language-provider'; // Import useLanguage
import { formatISO } from 'date-fns';

interface TransferContextType {
  transfers: Transfer[]; 
  addTransfer: (transferDataInSelectedCurrency: Omit<Transfer, 'id' | 'fee'> & { fee?: number }) => Promise<boolean>;
  getTransfers: () => Transfer[];
  replaceAllTransfers: (newTransfers: Transfer[]) => void;
  deleteAllTransfers: () => void;
}

const TransferContext = createContext<TransferContextType | undefined>(undefined);

export const TransferProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transfers, setTransfers] = useLocalStorage<Transfer[]>(LOCAL_STORAGE_KEYS.TRANSFERS, []);
  const { addTransaction } = useTransactions();
  const { getPaymentMethodById } = usePaymentMethods();
  const { incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory } = useCategories();
  const { convertToUSD, selectedCurrency } = useCurrency(); 
  const { toast } = useToast();
  const { getUIText } = useLanguage(); // Use language context

  const ensureCategoryExists = useCallback(async (categoryName: string, type: 'income' | 'expense') => {
    const checkCategories = type === 'income' ? incomeCategories : expenseCategories;
    if (!checkCategories.find(c => c.toLowerCase() === categoryName.toLowerCase())) {
      if (type === 'income') {
        addIncomeCategory(categoryName);
      } else {
        addExpenseCategory(categoryName);
      }
      await new Promise(resolve => setTimeout(resolve, 50)); 
    }
  }, [incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory]);


  const addTransfer = useCallback(async (transferDataInSelectedCurrency: Omit<Transfer, 'id' | 'fee'> & { fee?: number }): Promise<boolean> => {
    const { fromPaymentMethodId, toPaymentMethodId, date, description } = transferDataInSelectedCurrency;
    const amountInSelectedCurrency = transferDataInSelectedCurrency.amount;
    const feeInSelectedCurrency = transferDataInSelectedCurrency.fee || 0;

    const fromAccount = getPaymentMethodById(fromPaymentMethodId);
    const toAccount = getPaymentMethodById(toPaymentMethodId);

    if (!fromAccount || !toAccount) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Invalid source or destination account.', es: 'Cuenta de origen o destino inválida.' }), variant: 'destructive' });
      return false;
    }

    if (fromPaymentMethodId === toPaymentMethodId) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Source and destination accounts cannot be the same.', es: 'Las cuentas de origen y destino no pueden ser la misma.' }), variant: 'destructive' });
      return false;
    }
    
    await ensureCategoryExists('Internal Transfer Out', 'expense');
    await ensureCategoryExists('Internal Transfer In', 'income');
    if (feeInSelectedCurrency > 0) {
      await ensureCategoryExists('Transfer Fee', 'expense');
    }

    const amountInUSD = convertToUSD(amountInSelectedCurrency, selectedCurrency.code);
    const feeInUSD = convertToUSD(feeInSelectedCurrency, selectedCurrency.code);

    try {
      addTransaction({
        type: 'expense',
        amount: amountInSelectedCurrency, 
        category: 'Internal Transfer Out',
        date: date,
        description: `${getUIText({ en: 'Transfer to', es: 'Transferencia a' })} ${toAccount.name}${description ? ` - ${description}` : ''}`,
        paymentMethodId: fromPaymentMethodId,
      });

      addTransaction({
        type: 'income',
        amount: amountInSelectedCurrency, 
        category: 'Internal Transfer In',
        date: date,
        description: `${getUIText({ en: 'Transfer from', es: 'Transferencia de' })} ${fromAccount.name}${description ? ` - ${description}` : ''}`,
        paymentMethodId: toPaymentMethodId,
      });

      if (feeInSelectedCurrency > 0) {
        addTransaction({
          type: 'expense',
          amount: feeInSelectedCurrency, 
          category: 'Transfer Fee',
          date: date,
          description: `${getUIText({ en: 'Fee for transfer to', es: 'Comisión por transferencia a' })} ${toAccount.name}${description ? ` - ${description}` : ''}`,
          paymentMethodId: fromPaymentMethodId,
        });
      }

      const newTransfer: Transfer = {
        id: crypto.randomUUID(),
        fromPaymentMethodId,
        toPaymentMethodId,
        amount: amountInUSD, 
        fee: feeInUSD,       
        date: formatISO(new Date(date), { representation: 'date' }),
        description,
      };
      setTransfers(prev => [...prev, newTransfer].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      
      toast({ title: getUIText({ en: 'Transfer Successful', es: 'Transferencia Exitosa' }), description: getUIText({ en: `Moved ${selectedCurrency.symbol}${amountInSelectedCurrency.toFixed(2)} from ${fromAccount.name} to ${toAccount.name}.`, es: `Movido ${selectedCurrency.symbol}${amountInSelectedCurrency.toFixed(2)} de ${fromAccount.name} a ${toAccount.name}.` }) });
      return true;
    } catch (error) {
      console.error("Error processing transfer:", error);
      toast({ title: getUIText({ en: 'Transfer Failed', es: 'Transferencia Fallida' }), description: getUIText({ en: 'Could not complete the transfer.', es: 'No se pudo completar la transferencia.' }), variant: 'destructive' });
      return false;
    }
  }, [addTransaction, getPaymentMethodById, setTransfers, toast, ensureCategoryExists, convertToUSD, selectedCurrency, getUIText]);

  const getTransfers = useCallback(() => { 
    return transfers.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transfers]);

  const replaceAllTransfers = useCallback((newTransfers: Transfer[]) => {
    setTransfers(newTransfers.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    toast({ title: getUIText({ en: 'Transfers Imported', es: 'Transferencias Importadas' }), description: getUIText({ en: 'All transfers have been replaced.', es: 'Todas las transferencias han sido reemplazadas.' }) });
  }, [setTransfers, toast, getUIText]);

  const deleteAllTransfers = useCallback(() => {
    setTransfers([]);
    toast({ title: getUIText({ en: 'All Transfers Deleted', es: 'Todas las Transferencias Eliminadas' }), description: getUIText({ en: 'All transfer records have been cleared.', es: 'Todos los registros de transferencias han sido eliminados.' }) });
  }, [setTransfers, toast, getUIText]);

  const contextValue = useMemo(() => ({
    transfers,
    addTransfer,
    getTransfers,
    replaceAllTransfers,
    deleteAllTransfers,
  }), [transfers, addTransfer, getTransfers, replaceAllTransfers, deleteAllTransfers]);

  return <TransferContext.Provider value={contextValue}>{children}</TransferContext.Provider>;
};

export const useTransfers = () => {
  const context = useContext(TransferContext);
  if (context === undefined) {
    throw new Error('useTransfers must be used within a TransferProvider');
  }
  return context;
};
