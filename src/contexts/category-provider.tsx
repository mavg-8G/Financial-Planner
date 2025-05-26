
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
  // Future: deleteIncomeCategory, deleteExpenseCategory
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

  const contextValue = useMemo(() => ({
    incomeCategories,
    expenseCategories,
    addIncomeCategory,
    addExpenseCategory,
  }), [incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory]);

  return <CategoryContext.Provider value={contextValue}>{children}</CategoryContext.Provider>;
};

export const useCategories = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
};
