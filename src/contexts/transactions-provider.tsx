
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import type { Transaction, TransactionType } from '@/lib/types';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS } from '@/lib/constants';
import { formatISO, startOfDay, endOfDay } from 'date-fns';
import { usePaymentMethods } from './payment-method-provider'; // Import usePaymentMethods

interface TransactionsContextType {
  transactions: Transaction[]; // Exposed for direct access to all transactions
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  editTransaction: (id: string, updatedTransactionData: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  getFilteredTransactions: (filters: { type?: TransactionType; startDate?: Date; endDate?: Date, category?: string, paymentMethodId?: string }) => Transaction[];
}

const TransactionsContext = createContext<TransactionsContextType | undefined>(undefined);

export const TransactionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useLocalStorage<Transaction[]>(LOCAL_STORAGE_KEYS.TRANSACTIONS, []);
  const { adjustPaymentMethodBalance } = usePaymentMethods(); 

  const addTransaction = useCallback((transactionData: Omit<Transaction, 'id'>) => {
    const newTransaction: Transaction = {
      ...transactionData,
      id: crypto.randomUUID(),
      date: formatISO(new Date(transactionData.date), { representation: 'date' }),
    };
    setTransactions(prev => [...prev, newTransaction].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
    
    if (newTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        newTransaction.paymentMethodId, 
        newTransaction.amount, 
        newTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
  }, [setTransactions, adjustPaymentMethodBalance]);

  const editTransaction = useCallback((id: string, updatedTransactionData: Omit<Transaction, 'id'>) => {
    const originalTransaction = transactions.find(t => t.id === id);
    if (!originalTransaction) {
      console.error("Transaction to edit not found");
      // Optionally, show a toast message here
      return;
    }

    // 1. Revert balance impact of the original transaction on its original payment method
    if (originalTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        originalTransaction.paymentMethodId,
        originalTransaction.amount,
        originalTransaction.type === 'income' ? 'subtract' : 'add' // Opposite for reverting
      );
    }

    const fullyUpdatedTransaction: Transaction = {
      id,
      ...updatedTransactionData,
      date: formatISO(new Date(updatedTransactionData.date), { representation: 'date' }),
    };

    // 2. Apply balance impact of the updated transaction on its (potentially new) payment method
    if (fullyUpdatedTransaction.paymentMethodId) {
      adjustPaymentMethodBalance(
        fullyUpdatedTransaction.paymentMethodId,
        fullyUpdatedTransaction.amount,
        fullyUpdatedTransaction.type === 'income' ? 'add' : 'subtract'
      );
    }
    
    // 3. Update the transaction in the list
    setTransactions(prev =>
      prev.map(t => (t.id === id ? fullyUpdatedTransaction : t)).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    );

  }, [transactions, setTransactions, adjustPaymentMethodBalance]);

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
    return transactions // transactions are already sorted by addTransaction, editTransaction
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
  
  const contextValue = useMemo(() => ({
    transactions, // Expose raw transactions
    addTransaction,
    editTransaction,
    deleteTransaction,
    getFilteredTransactions,
  }), [transactions, addTransaction, editTransaction, deleteTransaction, getFilteredTransactions]);

  return <TransactionsContext.Provider value={contextValue}>{children}</TransactionsContext.Provider>;
};

export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (context === undefined) {
    throw new Error('useTransactions must be used within a TransactionsProvider');
  }
  return context;
};
