
"use client";
import type React from 'react';
import { useState, useEffect } from 'react';
import { PlusCircle, Target, Download } from 'lucide-react'; // Added Download
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useGoals } from '@/contexts/goal-provider';
import type { Goal } from '@/lib/types';
import { GoalForm } from './_components/goal-form';
import { GoalListItem } from './_components/goal-list-item';
import { useLanguage } from '@/contexts/language-provider';
import { commonTranslations } from '@/lib/localization-utils';
// WithdrawGoalFundsForm is now triggered from GoalListItem directly
// import { WithdrawGoalFundsForm } from './_components/withdraw-goal-funds-form'; 


export default function GoalsPage() {
  const { goals } = useGoals();
  const { getUIText, selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const [isAddGoalDialogOpen, setIsAddGoalDialogOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<Goal | null>(null);
  const [isEditGoalDialogOpen, setIsEditGoalDialogOpen] = useState(false);
  
  // State for withdraw dialog is now managed within GoalListItem or a new dialog specific to it
  // const [goalToWithdraw, setGoalToWithdraw] = useState<Goal | null>(null);
  // const [isWithdrawGoalDialogOpen, setIsWithdrawGoalDialogOpen] = useState(false);


  useEffect(() => {
    setMounted(true);
  }, []);

  const handleOpenEditDialog = (goal: Goal) => {
    setGoalToEdit(goal);
    setIsEditGoalDialogOpen(true);
  };

  // const handleOpenWithdrawDialog = (goal: Goal) => {
  //   setGoalToWithdraw(goal);
  //   setIsWithdrawGoalDialogOpen(true);
  // };

  const handleFormSuccess = () => {
    setIsAddGoalDialogOpen(false);
    setIsEditGoalDialogOpen(false);
    setGoalToEdit(null);
    // setIsWithdrawGoalDialogOpen(false); // This will be handled by the dialog in GoalListItem
    // setGoalToWithdraw(null);
  };

  if (!mounted) {
    const loadingPageTitle = "Financial Goals";
    const loadingButtonText = "Add New Goal";
    const loadingCardTitle = "Loading Goals...";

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
            <Target className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const pageTitle = getUIText({ en: "Financial Goals", es: "Metas Financieras" });
  const addNewGoalButtonText = getUIText({ en: "Add New Goal", es: "Añadir Nueva Meta" });
  const noGoalsYetText = getUIText({ en: "No Financial Goals Yet", es: "Aún no hay Metas Financieras" });
  const clickToAddGoalText = getUIText({ en: "Click \"Add New Goal\" to get started.", es: "Haz clic en \"Añadir Nueva Meta\" para empezar." });
  const addDialogTitle = getUIText({ en: "Create New Financial Goal", es: "Crear Nueva Meta Financiera" });
  const addDialogDesc = getUIText({ en: "Define your financial target and timeline.", es: "Define tu objetivo financiero y plazo." });
  const editDialogTitle = getUIText({ en: "Edit Financial Goal", es: "Editar Meta Financiera" });
  const editDialogDesc = getUIText({ en: "Update the details of your financial goal.", es: "Actualiza los detalles de tu meta financiera." });
  // const withdrawDialogTitle = getUIText({ en: "Withdraw Funds From Goal", es: "Retirar Fondos de Meta"});
  // const withdrawDialogDesc = getUIText({ en: "Transfer the accumulated funds to one of your balance accounts.", es: "Transfiere los fondos acumulados a una de tus cuentas de saldo."});


  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-foreground">{pageTitle}</h1>
        <Dialog open={isAddGoalDialogOpen} onOpenChange={setIsAddGoalDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-5 w-5" /> {addNewGoalButtonText}
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[90vw] max-w-sm sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>{addDialogTitle}</DialogTitle>
              <DialogDescription>{addDialogDesc}</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] sm:max-h-[65vh] md:max-h-[70vh] pr-2">
              <GoalForm mode="add" onFormSubmitSuccess={handleFormSuccess} />
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>

      {goals.length === 0 ? (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">{noGoalsYetText}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center">{clickToAddGoalText}</p>
            <Target className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-220px)] sm:h-[calc(100vh-200px)]">
          <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 pr-4">
            {goals.map((goal) => (
              <GoalListItem
                key={goal.id}
                goal={goal}
                onEdit={() => handleOpenEditDialog(goal)}
                // onWithdraw={() => handleOpenWithdrawDialog(goal)} // This logic is now inside GoalListItem
              />
            ))}
          </div>
        </ScrollArea>
      )}

      {goalToEdit && (
        <Dialog open={isEditGoalDialogOpen} onOpenChange={(isOpen) => {
          setIsEditGoalDialogOpen(isOpen);
          if (!isOpen) setGoalToEdit(null);
        }}>
          <DialogContent className="w-[90vw] max-w-sm sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>{editDialogTitle}</DialogTitle>
              <DialogDescription>{editDialogDesc}</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] sm:max-h-[65vh] md:max-h-[70vh] pr-2">
              <GoalForm 
                mode="edit" 
                goalToEdit={goalToEdit} 
                onFormSubmitSuccess={handleFormSuccess} 
              />
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )}

      {/* 
        The Withdraw Dialog is now triggered from within GoalListItem.
        If it were managed here, it would look like this:
      */}
      {/* {goalToWithdraw && (
        <Dialog open={isWithdrawGoalDialogOpen} onOpenChange={(isOpen) => {
          setIsWithdrawGoalDialogOpen(isOpen);
          if (!isOpen) setGoalToWithdraw(null);
        }}>
          <DialogContent className="w-[90vw] max-w-sm sm:max-w-md md:max-w-lg">
            <DialogHeader>
              <DialogTitle>{withdrawDialogTitle}</DialogTitle>
              <DialogDescription>{withdrawDialogDesc}</DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh] sm:max-h-[65vh] md:max-h-[70vh] pr-2">
              <WithdrawGoalFundsForm 
                goal={goalToWithdraw} 
                onFormSubmitSuccess={handleFormSuccess} 
              />
            </ScrollArea>
          </DialogContent>
        </Dialog>
      )} */}
    </div>
  );
}
