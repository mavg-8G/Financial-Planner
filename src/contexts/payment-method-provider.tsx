
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_PAYMENT_METHODS, type PaymentMethodType } from '@/lib/constants';
import type { PaymentMethod, TransactionType } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

interface PaymentMethodContextType {
  paymentMethods: PaymentMethod[];
  addPaymentMethod: (name: string, type: PaymentMethodType, initialBalance: number) => boolean;
  renamePaymentMethod: (id: string, newName: string, newType: PaymentMethodType) => boolean;
  deletePaymentMethod: (id: string) => void;
  getPaymentMethodById: (id: string) => PaymentMethod | undefined;
  adjustPaymentMethodBalance: (paymentMethodId: string, amount: number, adjustmentType: 'add' | 'subtract') => void;
  getPaymentMethodName: (id: string) => string;
}

const PaymentMethodContext = createContext<PaymentMethodContextType | undefined>(undefined);

export const PaymentMethodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const [paymentMethods, setPaymentMethods] = useLocalStorage<PaymentMethod[]>(
    LOCAL_STORAGE_KEYS.PAYMENT_METHODS,
    [...DEFAULT_PAYMENT_METHODS]
  );

  const addPaymentMethod = useCallback((name: string, type: PaymentMethodType, initialBalance: number): boolean => {
    if (!name.trim()) {
      toast({ title: 'Error', description: 'Payment method name cannot be empty.', variant: 'destructive' });
      return false;
    }
    const normalizedNewName = name.trim().toLowerCase();
    if (paymentMethods.some(pm => pm.name.toLowerCase() === normalizedNewName)) {
      toast({ title: 'Error', description: `Payment method "${name.trim()}" already exists.`, variant: 'destructive' });
      return false;
    }

    const newPaymentMethod: PaymentMethod = {
      id: crypto.randomUUID(),
      name: name.trim(),
      type,
      initialBalance: Number(initialBalance),
      currentBalance: Number(initialBalance), // Initial balance is the current balance at creation
    };
    setPaymentMethods(prev => [...prev, newPaymentMethod].sort((a,b) => a.name.localeCompare(b.name)));
    toast({ title: 'Success', description: `Payment method "${name.trim()}" added.` });
    return true;
  }, [paymentMethods, setPaymentMethods, toast]);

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

    // Check if another payment method (excluding the current one) already has the new name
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
    return true;
  }, [paymentMethods, setPaymentMethods, toast]);
  
  const deletePaymentMethod = useCallback((id: string) => {
    // In a real app, you'd check if transactions are linked and handle accordingly.
    // For now, we'll just delete it and show a warning about existing transactions.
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

  const adjustPaymentMethodBalance = useCallback((paymentMethodId: string, amount: number, adjustmentType: 'add' | 'subtract') => {
    setPaymentMethods(prevMethods =>
      prevMethods.map(pm => {
        if (pm.id === paymentMethodId) {
          const newBalance = adjustmentType === 'add' 
            ? pm.currentBalance + amount 
            : pm.currentBalance - amount;
          return { ...pm, currentBalance: newBalance };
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
