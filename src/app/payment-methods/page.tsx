
"use client";
import React, { useState, useEffect } from 'react'; 
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency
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
import type { PaymentMethodType, PaymentMethod as PaymentMethodDetails } from '@/lib/constants'; // Updated import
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
  const { formatCurrency, convertFromUSD, selectedCurrency } = useCurrency(); // Get currency context

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  // editingMethod stores raw values, initialBalance will be in USD.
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
      initialBalance: 0, // This will be in selectedCurrency
    },
  });

  const editForm = useForm<PaymentMethodFormData>({
    resolver: zodResolver(PaymentMethodSchema),
    // defaultValues set in openEditDialog
  });


  const handleAddSubmit: SubmitHandler<PaymentMethodFormData> = (data) => {
    // data.initialBalance is in selectedCurrency
    if (addPaymentMethod(data.name, data.type, data.initialBalance)) {
      form.reset();
      setIsAddDialogOpen(false);
    }
  };

  const openEditDialog = (method: PaymentMethodDetails) => {
    setEditingMethod(method);
    // method.initialBalance is in USD, convert for display in form
    const displayInitialBalance = convertFromUSD(method.initialBalance, selectedCurrency.code);
    editForm.reset({
      name: method.name,
      type: method.type,
      initialBalance: displayInitialBalance // display in selected currency
    });
    setIsEditDialogOpen(true);
  };

  const handleEditSubmit: SubmitHandler<PaymentMethodFormData> = (data) => {
    // data.initialBalance from form is in selected currency.
    // We are not changing initialBalance in edit mode for now.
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
    return (
      <div className="container mx-auto py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <h1 className="text-3xl font-bold text-foreground">Balance Accounts</h1>
          <Button disabled>
            <PlusCircle className="mr-2 h-5 w-5" /> Add Balance Account
          </Button>
        </div>
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">Loading Balance Accounts...</CardTitle>
          </CardHeader>
          <CardContent>
            <Wallet className="mx-auto mt-4 h-16 w-16 text-muted-foreground/50" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-foreground">Balance Accounts</h1>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <PlusCircle className="mr-2 h-5 w-5" /> Add Balance Account
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Balance Account</DialogTitle>
              <DialogDescription>
                Enter the details for your new balance account. Initial balance will be in {selectedCurrency.code}.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleAddSubmit)} className="space-y-4 py-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl><Input placeholder="e.g., Savings Account, Visa Card" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {PAYMENT_METHOD_TYPES.map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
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
                      <FormLabel>Initial Balance ({selectedCurrency.symbol})</FormLabel>
                      <FormControl><Input type="number" placeholder="0.00" {...field} step="0.01" onChange={e => field.onChange(parseFloat(e.target.value))}
                       value={field.value === undefined ? '' : field.value}
                      /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                  <Button type="submit">Add Account</Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {paymentMethods.length === 0 ? (
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-center">No Balance Accounts Yet</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center">Click "Add Balance Account" to get started.</p>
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
                    <Badge variant="secondary" className="capitalize">{method.type}</Badge>
                  </div>
                  <CardDescription>Current Balance</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow">
                  {/* currentBalance and initialBalance are stored in USD, format them for display */}
                  <p className="text-2xl font-bold text-primary">{formatCurrency(method.currentBalance)}</p>
                  <p className="text-xs text-muted-foreground">Initial: {formatCurrency(method.initialBalance)}</p>
                </CardContent>
                <CardFooter className="border-t pt-4 mt-auto">
                  <div className="flex w-full justify-end gap-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(method)} aria-label={`Edit ${method.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive/90"
                      onClick={() => setDeletingMethod({ id: method.id, name: method.name })}
                      aria-label={`Delete ${method.name}`}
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

      {/* Edit Balance Account Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Balance Account</DialogTitle>
            <DialogDescription>
              Update the name or type for &quot;{editingMethod?.name}&quot;.
              Initial balance is shown in {selectedCurrency.code} and cannot be changed after creation.
            </DialogDescription>
          </DialogHeader>
           <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleEditSubmit)} className="space-y-4 py-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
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
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {PAYMENT_METHOD_TYPES.map(type => (
                            <SelectItem key={type} value={type}>{type}</SelectItem>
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
                  render={({ field }) => ( // field.value here is in selectedCurrency for display
                    <FormItem>
                      <FormLabel>Initial Balance ({selectedCurrency.symbol}) (read-only)</FormLabel>
                      <FormControl><Input type="number" {...field} readOnly className="bg-muted/50" /></FormControl>
                      <FormMessage />
                       <p className="text-xs text-muted-foreground">Initial balance cannot be changed after creation.</p>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
                  <Button type="submit">Save Changes</Button>
                </DialogFooter>
              </form>
            </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Balance Account Confirmation Dialog */}
       <AlertDialog open={!!deletingMethod} onOpenChange={(open) => !open && setDeletingMethod(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will delete the balance account &quot;{deletingMethod?.name}&quot;.
              This cannot be undone. Existing transactions using this account will remain but will refer to a deleted account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingMethod(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirmed}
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
