
"use client";
import type React from 'react';
import { format } from 'date-fns';
import { Trash2, Wallet, Pencil } from 'lucide-react';
import type { Transaction } from '@/lib/types'; // Transaction amount is in USD
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useTransactions } from '@/contexts/transactions-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useCurrency } from '@/contexts/currency-provider'; // Import useCurrency
import { useToast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface TransactionListItemProps {
  transaction: Transaction; // Transaction amount is in USD
  onEdit: (transaction: Transaction) => void;
}

export function TransactionListItem({ transaction, onEdit }: TransactionListItemProps) {
  const { deleteTransaction } = useTransactions();
  const { getPaymentMethodName } = usePaymentMethods();
  const { formatCurrency, convertFromUSD, selectedCurrency } = useCurrency(); // Get currency context
  const { toast } = useToast();

  const handleDelete = () => {
    deleteTransaction(transaction.id);
    // For toast, show in selected currency
    const displayAmount = convertFromUSD(transaction.amount, selectedCurrency.code);
    toast({
      title: "Transaction Deleted",
      description: `${transaction.category}: ${selectedCurrency.symbol}${displayAmount.toFixed(2)} removed.`,
    });
  };

  const handleEdit = () => {
    // Pass the transaction as is (amount in USD)
    onEdit(transaction);
  };

  const formattedDate = format(new Date(transaction.date), 'MMM dd, yyyy');
  const amountColor = transaction.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
  const paymentMethodName = getPaymentMethodName(transaction.paymentMethodId);

  return (
    <Card className="mb-4 shadow-md hover:shadow-lg transition-shadow duration-200">
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">{transaction.category}</CardTitle>
            <CardDescription className="text-xs flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{formattedDate}</span>
              {paymentMethodName !== 'N/A' && (
                <>
                  <span className="text-muted-foreground/50 hidden sm:inline">•</span>
                  <span className="flex items-center">
                    <Wallet className="h-3 w-3 inline-block mr-1 text-muted-foreground" /> 
                    <span>{paymentMethodName}</span>
                  </span>
                </>
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={handleEdit} aria-label="Edit transaction">
              <Pencil className="h-4 w-4" />
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" aria-label="Delete transaction">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete this transaction.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
          {/* transaction.amount is in USD, formatCurrency will convert and add symbol */}
          <p className={`text-xl font-semibold ${amountColor} mb-1 sm:mb-0`}>
            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
          </p>
          {transaction.description && (
            <p className="text-sm text-muted-foreground truncate max-w-full sm:max-w-[50%] md:max-w-[60%] text-left sm:text-right">
              {transaction.description}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
