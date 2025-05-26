
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';

interface CategoryContextType {
  incomeCategories: string[];
  expenseCategories: string[];
  addIncomeCategory: (category: string) => boolean;
  addExpenseCategory: (category: string) => boolean;
  renameIncomeCategory: (oldName: string, newName: string) => boolean;
  renameExpenseCategory: (oldName: string, newName: string) => boolean;
  deleteIncomeCategory: (categoryName: string) => void;
  deleteExpenseCategory: (categoryName: string) => void;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const [incomeCategories, setIncomeCategories] = useLocalStorage<string[]>(
    LOCAL_STORAGE_KEYS.INCOME_CATEGORIES,
    [...DEFAULT_INCOME_CATEGORIES]
  );
  const [expenseCategories, setExpenseCategories] = useLocalStorage<string[]>(
    LOCAL_STORAGE_KEYS.EXPENSE_CATEGORIES,
    [...DEFAULT_EXPENSE_CATEGORIES]
  );

  const addCategory = useCallback((newCategory: string, currentCategories: string[], setCategories: Function, type: 'income' | 'expense') => {
    if (!newCategory.trim()) {
      toast({ title: 'Error', description: 'Category name cannot be empty.', variant: 'destructive' });
      return false;
    }
    const normalizedNewCategory = newCategory.trim().toLowerCase();
    if (currentCategories.some(c => c.toLowerCase() === normalizedNewCategory)) {
      toast({ title: 'Error', description: `Category "${newCategory.trim()}" already exists for ${type}.`, variant: 'destructive' });
      return false;
    }
    setCategories((prev: string[]) => [...prev, newCategory.trim()].sort((a, b) => a.localeCompare(b)));
    toast({ title: 'Success', description: `Category "${newCategory.trim()}" added to ${type}.` });
    return true;
  }, [toast]);

  const addIncomeCategory = useCallback((category: string) => {
    return addCategory(category, incomeCategories, setIncomeCategories, 'income');
  }, [incomeCategories, setIncomeCategories, addCategory]);

  const addExpenseCategory = useCallback((category: string) => {
    return addCategory(category, expenseCategories, setExpenseCategories, 'expense');
  }, [expenseCategories, setExpenseCategories, addCategory]);

  const renameCategory = useCallback((oldName: string, newName: string, currentCategories: string[], setCategories: Function, type: 'income' | 'expense') => {
    const trimmedNewName = newName.trim();
    if (!trimmedNewName) {
      toast({ title: 'Error', description: 'New category name cannot be empty.', variant: 'destructive' });
      return false;
    }
    if (trimmedNewName.toLowerCase() === oldName.toLowerCase()) {
      // No change, or only case change which we consider the same for uniqueness
      toast({ title: 'Info', description: 'Category name is the same or only differs by case.', variant: 'default' });
      return false; // Or true if you want to allow case changes to trigger a "success"
    }
    if (currentCategories.some(c => c.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: 'Error', description: `Category "${trimmedNewName}" already exists for ${type}.`, variant: 'destructive' });
      return false;
    }
    setCategories((prev: string[]) => 
      prev.map(cat => cat === oldName ? trimmedNewName : cat).sort((a, b) => a.localeCompare(b))
    );
    toast({ title: 'Success', description: `Category "${oldName}" renamed to "${trimmedNewName}" for ${type}.` });
    // Note: This does not update existing transactions that used the old category name.
    return true;
  }, [toast]);

  const renameIncomeCategory = useCallback((oldName: string, newName: string) => {
    return renameCategory(oldName, newName, incomeCategories, setIncomeCategories, 'income');
  }, [incomeCategories, setIncomeCategories, renameCategory]);

  const renameExpenseCategory = useCallback((oldName: string, newName: string) => {
    return renameCategory(oldName, newName, expenseCategories, setExpenseCategories, 'expense');
  }, [expenseCategories, setExpenseCategories, renameCategory]);
  
  const deleteCategory = useCallback((categoryName: string, setCategories: Function, type: 'income' | 'expense') => {
    setCategories((prev: string[]) => prev.filter(cat => cat !== categoryName));
    toast({ title: 'Success', description: `Category "${categoryName}" deleted for ${type}.` });
    // Note: This does not update existing transactions that used this category name.
  }, [toast]);

  const deleteIncomeCategory = useCallback((categoryName: string) => {
    deleteCategory(categoryName, setIncomeCategories, 'income');
  }, [setIncomeCategories, deleteCategory]);

  const deleteExpenseCategory = useCallback((categoryName: string) => {
    deleteCategory(categoryName, setExpenseCategories, 'expense');
  }, [setExpenseCategories, deleteCategory]);


  const contextValue = useMemo(() => ({
    incomeCategories,
    expenseCategories,
    addIncomeCategory,
    addExpenseCategory,
    renameIncomeCategory,
    renameExpenseCategory,
    deleteIncomeCategory,
    deleteExpenseCategory,
  }), [incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory, renameIncomeCategory, renameExpenseCategory, deleteIncomeCategory, deleteExpenseCategory]);

  return <CategoryContext.Provider value={contextValue}>{children}</CategoryContext.Provider>;
};

export const useCategories = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
};
