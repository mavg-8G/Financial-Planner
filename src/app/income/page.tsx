
"use client";
import React, { useState, useEffect } from 'react';
import { TransactionForm } from '@/components/transactions/transaction-form';
import { TransactionsList } from '@/components/transactions/transactions-list';
import { useTransactions } from '@/contexts/transactions-provider';
import { useLanguage } from '@/contexts/language-provider';
import type { Transaction } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { commonTranslations } from '@/lib/localization-utils';

export default function IncomePage() {
  const { getFilteredTransactions } = useTransactions();
  const { getUIText } = useLanguage(); // Removed selectedLanguage as getUIText handles it
  

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [transactionToEdit, setTransactionToEdit] = useState<Transaction | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const incomeTransactions = mounted ? getFilteredTransactions({ type: 'income' }) : [];

  const handleOpenEditDialog = (transaction: Transaction) => {
    setTransactionToEdit(transaction);
    setIsEditDialogOpen(true);
  };

  const handleEditFormSuccess = () => {
    setIsEditDialogOpen(false);
    setTransactionToEdit(null); 
  };

  if (!mounted) {
    return (
      <div className="container mx-auto py-8">
        <h1 className="text-3xl font-bold mb-8 text-foreground">Income</h1>
        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-1">
            <Card className="shadow-lg">
              <CardHeader><CardTitle className="text-xl">Add New Income</CardTitle></CardHeader>
              <CardContent><p>{commonTranslations.loading['en']}</p></CardContent>
            </Card>
          </div>
          <div className="md:col-span-2">
            <Card className="shadow-lg">
              <CardHeader><CardTitle className="text-xl">Income History</CardTitle></CardHeader>
              <CardContent><p>{commonTranslations.loading['en']}</p></CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const pageTitle = getUIText({ en: "Income", es: "Ingresos" });
  const addNewTitle = getUIText({ en: "Add New Income", es: "Añadir Nuevo Ingreso" });
  const historyTitle = getUIText({ en: "Income History", es: "Historial de Ingresos" });
  const editDialogTitle = getUIText({ en: "Edit Income Transaction", es: "Editar Transacción de Ingreso" });
  const editDialogDesc = getUIText({ en: "Update the details of your income transaction.", es: "Actualiza los detalles de tu transacción de ingreso." });

  return (
    <div className="container mx-auto py-8">
      <h1 className="text-2xl font-bold mb-8 text-foreground sm:text-3xl">{pageTitle}</h1>
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-1">
           <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{addNewTitle}</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionForm type="income" mode="add" />
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{historyTitle}</CardTitle>
            </CardHeader>
            <CardContent>
               <TransactionsList 
                  transactions={incomeTransactions} 
                  onEditTransaction={handleOpenEditDialog} 
               />
            </CardContent>
          </Card>
        </div>
      </div>

      {transactionToEdit && (
        <Dialog open={isEditDialogOpen} onOpenChange={(isOpen) => {
          setIsEditDialogOpen(isOpen);
          if (!isOpen) setTransactionToEdit(null);
        }}>
          <DialogContent className="w-[90vw] max-w-md">
            <DialogHeader>
              <DialogTitle>{editDialogTitle}</DialogTitle>
              <DialogDescription>{editDialogDesc}</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <TransactionForm
                type="income"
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
