
"use client";
import type React from 'react';
import { useState, useEffect } from 'react';
import { useCategories } from '@/contexts/category-provider';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Pencil, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type CategoryType = 'income' | 'expense';

export default function CategoriesPage() {
  const { 
    incomeCategories, 
    expenseCategories, 
    addIncomeCategory, 
    addExpenseCategory,
    renameIncomeCategory,
    renameExpenseCategory,
    deleteIncomeCategory,
    deleteExpenseCategory,
  } = useCategories();
  const { getUIText } = useLanguage();

  const [newIncomeCategory, setNewIncomeCategory] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('');

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ name: string; type: CategoryType } | null>(null);
  const [newCategoryNameInput, setNewCategoryNameInput] = useState('');

  const [deletingCategory, setDeletingCategory] = useState<{ name: string; type: CategoryType } | null>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);


  const handleAddIncomeCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (addIncomeCategory(newIncomeCategory)) {
      setNewIncomeCategory('');
    }
  };

  const handleAddExpenseCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (addExpenseCategory(newExpenseCategory)) {
      setNewExpenseCategory('');
    }
  };

  const openEditDialog = (name: string, type: CategoryType) => {
    setEditingCategory({ name, type });
    setNewCategoryNameInput(name);
    setIsEditDialogOpen(true);
  };

  const handleRenameCategory = () => {
    if (!editingCategory || !newCategoryNameInput.trim()) return;
    
    let success = false;
    if (editingCategory.type === 'income') {
      success = renameIncomeCategory(editingCategory.name, newCategoryNameInput);
    } else {
      success = renameExpenseCategory(editingCategory.name, newCategoryNameInput);
    }
    
    if (success) {
      setIsEditDialogOpen(false);
      setEditingCategory(null);
      setNewCategoryNameInput('');
    }
  };
  
  const handleDeleteCategory = (name: string, type: CategoryType) => {
    if (type === 'income') {
      deleteIncomeCategory(name);
    } else {
      deleteExpenseCategory(name);
    }
    setDeletingCategory(null);
  };

  if (!mounted) {
    const loadingPageTitle = "Manage Categories";
    const loadingText = "Loading categories...";
    const loadingIncomeCatTitle = "Income Categories";
    const loadingIncomeCatDesc = "Add, edit, or delete categories for your income transactions.";
    const loadingExpenseCatTitle = "Expense Categories";
    const loadingExpenseCatDesc = "Add, edit, or delete categories for your expense transactions.";
    const loadingContentText = "Loading...";


    return (
      <div className="container mx-auto py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground">{loadingPageTitle}</h1>
        <div className="grid md:grid-cols-2 gap-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{loadingIncomeCatTitle}</CardTitle>
              <CardDescription>{loadingIncomeCatDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20">
                <p className="text-muted-foreground">{loadingContentText}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{loadingExpenseCatTitle}</CardTitle>
              <CardDescription>{loadingExpenseCatDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20">
                <p className="text-muted-foreground">{loadingContentText}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const pageTitle = getUIText({ en: "Manage Categories", es: "Gestionar Categorías" });
  const incomeCatTitle = getUIText({ en: "Income Categories", es: "Categorías de Ingresos" });
  const incomeCatDesc = getUIText({ en: "Add, edit, or delete categories for your income transactions.", es: "Añade, edita o elimina categorías para tus transacciones de ingresos." });
  const incomePlaceholder = getUIText({ en: "New income category", es: "Nueva categoría de ingreso" });
  const expenseCatTitle = getUIText({ en: "Expense Categories", es: "Categorías de Gastos" });
  const expenseCatDesc = getUIText({ en: "Add, edit, or delete categories for your expense transactions.", es: "Añade, edita o elimina categorías para tus transacciones de gastos." });
  const expensePlaceholder = getUIText({ en: "New expense category", es: "Nueva categoría de gasto" });


  const renderCategoryList = (categories: string[], type: CategoryType) => {
    const noCategoriesText = type === 'income' 
      ? getUIText({ en: "No income categories yet. Add one above!", es: "Aún no hay categorías de ingresos. ¡Añade una arriba!" })
      : getUIText({ en: "No expense categories yet. Add one above!", es: "Aún no hay categorías de gastos. ¡Añade una arriba!" });

    if (categories.length === 0) {
      return <p className="text-sm text-muted-foreground">{noCategoriesText}</p>;
    }
    return (
      <div className="space-y-2">
        {categories.map(cat => (
          <div key={cat} className="flex items-center justify-between p-2 border rounded-md shadow-xs bg-secondary/50">
            <Badge variant="secondary" className="text-base px-3 py-1">{cat}</Badge>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" onClick={() => openEditDialog(cat, type)} aria-label={`${getUIText(commonTranslations.edit)} category ${cat}`}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-destructive hover:text-destructive/90" 
                onClick={() => setDeletingCategory({ name: cat, type })} 
                aria-label={`${getUIText(commonTranslations.delete)} category ${cat}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{pageTitle}</h1>
      
      <div className="grid md:grid-cols-2 gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">{incomeCatTitle}</CardTitle>
            <CardDescription>{incomeCatDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddIncomeCategory} className="flex gap-2 mb-4">
              <Input 
                type="text"
                placeholder={incomePlaceholder}
                value={newIncomeCategory}
                onChange={(e) => setNewIncomeCategory(e.target.value)}
                className="grow"
              />
              <Button type="submit" size="icon" aria-label={getUIText({ en: "Add income category", es: "Añadir categoría de ingreso" })}>
                <PlusCircle className="h-5 w-5" />
              </Button>
            </form>
            {renderCategoryList(incomeCategories, 'income')}
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">{expenseCatTitle}</CardTitle>
            <CardDescription>{expenseCatDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddExpenseCategory} className="flex gap-2 mb-4">
              <Input 
                type="text"
                placeholder={expensePlaceholder}
                value={newExpenseCategory}
                onChange={(e) => setNewExpenseCategory(e.target.value)}
                className="grow"
              />
              <Button type="submit" size="icon" aria-label={getUIText({ en: "Add expense category", es: "Añadir categoría de gasto" })}>
                <PlusCircle className="h-5 w-5" />
              </Button>
            </form>
            {renderCategoryList(expenseCategories, 'expense')}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-[90vw] max-w-md">
          <DialogHeader>
            <DialogTitle>{getUIText({ en: "Edit Category", es: "Editar Categoría" })}</DialogTitle>
            <DialogDescription>
              {getUIText({ en: `Rename the category "${editingCategory?.name}" for ${editingCategory?.type} transactions.`, es: `Renombrar la categoría "${editingCategory?.name}" para transacciones de ${editingCategory?.type === 'income' ? 'ingreso' : 'gasto'}.`})}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input 
              value={newCategoryNameInput}
              onChange={(e) => setNewCategoryNameInput(e.target.value)}
              placeholder={getUIText({ en: "New category name", es: "Nuevo nombre de categoría" })}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{getUIText(commonTranslations.cancel)}</Button>
            </DialogClose>
            <Button onClick={handleRenameCategory}>{getUIText({ en: "Save Changes", es: "Guardar Cambios" })}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
       <AlertDialog open={!!deletingCategory} onOpenChange={(open) => !open && setDeletingCategory(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{getUIText(commonTranslations.areYouSure)}</AlertDialogTitle>
            <AlertDialogDescription>
              {getUIText({ en: `This action will delete the category "${deletingCategory?.name}". This cannot be undone. Existing transactions using this category will not be changed.`, es: `Esta acción eliminará la categoría "${deletingCategory?.name}". Esto no se puede deshacer. Las transacciones existentes que utilizan esta categoría no se cambiarán.`})}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingCategory(null)}>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deletingCategory && handleDeleteCategory(deletingCategory.name, deletingCategory.type)}
              className="bg-destructive hover:bg-destructive/90"
            >
              {getUIText(commonTranslations.delete)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
