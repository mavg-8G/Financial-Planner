
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_PAYMENT_METHODS, type PaymentMethodType } from '@/lib/constants';
import type { PaymentMethod } from '@/lib/types'; // Removed TransactionType import
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider'; // Import useCurrency

interface PaymentMethodContextType {
  paymentMethods: PaymentMethod[];
  addPaymentMethod: (name: string, type: PaymentMethodType, initialBalanceInSelectedCurrency: number) => boolean;
  renamePaymentMethod: (id: string, newName: string, newType: PaymentMethodType) => boolean;
  deletePaymentMethod: (id: string) => void;
  getPaymentMethodById: (id: string) => PaymentMethod | undefined;
  adjustPaymentMethodBalance: (paymentMethodId: string, amountInUSD: number, adjustmentType: 'add' | 'subtract') => void;
  getPaymentMethodName: (id: string) => string;
}

const PaymentMethodContext = createContext<PaymentMethodContextType | undefined>(undefined);

export const PaymentMethodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { selectedCurrency, convertToUSD } = useCurrency(); // Get currency context
  
  // DEFAULT_PAYMENT_METHODS stores initial balances which we now assume are in USD if no currency context was applied at definition.
  // For a fresh app start, let's assume defaults are effectively in USD or need conversion if we decide they are in default selected currency.
  // For simplicity, we assume DEFAULT_PAYMENT_METHODS balances are already in USD.
  const [paymentMethods, setPaymentMethods] = useLocalStorage<PaymentMethod[]>(
    LOCAL_STORAGE_KEYS.PAYMENT_METHODS,
    DEFAULT_PAYMENT_METHODS.map(pm => ({...pm})) // Ensure balances are treated as USD from constants
  );

  const addPaymentMethod = useCallback((name: string, type: PaymentMethodType, initialBalanceInSelectedCurrency: number): boolean => {
    if (!name.trim()) {
      toast({ title: 'Error', description: 'Payment method name cannot be empty.', variant: 'destructive' });
      return false;
    }
    const normalizedNewName = name.trim().toLowerCase();
    if (paymentMethods.some(pm => pm.name.toLowerCase() === normalizedNewName)) {
      toast({ title: 'Error', description: `Payment method "${name.trim()}" already exists.`, variant: 'destructive' });
      return false;
    }

    const initialBalanceInUSD = convertToUSD(Number(initialBalanceInSelectedCurrency), selectedCurrency.code);

    const newPaymentMethod: PaymentMethod = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      initialBalance: initialBalanceInUSD, // Stored in USD
      currentBalance: initialBalanceInUSD, // Stored in USD
    };
    setPaymentMethods(prev => [...prev, newPaymentMethod].sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: 'Success', description: `Payment method "${name.trim()}" added.` });
    return true;
  }, [paymentMethods, setPaymentMethods, toast, convertToUSD, selectedCurrency.code]);

  const renamePaymentMethod = useCallback((id: string, newName: string, newType: PaymentMethodType): boolean => {
    const trimmedNewName = newName.trim();
    if (!trimmedNewName) {
      toast({ title: 'Error', description: 'New payment method name cannot be empty.', variant: 'destructive' });
      return false;
    }
    
    const existingMethod = paymentMethods.find(pm => pm.id === id);
    if (!existingMethod) {
      toast({ title: 'Error', description: 'Payment method not found.', variant: 'destructive' });
      return false;
    }

    if (paymentMethods.some(pm => pm.id !== id && pm.name.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: 'Error', description: `Payment method name "${trimmedNewName}" already exists.`, variant: 'destructive' });
      return false;
    }

    setPaymentMethods(prev =>
      prev.map(pm =>
        pm.id === id ? { ...pm, name: trimmedNewName, type: newType } : pm
      ).sort((a,b) => a.name.localeCompare(b.name))
    );
    toast({ title: 'Success', description: `Payment method "${existingMethod.name}" updated to "${trimmedNewName}".` });
    // Initial balance is not changed here. It's set at creation.
    return true;
  }, [paymentMethods, setPaymentMethods, toast]);
  
  const deletePaymentMethod = useCallback((id: string) => {
    const methodToDelete = paymentMethods.find(pm => pm.id === id);
    if (!methodToDelete) {
         toast({ title: 'Error', description: `Payment method not found for deletion.`, variant: 'destructive' });
         return;
    }
    setPaymentMethods(prev => prev.filter(pm => pm.id !== id));
    toast({ 
        title: 'Payment Method Deleted', 
        description: `"${methodToDelete.name}" was deleted. Existing transactions linked to it are not changed.`,
        variant: 'default'
    });
  }, [paymentMethods, setPaymentMethods, toast]);

  const getPaymentMethodById = useCallback((id: string) => {
    return paymentMethods.find(pm => pm.id === id);
  }, [paymentMethods]);
  
  const getPaymentMethodName = useCallback((id: string) => {
    const method = paymentMethods.find(pm => pm.id === id);
    return method ? method.name : 'N/A';
  }, [paymentMethods]);

  // amountInUSD is expected here
  const adjustPaymentMethodBalance = useCallback((paymentMethodId: string, amountInUSD: number, adjustmentType: 'add' | 'subtract') => {
    setPaymentMethods(prevMethods =>
      prevMethods.map(pm => {
        if (pm.id === paymentMethodId) {
          const newBalanceInUSD = adjustmentType === 'add' 
            ? pm.currentBalance + amountInUSD 
            : pm.currentBalance - amountInUSD;
          return { ...pm, currentBalance: newBalanceInUSD }; // currentBalance is stored in USD
        }
        return pm;
      })
    );
  }, [setPaymentMethods]);

  const contextValue = useMemo(() => ({
    paymentMethods,
    addPaymentMethod,
    renamePaymentMethod,
    deletePaymentMethod,
    getPaymentMethodById,
    adjustPaymentMethodBalance,
    getPaymentMethodName,
  }), [paymentMethods, addPaymentMethod, renamePaymentMethod, deletePaymentMethod, getPaymentMethodById, adjustPaymentMethodBalance, getPaymentMethodName]);

  return <PaymentMethodContext.Provider value={contextValue}>{children}</PaymentMethodContext.Provider>;
};

export const usePaymentMethods = () => {
  const context = useContext(PaymentMethodContext);
  if (context === undefined) {
    throw new Error('usePaymentMethods must be used within a PaymentMethodProvider');
  }
  return context;
};
