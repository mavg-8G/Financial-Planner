
"use client";
import type React from 'react';
import { useState } from 'react';
import { useCategories } from '@/contexts/category-provider';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusCircle } from 'lucide-react';

export default function CategoriesPage() {
  const { 
    incomeCategories, 
    expenseCategories, 
    addIncomeCategory, 
    addExpenseCategory 
  } = useCategories();

  const [newIncomeCategory, setNewIncomeCategory] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('');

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

  return (
    <div className="container mx-auto py-8 space-y-8">
      <h1 className="text-3xl font-bold text-foreground">Manage Categories</h1>
      
      <div className="grid md:grid-cols-2 gap-8">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Income Categories</CardTitle>
            <CardDescription>Add or view categories for your income transactions.</CardDescription>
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
            <div className="space-y-2">
              {incomeCategories.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {incomeCategories.map(cat => <Badge key={cat} variant="secondary" className="text-base px-3 py-1">{cat}</Badge>)}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No income categories yet. Add one above!</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Expense Categories</CardTitle>
            <CardDescription>Add or view categories for your expense transactions.</CardDescription>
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
            <div className="space-y-2">
              {expenseCategories.length > 0 ? (
                 <div className="flex flex-wrap gap-2">
                    {expenseCategories.map(cat => <Badge key={cat} variant="secondary" className="text-base px-3 py-1">{cat}</Badge>)}
                 </div>
              ) : (
                <p className="text-sm text-muted-foreground">No expense categories yet. Add one above!</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
