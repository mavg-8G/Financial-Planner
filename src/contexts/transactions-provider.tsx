
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import type { Transaction, TransactionType } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { formatISO, startOfDay, endOfDay } from 'date-fns';
import { usePaymentMethods } from './payment-method-provider';
import { useCurrency } from './currency-provider'; 
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from './language-provider'; // Import useLanguage

interface TransactionsContextType {
  transactions: Transaction[]; 
  addTransaction: (transactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => void;
  editTransaction: (id: string, updatedTransactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getFilteredTransactions: (filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string, paymentMethodId?: string }) => Transaction[];
  replaceAllTransactions: (newTransactions: Transaction[]) => void;
  deleteAllTransactions: () => void;
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(LOCAL_STORAGE_KEYS.TRANSACTIONS, []);
  const { adjustPaymentMethodBalance } = usePaymentMethods(); 
  const { convertToUSD, selectedCurrency } = useCurrency();
  const { toast } = useToast();
  const { getUIText } = useLanguage(); // Use language context

  const addTransaction = useCallback((transactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => {
    const amountInUSD = convertToUSD(transactionDataInSelectedCurrency.amount, selectedCurrency.code);
    
    const newTransaction: Transaction = {
      ...transactionDataInSelectedCurrency,
      id: crypto.randomUUID(),
      amount: amountInUSD, 
      date: formatISO(new Date(transactionDataInSelectedCurrency.date), { representation: 'date' }),
    };
    setTransactions(prev => [...prev, newTransaction].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    
    if (newTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        newTransaction.paymentMethodId, 
        newTransaction.amount, 
        newTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
  }, [setTransactions, adjustPaymentMethodBalance, convertToUSD, selectedCurrency.code]);

  const editTransaction = useCallback((id: string, updatedTransactionDataInSelectedCurrency: Omit<Transaction, 'id'>) => {
    const originalTransaction = transactions.find(t => t.id === id);
    if (!originalTransaction) {
      console.error("Transaction to edit not found");
      return;
    }

    if (originalTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        originalTransaction.paymentMethodId,
        originalTransaction.amount, 
        originalTransaction.type === 'income' ? 'subtract' : 'add' 
      );
    }

    const updatedAmountInUSD = convertToUSD(updatedTransactionDataInSelectedCurrency.amount, selectedCurrency.code);

    const fullyUpdatedTransaction: Transaction = {
      id,
      ...updatedTransactionDataInSelectedCurrency,
      amount: updatedAmountInUSD, 
      date: formatISO(new Date(updatedTransactionDataInSelectedCurrency.date), { representation: 'date' }),
    };

    if (fullyUpdatedTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        fullyUpdatedTransaction.paymentMethodId,
        fullyUpdatedTransaction.amount, 
        fullyUpdatedTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
    
    setTransactions(prev =>
      prev.map(t => (t.id === id ? fullyUpdatedTransaction : t)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    );

  }, [transactions, setTransactions, adjustPaymentMethodBalance, convertToUSD, selectedCurrency.code]);

  const deleteTransaction = useCallback((id: string) => {
    const transactionToDelete = transactions.find(t => t.id === id);
    if (transactionToDelete) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      if (transactionToDelete.paymentMethodId) {
        adjustPaymentMethodBalance(
          transactionToDelete.paymentMethodId,
          transactionToDelete.amount, 
          transactionToDelete.type === 'income' ? 'subtract' : 'add' 
        );
      }
    }
  }, [transactions, setTransactions, adjustPaymentMethodBalance]);
  
  const getFilteredTransactions = useCallback((filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string, paymentMethodId?: string }) => {
    return transactions
      .filter(t => {
        let matches = true;
        if (filters.type && t.type !== filters.type) {
          matches = false;
        }
        
        const transactionDate = startOfDay(new Date(t.date));

        if (filters.startDate) {
          const filterStartDate = startOfDay(filters.startDate);
          if (transactionDate < filterStartDate) {
            matches = false;
          }
        }
        if (filters.endDate) {
          const filterEndDate = endOfDay(filters.endDate); 
          if (transactionDate > filterEndDate) {
            matches = false;
          }
        }
        if(filters.category && t.category !== filters.category){
          matches = false;
        }
        if(filters.paymentMethodId && t.paymentMethodId !== filters.paymentMethodId){
          matches = false;
        }
        return matches;
      });
  }, [transactions]);

  const replaceAllTransactions = useCallback((newTransactions: Transaction[]) => {
    setTransactions(newTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    console.warn("Transactions replaced. Payment method balances may need manual verification or a more advanced import process to be accurate.");
    toast({ title: getUIText({ en: "Warning", es: "Advertencia" }), description: getUIText({ en: "Transactions replaced. Balance account current balances may be incorrect and require manual recalculation or a future import improvement.", es: "Transacciones reemplazadas. Los saldos actuales de las cuentas de saldo podrían ser incorrectos y requerir un recálculo manual o una mejora futura en la importación." }), variant: "default", duration: 10000 });

  }, [setTransactions, getUIText, toast]);

  const deleteAllTransactions = useCallback(() => {
    setTransactions([]);
    toast({ title: getUIText({ en: 'All Transactions Deleted', es: 'Todas las Transacciones Eliminadas' }), description: getUIText({ en: 'All transaction records have been cleared.', es: 'Todos los registros de transacciones han sido eliminados.' }) });
  }, [setTransactions, toast, getUIText]);
  
  const contextValue = useMemo(() => ({
    transactions, 
    addTransaction,
    editTransaction,
    deleteTransaction,
    getFilteredTransactions,
    replaceAllTransactions,
    deleteAllTransactions,
  }), [transactions, addTransaction, editTransaction, deleteTransaction, getFilteredTransactions, replaceAllTransactions, deleteAllTransactions]);

  return <TransactionsContext.Provider value={contextValue}>{children}</TransactionsContext.Provider>;
};

export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (context === undefined) {
    throw new Error('useTransactions must be used within a TransactionsProvider');
  }
  return context;
};
