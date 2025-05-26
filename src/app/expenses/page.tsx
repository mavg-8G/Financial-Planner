"use client";
import { TransactionForm } from '@/components/transactions/transaction-form';
import { TransactionsList } from '@/components/transactions/transactions-list';
import { useTransactions } from '@/contexts/transactions-provider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function ExpensesPage() {
  const { getFilteredTransactions } = useTransactions();
  const expenseTransactions = getFilteredTransactions({ type: 'expense' });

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
              <TransactionForm type="expense" />
            </CardContent>
          </Card>
        </div>
        <div className="md:col-span-2">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Expense History</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionsList transactions={expenseTransactions} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
