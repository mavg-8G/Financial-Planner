
"use client";
import React, { useState } from 'react';
import { TransactionForm } from '@/components/transactions/transaction-form';
import { TransactionsList } from '@/components/transactions/transactions-list';
import { useTransactions } from '@/contexts/transactions-provider';
import type { Transaction } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

export default function ExpensesPage() {
  const { getFilteredTransactions } = useTransactions();
  const expenseTransactions = getFilteredTransactions({ type: 'expense' });

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null);

  const handleOpenEditDialog = (transaction: Transaction) => {
    setTransactionToEdit(transaction);
    setIsEditDialogOpen(true);
  };

  const handleEditFormSuccess = () => {
    setIsEditDialogOpen(false);
    setTransactionToEdit(null);
  };

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-3xl font-bold mb-8 text-foreground">Expenses</h1>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
           <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Add New Expense</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionForm type="expense" mode="add" />
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Expense History</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionsList 
                transactions={expenseTransactions} 
                onEditTransaction={handleOpenEditDialog}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {transactionToEdit && (
        <Dialog open={isEditDialogOpen} onOpenChange={(isOpen) => {
          setIsEditDialogOpen(isOpen);
          if (!isOpen) setTransactionToEdit(null); // Reset on close
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Expense Transaction</DialogTitle>
              <DialogDescription>
                Update the details of your expense transaction.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <TransactionForm
                type="expense" // The type is fixed for this dialog/page context
                mode="edit"
                transactionToEdit={transactionToEdit}
                onFormSubmitSuccess={handleEditFormSuccess}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
