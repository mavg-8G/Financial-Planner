
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_PAYMENT_METHODS, type PaymentMethodType } from '@/lib/constants';
import type { PaymentMethod } from '@/lib/types'; 
import { useToast } from '@/hooks/use-toast';
import { useCurrency } from './currency-provider'; 

interface PaymentMethodContextType {
  paymentMethods: PaymentMethod[];
  addPaymentMethod: (name: string, type: PaymentMethodType, initialBalanceInSelectedCurrency: number) => boolean;
  renamePaymentMethod: (id: string, newName: string, newType: PaymentMethodType) => boolean;
  deletePaymentMethod: (id: string) => void;
  getPaymentMethodById: (id: string) => PaymentMethod | undefined;
  adjustPaymentMethodBalance: (paymentMethodId: string, amountInUSD: number, adjustmentType: 'add' | 'subtract') => void;
  getPaymentMethodName: (id: string) => string;
  replaceAllPaymentMethods: (newMethods: PaymentMethod[]) => void;
  resetAllPaymentMethodsToDefaults: () => void;
}

const PaymentMethodContext = createContext<PaymentMethodContextType | undefined>(undefined);

export const PaymentMethodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { selectedCurrency, convertToUSD } = useCurrency(); 
  
  const [paymentMethods, setPaymentMethods] = useLocalStorage<PaymentMethod[]>(
    LOCAL_STORAGE_KEYS.PAYMENT_METHODS,
    DEFAULT_PAYMENT_METHODS.map(pm => ({...pm})) 
  );

  const addPaymentMethod = useCallback((name: string, type: PaymentMethodType, initialBalanceInSelectedCurrency: number): boolean => {
    if (!name.trim()) {
      toast({ title: 'Error', description: 'Balance account name cannot be empty.', variant: 'destructive' });
      return false;
    }
    const normalizedNewName = name.trim().toLowerCase();
    if (paymentMethods.some(pm => pm.name.toLowerCase() === normalizedNewName)) {
      toast({ title: 'Error', description: `Balance account "${name.trim()}" already exists.`, variant: 'destructive' });
      return false;
    }

    const initialBalanceInUSD = convertToUSD(Number(initialBalanceInSelectedCurrency), selectedCurrency.code);

    const newPaymentMethod: PaymentMethod = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      initialBalance: initialBalanceInUSD, 
      currentBalance: initialBalanceInUSD, 
    };
    setPaymentMethods(prev => [...prev, newPaymentMethod].sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: 'Success', description: `Balance account "${name.trim()}" added.` });
    return true;
  }, [paymentMethods, setPaymentMethods, toast, convertToUSD, selectedCurrency.code]);

  const renamePaymentMethod = useCallback((id: string, newName: string, newType: PaymentMethodType): boolean => {
    const trimmedNewName = newName.trim();
    if (!trimmedNewName) {
      toast({ title: 'Error', description: 'New balance account name cannot be empty.', variant: 'destructive' });
      return false;
    }
    
    const existingMethod = paymentMethods.find(pm => pm.id === id);
    if (!existingMethod) {
      toast({ title: 'Error', description: 'Balance account not found.', variant: 'destructive' });
      return false;
    }

    if (paymentMethods.some(pm => pm.id !== id && pm.name.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: 'Error', description: `Balance account name "${trimmedNewName}" already exists.`, variant: 'destructive' });
      return false;
    }

    setPaymentMethods(prev =>
      prev.map(pm =>
        pm.id === id ? { ...pm, name: trimmedNewName, type: newType } : pm
      ).sort((a,b) => a.name.localeCompare(b.name))
    );
    toast({ title: 'Success', description: `Balance account "${existingMethod.name}" updated to "${trimmedNewName}".` });
    return true;
  }, [paymentMethods, setPaymentMethods, toast]);
  
  const deletePaymentMethod = useCallback((id: string) => {
    const methodToDelete = paymentMethods.find(pm => pm.id === id);
    if (!methodToDelete) {
         toast({ title: 'Error', description: `Balance account not found for deletion.`, variant: 'destructive' });
         return;
    }
    setPaymentMethods(prev => prev.filter(pm => pm.id !== id));
    toast({ 
        title: 'Balance Account Deleted', 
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

  const adjustPaymentMethodBalance = useCallback((paymentMethodId: string, amountInUSD: number, adjustmentType: 'add' | 'subtract') => {
    setPaymentMethods(prevMethods =>
      prevMethods.map(pm => {
        if (pm.id === paymentMethodId) {
          const newBalanceInUSD = adjustmentType === 'add' 
            ? pm.currentBalance + amountInUSD 
            : pm.currentBalance - amountInUSD;
          return { ...pm, currentBalance: newBalanceInUSD }; 
        }
        return pm;
      })
    );
  }, [setPaymentMethods]);

  const replaceAllPaymentMethods = useCallback((newMethods: PaymentMethod[]) => {
    setPaymentMethods(newMethods.sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: 'Balance Accounts Imported', description: 'All balance accounts have been replaced.' });
  }, [setPaymentMethods, toast]);

  const resetAllPaymentMethodsToDefaults = useCallback(() => {
    setPaymentMethods(DEFAULT_PAYMENT_METHODS.map(pm => ({...pm})).sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: 'Balance Accounts Reset', description: 'All balance accounts have been reset to defaults.' });
  }, [setPaymentMethods, toast]);

  const contextValue = useMemo(() => ({
    paymentMethods,
    addPaymentMethod,
    renamePaymentMethod,
    deletePaymentMethod,
    getPaymentMethodById,
    adjustPaymentMethodBalance,
    getPaymentMethodName,
    replaceAllPaymentMethods,
    resetAllPaymentMethodsToDefaults,
  }), [paymentMethods, addPaymentMethod, renamePaymentMethod, deletePaymentMethod, getPaymentMethodById, adjustPaymentMethodBalance, getPaymentMethodName, replaceAllPaymentMethods, resetAllPaymentMethodsToDefaults]);

  return <PaymentMethodContext.Provider value={contextValue}>{children}</PaymentMethodContext.Provider>;
};

export const usePaymentMethods = () => {
  const context = useContext(PaymentMethodContext);
  if (context === undefined) {
    throw new Error('usePaymentMethods must be used within a PaymentMethodProvider');
  }
  return context;
};
