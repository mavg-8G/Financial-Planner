
"use client";
import type React from 'react';
import { useState, useEffect, useMemo } from 'react';
import { PlusCircle, Target, Archive, CheckCircle } from 'lucide-react'; 
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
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


export default function GoalsPage() {
  const { getActiveGoals, getCompletedGoals, getArchivedGoals } = useGoals();
  const { getUIText, selectedLanguage } = useLanguage();
  const [mounted, setMounted] = useState(false);

  const [isAddGoalDialogOpen, setIsAddGoalDialogOpen] = useState(false);
  const [goalToEdit, setGoalToEdit] = useState<Goal | null>(null);
  const [isEditGoalDialogOpen, setIsEditGoalDialogOpen] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  const activeGoals = useMemo(() => mounted ? getActiveGoals() : [], [mounted, getActiveGoals]);
  const completedGoals = useMemo(() => mounted ? getCompletedGoals() : [], [mounted, getCompletedGoals]);
  const archivedGoals = useMemo(() => mounted ? getArchivedGoals() : [], [mounted, getArchivedGoals]);


  const handleOpenEditDialog = (goal: Goal) => {
    setGoalToEdit(goal);
    setIsEditGoalDialogOpen(true);
  };

  const handleFormSuccess = () => {
    setIsAddGoalDialogOpen(false);
    setIsEditGoalDialogOpen(false);
    setGoalToEdit(null);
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
  const noActiveGoalsText = getUIText({ en: "No Active Goals Yet", es: "Aún no hay Metas Activas" });
  const noCompletedGoalsText = getUIText({ en: "No Completed Goals Yet", es: "Aún no hay Metas Completadas" });
  const noArchivedGoalsText = getUIText({ en: "No Archived Goals Yet", es: "Aún no hay Metas Archivadas" });

  const clickToAddGoalText = getUIText({ en: "Click \"Add New Goal\" to get started.", es: "Haz clic en \"Añadir Nueva Meta\" para empezar." });
  const addDialogTitle = getUIText({ en: "Create New Financial Goal", es: "Crear Nueva Meta Financiera" });
  const addDialogDesc = getUIText({ en: "Define your financial target and timeline.", es: "Define tu objetivo financiero y plazo." });
  const editDialogTitle = getUIText({ en: "Edit Financial Goal", es: "Editar Meta Financiera" });
  const editDialogDesc = getUIText({ en: "Update the details of your active financial goal.", es: "Actualiza los detalles de tu meta financiera activa." });
  
  const activeGoalsTitle = getUIText({ en: "Active Goals", es: "Metas Activas" });
  const completedGoalsTitle = getUIText({ en: "Completed Goals", es: "Metas Completadas" });
  const archivedGoalsTitle = getUIText({ en: "Archived Goals", es: "Metas Archivadas" });


  const renderGoalSection = (title: string, goalsToList: Goal[], noGoalsMessage: string, icon: React.ElementType) => {
    const IconComponent = icon;
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <IconComponent className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
        </div>
        {goalsToList.length === 0 ? (
          <Card className="shadow-sm border-dashed">
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>{noGoalsMessage}</p>
              {title === activeGoalsTitle && <p className="text-sm mt-1">{clickToAddGoalText}</p>}
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {goalsToList.map((goal) => (
              <GoalListItem
                key={goal.id}
                goal={goal}
                onEdit={() => handleOpenEditDialog(goal)}
              />
            ))}
          </div>
        )}
      </section>
    );
  };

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

      <ScrollArea className="h-[calc(100vh-220px)] sm:h-[calc(100vh-200px)]">
        <div className="space-y-8 pr-4">
          {renderGoalSection(activeGoalsTitle, activeGoals, noActiveGoalsText, Target)}
          
          {(completedGoals.length > 0 || archivedGoals.length > 0) && <Separator className="my-8" />}

          {completedGoals.length > 0 && 
            renderGoalSection(completedGoalsTitle, completedGoals, noCompletedGoalsText, CheckCircle)
          }

          {((completedGoals.length > 0 && archivedGoals.length > 0)) && <Separator className="my-8" />}
          
          {archivedGoals.length > 0 && 
            renderGoalSection(archivedGoalsTitle, archivedGoals, noArchivedGoalsText, Archive)
          }
        </div>
      </ScrollArea>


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
    </div>
  );
}

