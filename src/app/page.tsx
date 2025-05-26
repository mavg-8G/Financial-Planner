"use client";
import type React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Landmark } from 'lucide-react';
import { useTransactions } from '@/contexts/transactions-provider';
import type { DateFilterOption } from '@/lib/constants';
import { SummaryCard } from './_components/summary-card';
import { DateRangeFilter } from './_components/date-range-filter';
import { TransactionsChart } from './_components/transactions-chart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { startOfToday, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';

export default function DashboardPage() {
  const { getFilteredTransactions } = useTransactions();
  const [dateFilterOption, setDateFilterOption] = useState<DateFilterOption>('This Month');
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date()); // Set current date on client-side to avoid hydration mismatch
  }, []);

  const dateRange = useMemo(() => {
    if (!currentDate) return { startDate: undefined, endDate: undefined };
    
    switch (dateFilterOption) {
      case 'Today':
        return { startDate: startOfToday(), endDate: startOfToday() };
      case 'This Week':
        return { startDate: startOfWeek(currentDate, { weekStartsOn: 1 }), endDate: endOfWeek(currentDate, { weekStartsOn: 1 }) };
      case 'This Month':
        return { startDate: startOfMonth(currentDate), endDate: endOfMonth(currentDate) };
      case 'This Year':
        return { startDate: startOfYear(currentDate), endDate: endOfYear(currentDate) };
      default:
        return { startDate: undefined, endDate: undefined };
    }
  }, [dateFilterOption, currentDate]);

  const filteredTransactions = useMemo(() => {
    if (!currentDate) return []; // Don't filter until current date is set
    return getFilteredTransactions(dateRange);
  }, [getFilteredTransactions, dateRange, currentDate]);

  const totalIncome = useMemo(() => 
    filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const totalExpenses = useMemo(() =>
    filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions]
  );

  const balance = totalIncome - totalExpenses;

  if (!currentDate) {
    // You can render a loading state or null here
    return <div className="flex items-center justify-center h-full"><p>Loading dashboard...</p></div>;
  }

  return (
    <div className="container mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <DateRangeFilter selectedOption={dateFilterOption} onOptionChange={setDateFilterOption} />
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <SummaryCard title="Total Income" value={totalIncome} icon={<TrendingUp className="h-5 w-5 text-green-500" />} valueClassName="text-green-600 dark:text-green-400" />
        <SummaryCard title="Total Expenses" value={totalExpenses} icon={<TrendingDown className="h-5 w-5 text-red-500" />} valueClassName="text-red-600 dark:text-red-400" />
        <SummaryCard title="Balance" value={balance} icon={<Landmark className="h-5 w-5 text-primary" />} valueClassName={balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}/>
      </div>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl">Income vs Expenses ({dateFilterOption})</CardTitle>
        </CardHeader>
        <CardContent>
          <TransactionsChart transactions={filteredTransactions} dateFilterOption={dateFilterOption} />
        </CardContent>
      </Card>
      
      {/* Optionally, display recent transactions or other summaries here */}
    </div>
  );
}

