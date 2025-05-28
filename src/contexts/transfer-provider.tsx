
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
      toast({ title: 'Error', description: 'Invalid source or destination account.', variant: 'destructive' });
      return false;
    }

    if (fromPaymentMethodId === toPaymentMethodId) {
      toast({ title: 'Error', description: 'Source and destination accounts cannot be the same.', variant: 'destructive' });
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
        description: `Transfer to ${toAccount.name}${description ? ` - ${description}` : ''}`,
        paymentMethodId: fromPaymentMethodId,
      });

      addTransaction({
        type: 'income',
        amount: amountInSelectedCurrency, 
        category: 'Internal Transfer In',
        date: date,
        description: `Transfer from ${fromAccount.name}${description ? ` - ${description}` : ''}`,
        paymentMethodId: toPaymentMethodId,
      });

      if (feeInSelectedCurrency > 0) {
        addTransaction({
          type: 'expense',
          amount: feeInSelectedCurrency, 
          category: 'Transfer Fee',
          date: date,
          description: `Fee for transfer to ${toAccount.name}${description ? ` - ${description}` : ''}`,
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
      
      toast({ title: 'Transfer Successful', description: `Moved ${selectedCurrency.symbol}${amountInSelectedCurrency.toFixed(2)} from ${fromAccount.name} to ${toAccount.name}.` });
      return true;
    } catch (error) {
      console.error("Error processing transfer:", error);
      toast({ title: 'Transfer Failed', description: 'Could not complete the transfer.', variant: 'destructive' });
      return false;
    }
  }, [addTransaction, getPaymentMethodById, setTransfers, toast, ensureCategoryExists, convertToUSD, selectedCurrency]);

  const getTransfers = useCallback(() => { 
    return transfers.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transfers]);

  const replaceAllTransfers = useCallback((newTransfers: Transfer[]) => {
    setTransfers(newTransfers.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    toast({ title: 'Transfers Imported', description: 'All transfers have been replaced.' });
  }, [setTransfers, toast]);

  const deleteAllTransfers = useCallback(() => {
    setTransfers([]);
    toast({ title: 'All Transfers Deleted', description: 'All transfer records have been cleared.' });
  }, [setTransfers, toast]);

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
