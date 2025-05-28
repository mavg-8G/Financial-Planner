
"use client";
import type React from 'react';
import { createContext, useContext, useCallback, useMemo } from 'react';
import useLocalStorage from '@/hooks/use-local-storage';
import { LOCAL_STORAGE_KEYS, DEFAULT_INCOME_CATEGORIES, DEFAULT_EXPENSE_CATEGORIES } from '@/lib/constants';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from './language-provider'; // Import useLanguage

interface CategoryContextType {
  incomeCategories: string[];
  expenseCategories: string[];
  addIncomeCategory: (category: string) => boolean;
  addExpenseCategory: (category: string) => boolean;
  renameIncomeCategory: (oldName: string, newName: string) => boolean;
  renameExpenseCategory: (oldName: string, newName: string) => boolean;
  deleteIncomeCategory: (categoryName: string) => void;
  deleteExpenseCategory: (categoryName: string) => void;
  replaceAllCategories: (newIncome: string[], newExpense: string[]) => void;
  resetAllCategoriesToDefaults: () => void;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

export const CategoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toast } = useToast();
  const { getUIText } = useLanguage(); // Use language context
  const [incomeCategories, setIncomeCategories] = useLocalStorage<string[]>(
    LOCAL_STORAGE_KEYS.INCOME_CATEGORIES,
    [...DEFAULT_INCOME_CATEGORIES]
  );
  const [expenseCategories, setExpenseCategories] = useLocalStorage<string[]>(
    LOCAL_STORAGE_KEYS.EXPENSE_CATEGORIES,
    [...DEFAULT_EXPENSE_CATEGORIES]
  );

  const addCategory = useCallback((newCategory: string, currentCategories: string[], setCategories: Function, type: 'income' | 'expense') => {
    const typeText = type === 'income' ? getUIText({ en: 'income', es: 'ingreso' }) : getUIText({ en: 'expense', es: 'gasto' });
    if (!newCategory.trim()) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'Category name cannot be empty.', es: 'El nombre de la categoría no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    const normalizedNewCategory = newCategory.trim().toLowerCase();
    if (currentCategories.some(c => c.toLowerCase() === normalizedNewCategory)) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Category "${newCategory.trim()}" already exists for ${typeText}.`, es: `La categoría "${newCategory.trim()}" ya existe para ${typeText}.` }), variant: 'destructive' });
      return false;
    }
    setCategories((prev: string[]) => [...prev, newCategory.trim()].sort((a, b) => a.localeCompare(b)));
    toast({ title: getUIText({ en: 'Success', es: 'Éxito' }), description: getUIText({ en: `Category "${newCategory.trim()}" added to ${typeText}.`, es: `Categoría "${newCategory.trim()}" añadida a ${typeText}.` }) });
    return true;
  }, [toast, getUIText]);

  const addIncomeCategory = useCallback((category: string) => {
    return addCategory(category, incomeCategories, setIncomeCategories, 'income');
  }, [incomeCategories, setIncomeCategories, addCategory]);

  const addExpenseCategory = useCallback((category: string) => {
    return addCategory(category, expenseCategories, setExpenseCategories, 'expense');
  }, [expenseCategories, setExpenseCategories, addCategory]);

  const renameCategory = useCallback((oldName: string, newName: string, currentCategories: string[], setCategories: Function, type: 'income' | 'expense') => {
    const typeText = type === 'income' ? getUIText({ en: 'income', es: 'ingreso' }) : getUIText({ en: 'expense', es: 'gasto' });
    const trimmedNewName = newName.trim();
    if (!trimmedNewName) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: 'New category name cannot be empty.', es: 'El nuevo nombre de la categoría no puede estar vacío.' }), variant: 'destructive' });
      return false;
    }
    if (trimmedNewName.toLowerCase() === oldName.toLowerCase()) {
      toast({ title: getUIText({ en: 'Info', es: 'Información' }), description: getUIText({ en: 'Category name is the same or only differs by case.', es: 'El nombre de la categoría es el mismo o solo difiere en mayúsculas/minúsculas.' }), variant: 'default' });
      return false; 
    }
    if (currentCategories.some(c => c.toLowerCase() === trimmedNewName.toLowerCase())) {
      toast({ title: getUIText({ en: 'Error', es: 'Error' }), description: getUIText({ en: `Category "${trimmedNewName}" already exists for ${typeText}.`, es: `La categoría "${trimmedNewName}" ya existe para ${typeText}.` }), variant: 'destructive' });
      return false;
    }
    setCategories((prev: string[]) => 
      prev.map(cat => cat === oldName ? trimmedNewName : cat).sort((a, b) => a.localeCompare(b))
    );
    toast({ title: getUIText({ en: 'Success', es: 'Éxito' }), description: getUIText({ en: `Category "${oldName}" renamed to "${trimmedNewName}" for ${typeText}.`, es: `Categoría "${oldName}" renombrada a "${trimmedNewName}" para ${typeText}.` }) });
    return true;
  }, [toast, getUIText]);

  const renameIncomeCategory = useCallback((oldName: string, newName: string) => {
    return renameCategory(oldName, newName, incomeCategories, setIncomeCategories, 'income');
  }, [incomeCategories, setIncomeCategories, renameCategory]);

  const renameExpenseCategory = useCallback((oldName: string, newName: string) => {
    return renameCategory(oldName, newName, expenseCategories, setExpenseCategories, 'expense');
  }, [expenseCategories, setExpenseCategories, renameCategory]);
  
  const deleteCategory = useCallback((categoryName: string, setCategories: Function, type: 'income' | 'expense') => {
    const typeText = type === 'income' ? getUIText({ en: 'income', es: 'ingreso' }) : getUIText({ en: 'expense', es: 'gasto' });
    setCategories((prev: string[]) => prev.filter(cat => cat !== categoryName));
    toast({ title: getUIText({ en: 'Success', es: 'Éxito' }), description: getUIText({ en: `Category "${categoryName}" deleted for ${typeText}.`, es: `Categoría "${categoryName}" eliminada para ${typeText}.` }) });
  }, [toast, getUIText]);

  const deleteIncomeCategory = useCallback((categoryName: string) => {
    deleteCategory(categoryName, setIncomeCategories, 'income');
  }, [setIncomeCategories, deleteCategory]);

  const deleteExpenseCategory = useCallback((categoryName: string) => {
    deleteCategory(categoryName, setExpenseCategories, 'expense');
  }, [setExpenseCategories, deleteCategory]);

  const replaceAllCategories = useCallback((newIncome: string[], newExpense: string[]) => {
    setIncomeCategories(newIncome.sort((a,b) => a.localeCompare(b)));
    setExpenseCategories(newExpense.sort((a,b) => a.localeCompare(b)));
    toast({ title: getUIText({ en: 'Categories Imported', es: 'Categorías Importadas' }), description: getUIText({ en: 'Income and expense categories have been replaced.', es: 'Las categorías de ingresos y gastos han sido reemplazadas.' }) });
  }, [setIncomeCategories, setExpenseCategories, toast, getUIText]);

  const resetAllCategoriesToDefaults = useCallback(() => {
    setIncomeCategories([...DEFAULT_INCOME_CATEGORIES].sort((a,b) => a.localeCompare(b)));
    setExpenseCategories([...DEFAULT_EXPENSE_CATEGORIES].sort((a,b) => a.localeCompare(b)));
    toast({ title: getUIText({ en: 'Categories Reset', es: 'Categorías Restablecidas' }), description: getUIText({ en: 'All categories have been reset to defaults.', es: 'Todas las categorías han sido restablecidas a los valores predeterminados.' }) });
  }, [setIncomeCategories, setExpenseCategories, toast, getUIText]);


  const contextValue = useMemo(() => ({
    incomeCategories,
    expenseCategories,
    addIncomeCategory,
    addExpenseCategory,
    renameIncomeCategory,
    renameExpenseCategory,
    deleteIncomeCategory,
    deleteExpenseCategory,
    replaceAllCategories,
    resetAllCategoriesToDefaults,
  }), [incomeCategories, expenseCategories, addIncomeCategory, addExpenseCategory, renameIncomeCategory, renameExpenseCategory, deleteIncomeCategory, deleteExpenseCategory, replaceAllCategories, resetAllCategoriesToDefaults]);

  return <CategoryContext.Provider value={contextValue}>{children}</CategoryContext.Provider>;
};

export const useCategories = () => {
  const context = useContext(CategoryContext);
  if (context === undefined) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
};
