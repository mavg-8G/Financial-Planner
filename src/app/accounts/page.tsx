
"use client";
import React, { useState, useEffect } from 'react'; 
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider';
import { useLanguage } from '@/contexts/language-provider';
import { getTranslatedPaymentMethodType, commonTranslations } from '@/lib/localization-utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Pencil, Trash2, Wallet, Landmark, CreditCard, DollarSign } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PaymentMethodSchema } from '@/lib/schemas';
import type { PaymentMethodType, PaymentMethod as PaymentMethodDetails, AppLanguageCode } from '@/lib/constants';
import { PAYMENT_METHOD_TYPES } from '@/lib/constants';
import { ScrollArea } from '@/components/ui/scroll-area';

type PaymentMethodFormData = z.infer<typeof PaymentMethodSchema>;

const TypeIcon = ({ type }: { type: PaymentMethodType }) => {
  switch (type) {
    case 'Bank Account': return <Landmark className="h-4 w-4 mr-2" />;
    case 'Credit Card': return <CreditCard className="h-4 w-4 mr-2" />;
    case 'Cash': return <DollarSign className="h-4 w-4 mr-2" />;
    default: return <Wallet className="h-4 w-4 mr-2" />;
  }
};

export default function PaymentMethodsPage() {
  const {
    paymentMethods,
    addPaymentMethod,
    renamePaymentMethod,
    deletePaymentMethod,
  } = usePaymentMethods();
  const { formatCurrency, convertFromUSD, selectedCurrency } = useCurrency();
  const { selectedLanguage, getUIText } = useLanguage();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethodDetails | null>(null);
  const [deletingMethod, setDeletingMethod] = useState<{ id: string; name: string } | null>(null);

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const form = useForm<PaymentMethodFormData>({
    resolver: zodResolver(PaymentMethodSchema),
    defaultValues: {
      name: '',
      type: PAYMENT_METHOD_TYPES[0],
      initialBalance: 0,
    },
  });

  const editForm = useForm<PaymentMethodFormData>({
    resolver: zodResolver(PaymentMethodSchema),
  });

  const handleAddSubmit: SubmitHandler<PaymentMethodFormData> = (data) => {
    if (addPaymentMethod(data.name, data.type, data.initialBalance)) {
      form.reset();
      setIsAddDialogOpen(false);
    }
  };

  const openEditDialog = (method: PaymentMethodDetails) => {
    setEditingMethod(method);
    const displayInitialBalance = convertFromUSD(method.initialBalance, selectedCurrency.code);
    editForm.reset({
      name: method.name,
      type: method.type,
      initialBalance: displayInitialBalance
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit: SubmitHandler<PaymentMethodFormData> = (data) => {
    if (editingMethod && renamePaymentMethod(editingMethod.id, data.name, data.type)) {
      setIsEditDialogOpen(false);
      setEditingMethod(null);
    }
  };

  const handleDeleteConfirmed = () => {
    if (deletingMethod) {
      deletePaymentMethod(deletingMethod.id);
      setDeletingMethod(null);
    }
  };

  if (!mounted) {
    const loadingPageTitle = "Balance Accounts"; // Default to English for pre-mount
    const addAccountButtonText = "Add Balance Account";
    const loadingCardTitle = "Loading Balance Accounts...";
    return (
      <div className="container mx-auto py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <h1 className="text-3xl font-bold text-foreground">{loadingPageTitle}</h1>
          <Button disabled>
            <PlusCircle className="mr-2 h-5 w-5" /> {addAccountButtonText}
          </Button>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">{loadingCardTitle}</CardTitle>
          </CardHeader>
          <CardContent>
            <Wallet className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const pageTitle = getUIText({ en: "Balance Accounts", es: "Cuentas de Saldo" });
  const addAccountButtonText = getUIText({ en: "Add Balance Account", es: "Añadir Cuenta de Saldo" });
  const noAccountsYetText = getUIText({ en: "No Balance Accounts Yet", es: "Aún no hay Cuentas de Saldo" });
  const clickToAddText = getUIText({ en: "Click \"Add Balance Account\" to get started.", es: "Haz clic en \"Añadir Cuenta de Saldo\" para empezar." });


  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{pageTitle}</h1>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-5 w-5" /> {addAccountButtonText}
            </Button>
          </DialogTrigger>
          <DialogContent className="w-[90vw] max-w-md">
            <DialogHeader>
              <DialogTitle>{getUIText({ en: "Add New Balance Account", es: "Añadir Nueva Cuenta de Saldo" })}</DialogTitle>
              <DialogDescription>
                {getUIText({ en: `Enter the details for your new balance account. Initial balance will be in ${selectedCurrency.code}.`, es: `Introduce los detalles para tu nueva cuenta de saldo. El saldo inicial estará en ${selectedCurrency.code}.` })}
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddSubmit)} className="space-y-4 py-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{getUIText({ en: "Name", es: "Nombre" })}</FormLabel>
                      <FormControl><Input placeholder={getUIText({ en: "e.g., Savings Account, Visa Card", es: "Ej: Cuenta de Ahorros, Tarjeta Visa" })} {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{getUIText({ en: "Type", es: "Tipo" })}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder={getUIText({ en: "Select type", es: "Seleccionar tipo" })} /></SelectTrigger></FormControl>
                        <SelectContent>
                          {PAYMENT_METHOD_TYPES.map(type => (
                            <SelectItem key={type} value={type}>{getTranslatedPaymentMethodType(type, selectedLanguage as AppLanguageCode)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="initialBalance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{getUIText({ en: "Initial Balance", es: "Saldo Inicial" })} ({selectedCurrency.symbol})</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0.00" 
                          {...field} 
                          step="0.01" 
                          onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                          value={field.value === undefined || isNaN(field.value) ? '' : String(field.value)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">{getUIText(commonTranslations.cancel)}</Button></DialogClose>
                  <Button type="submit">{getUIText({ en: "Add Account", es: "Añadir Cuenta" })}</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {paymentMethods.length === 0 ? (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">{noAccountsYetText}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center">{clickToAddText}</p>
            <Wallet className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="h-[calc(100vh-220px)] sm:h-[calc(100vh-200px)]">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 pr-4">
            {paymentMethods.map(method => (
              <Card key={method.id} className="shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg flex items-center">
                        <TypeIcon type={method.type} />
                        {method.name}
                    </CardTitle>
                    <Badge variant="secondary" className="capitalize">{getTranslatedPaymentMethodType(method.type, selectedLanguage as AppLanguageCode)}</Badge>
                  </div>
                  <CardDescription>{getUIText({ en: "Current Balance", es: "Saldo Actual" })}</CardDescription>
                </CardHeader>
                <CardContent className="grow">
                  <p className="text-2xl font-bold text-primary">{formatCurrency(method.currentBalance)}</p>
                  <p className="text-xs text-muted-foreground">{getUIText({ en: "Initial:", es: "Inicial:" })} {formatCurrency(method.initialBalance)}</p>
                </CardContent>
                <CardFooter className="border-t pt-4 mt-auto">
                  <div className="flex w-full justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(method)} aria-label={`${getUIText(commonTranslations.edit)} ${method.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive/90"
                      onClick={() => setDeletingMethod({ id: method.id, name: method.name })}
                      aria-label={`${getUIText(commonTranslations.delete)} ${method.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="w-[90vw] max-w-md">
          <DialogHeader>
            <DialogTitle>{getUIText({ en: "Edit Balance Account", es: "Editar Cuenta de Saldo" })}</DialogTitle>
            <DialogDescription>
              {getUIText({ en: `Update the name or type for "${editingMethod?.name}". Initial balance is shown in ${selectedCurrency.code} and cannot be changed after creation.`, es: `Actualiza el nombre o tipo para "${editingMethod?.name}". El saldo inicial se muestra en ${selectedCurrency.code} y no se puede cambiar después de la creación.`})}
            </DialogDescription>
          </DialogHeader>
           <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4 py-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{getUIText({ en: "Name", es: "Nombre" })}</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{getUIText({ en: "Type", es: "Tipo" })}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder={getUIText({ en: "Select type", es: "Seleccionar tipo" })} /></SelectTrigger></FormControl>
                        <SelectContent>
                          {PAYMENT_METHOD_TYPES.map(type => (
                            <SelectItem key={type} value={type}>{getTranslatedPaymentMethodType(type, selectedLanguage as AppLanguageCode)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={editForm.control}
                  name="initialBalance"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{getUIText({ en: "Initial Balance", es: "Saldo Inicial" })} ({selectedCurrency.symbol}) ({getUIText({ en: "read-only", es: "solo lectura" })})</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          {...field} 
                          readOnly 
                          className="bg-muted/50" 
                          value={field.value === undefined || isNaN(field.value) ? '' : String(field.value)}
                        />
                      </FormControl>
                      <FormMessage />
                       <p className="text-xs text-muted-foreground">{getUIText({ en: "Initial balance cannot be changed after creation.", es: "El saldo inicial no se puede cambiar después de la creación." })}</p>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">{getUIText(commonTranslations.cancel)}</Button></DialogClose>
                  <Button type="submit">{getUIText({ en: "Save Changes", es: "Guardar Cambios" })}</Button>
                </DialogFooter>
              </form>
            </Form>
        </DialogContent>
      </Dialog>

       <AlertDialog open={!!deletingMethod} onOpenChange={(open) => !open && setDeletingMethod(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{getUIText(commonTranslations.areYouSure)}</AlertDialogTitle>
            <AlertDialogDescription>
              {getUIText({ en: `This action will delete the balance account "${deletingMethod?.name}". This cannot be undone. Existing transactions using this account will remain but will refer to a deleted account.`, es: `Esta acción eliminará la cuenta de saldo "${deletingMethod?.name}". Esto no se puede deshacer. Las transacciones existentes que utilizan esta cuenta permanecerán pero se referirán a una cuenta eliminada.`})}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingMethod(null)}>{getUIText(commonTranslations.cancel)}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirmed}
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
