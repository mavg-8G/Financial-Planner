
"use client";
import type React from 'react';
import { useState, useEffect, useMemo } from 'react';
import { PlusCircle, ListOrdered, AlertTriangle } from 'lucide-react'; 
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useDebts } from '@/contexts/debt-provider';
import type { Debt } from '@/lib/types';
import { DebtForm } from './_components/debt-form';
import { DebtListItem } from './_components/debt-list-item';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';

export default function DebtsPage() {
  const { debts } = useDebts();
  const { getUIText, selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const [isAddDebtDialogOpen, setIsAddDebtDialogOpen] = useState(false);
  const [debtToEdit, setDebtToEdit] = useState<Debt | null>(null);
  const [isEditDebtDialogOpen, setIsEditDebtDialogOpen] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  const sortedDebts = useMemo(() => {
    if (!mounted) return [];
    return [...debts].sort((a, b) => a.name.localeCompare(b.name));
  }, [mounted, debts]);


  const handleOpenEditDialog = (debt: Debt) => {
    setDebtToEdit(debt);
    setIsEditDebtDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setIsAddDebtDialogOpen(false);
    setIsEditDebtDialogOpen(false);
    setDebtToEdit(null);
  };

  if (!mounted) {
    const loadingPageTitle = "Debts & Loans";
    const loadingButtonText = "Add New Debt/Loan";
    const loadingCardTitle = "Loading Debts...";

    return (
      <div className="container mx-auto py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <h1 className="text-3xl font-bold text-foreground">{loadingPageTitle}</h1>
          <Button disabled>
            <PlusCircle className="mr-2 h-5 w-5" /> {loadingButtonText}
          </Button>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">{loadingCardTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <ListOrdered className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const pageTitle = getUIText({ en: "Debts & Loans", es: "Deudas y Préstamos" });
  const addNewDebtButtonText = getUIText({ en: "Add New Debt/Loan", es: "Añadir Nueva Deuda/Préstamo" });
  const noDebtsText = getUIText({ en: "No Debts or Loans Yet", es: "Aún no hay Deudas o Préstamos" });
  const clickToAddDebtText = getUIText({ en: "Click \"Add New Debt/Loan\" to get started.", es: "Haz clic en \"Añadir Nueva Deuda/Préstamo\" para empezar." });
  const addDialogTitle = getUIText({ en: "Create New Debt or Loan", es: "Crear Nueva Deuda o Préstamo" });
  const addDialogDesc = getUIText({ en: "Define your financial obligation details.", es: "Define los detalles de tu obligación financiera." });
  const editDialogTitle = getUIText({ en: "Edit Debt or Loan", es: "Editar Deuda o Préstamo" });
  const editDialogDesc = getUIText({ en: "Update the details of your debt or loan.", es: "Actualiza los detalles de tu deuda o préstamo." });
  
  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-foreground">{pageTitle}</h1>
        <Dialog open={isAddDebtDialogOpen} onOpenChange={setIsAddDebtDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-5 w-5" /> {addNewDebtButtonText}
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[90vw] max-w-sm sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>{addDialogTitle}</DialogTitle>
              <DialogDescription>{addDialogDesc}</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] sm:max-h-[65vh] md:max-h-[70vh] pr-2">
              <DebtForm mode="add" onFormSubmitSuccess={handleFormSuccess} />
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      {sortedDebts.length === 0 ? (
        <Card className="shadow-lg border-dashed">
          <CardHeader className="items-center text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground/70 mb-2" />
            <CardTitle>{noDebtsText}</CardTitle>
            <CardDescription>{clickToAddDebtText}</CardDescription>
          </CardHeader>
          <CardContent />
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-220px)] sm:h-[calc(100vh-200px)]">
          <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 pr-4">
            {sortedDebts.map((debt) => (
              <DebtListItem
                key={debt.id}
                debt={debt}
                onEdit={() => handleOpenEditDialog(debt)}
              />
            ))}
          </div>
        </ScrollArea>
      )}

      {debtToEdit && (
        <Dialog open={isEditDebtDialogOpen} onOpenChange={(isOpen) => {
          setIsEditDebtDialogOpen(isOpen);
          if (!isOpen) setDebtToEdit(null);
        }}>
          <DialogContent className="w-[90vw] max-w-sm sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editDialogTitle}</DialogTitle>
              <DialogDescription>{editDialogDesc}</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] sm:max-h-[65vh] md:max-h-[70vh] pr-2">
              <DebtForm 
                mode="edit" 
                debtToEdit={debtToEdit} 
                onFormSubmitSuccess={handleFormSuccess} 
              />
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
