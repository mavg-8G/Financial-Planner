
"use client";
import type React from 'react';
import { useState, useEffect } from 'react'; // Added useEffect
import { useCategories } from '@/contexts/category-provider';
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

  const [newIncomeCategory, setNewIncomeCategory] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('');

  // State for Edit Dialog
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ name: string; type: CategoryType } | null>(null);
  const [newCategoryNameInput, setNewCategoryNameInput] = useState('');

  // State for Delete Dialog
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
    setDeletingCategory(null); // Close the dialog
  };

  const renderCategoryList = (categories: string[], type: CategoryType) => {
    if (categories.length === 0) {
      return <p className="text-sm text-muted-foreground">No {type} categories yet. Add one above!</p>;
    }
    return (
      <div className="space-y-2">
        {categories.map(cat => (
          <div key={cat} className="flex items-center justify-between p-2 border rounded-md shadow-sm bg-secondary/50">
            <Badge variant="secondary" className="text-base px-3 py-1">{cat}</Badge>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" onClick={() => openEditDialog(cat, type)} aria-label={`Edit category ${cat}`}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-destructive hover:text-destructive/90" 
                onClick={() => setDeletingCategory({ name: cat, type })} 
                aria-label={`Delete category ${cat}`}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (!mounted) {
    return (
      <div className="container mx-auto py-8 space-y-8">
        <h1 className="text-3xl font-bold text-foreground">Manage Categories</h1>
        <div className="grid md:grid-cols-2 gap-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Income Categories</CardTitle>
              <CardDescription>Loading categories...</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20">
                <p className="text-muted-foreground">Loading...</p>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Expense Categories</CardTitle>
              <CardDescription>Loading categories...</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center h-20">
                <p className="text-muted-foreground">Loading...</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }


  return (
    <div className="container mx-auto py-8 space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Manage Categories</h1>
      
      <div className="grid md:grid-cols-2 gap-8">
        {/* Income Categories Card */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Income Categories</CardTitle>
            <CardDescription>Add, edit, or delete categories for your income transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddIncomeCategory} className="flex gap-2 mb-4">
              <Input 
                type="text"
                placeholder="New income category"
                value={newIncomeCategory}
                onChange={(e) => setNewIncomeCategory(e.target.value)}
                className="flex-grow"
              />
              <Button type="submit" size="icon" aria-label="Add income category">
                <PlusCircle className="h-5 w-5" />
              </Button>
            </form>
            {renderCategoryList(incomeCategories, 'income')}
          </CardContent>
        </Card>

        {/* Expense Categories Card */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Expense Categories</CardTitle>
            <CardDescription>Add, edit, or delete categories for your expense transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddExpenseCategory} className="flex gap-2 mb-4">
              <Input 
                type="text"
                placeholder="New expense category"
                value={newExpenseCategory}
                onChange={(e) => setNewExpenseCategory(e.target.value)}
                className="flex-grow"
              />
              <Button type="submit" size="icon" aria-label="Add expense category">
                <PlusCircle className="h-5 w-5" />
              </Button>
            </form>
            {renderCategoryList(expenseCategories, 'expense')}
          </CardContent>
        </Card>
      </div>

      {/* Edit Category Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Category</DialogTitle>
            <DialogDescription>
              Rename the category &quot;{editingCategory?.name}&quot; for {editingCategory?.type} transactions.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input 
              value={newCategoryNameInput}
              onChange={(e) => setNewCategoryNameInput(e.target.value)}
              placeholder="New category name"
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={handleRenameCategory}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      {/* Delete Category Confirmation Dialog */}
       <AlertDialog open={!!deletingCategory} onOpenChange={(open) => !open && setDeletingCategory(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will delete the category &quot;{deletingCategory?.name}&quot;. 
              This cannot be undone. Existing transactions using this category will not be changed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingCategory(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deletingCategory && handleDeleteCategory(deletingCategory.name, deletingCategory.type)}
              className="bg-destructive hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
