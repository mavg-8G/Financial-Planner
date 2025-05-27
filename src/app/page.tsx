
"use client";
import type React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Landmark, Lightbulb, BarChartBig, Eye } from 'lucide-react';
import { useTransactions } from '@/contexts/transactions-provider';
import type { DateFilterOption } from '@/lib/constants';
import { SummaryCard } from './_components/summary-card';
import { DateRangeFilter } from './_components/date-range-filter';
import { TransactionsChart } from './_components/transactions-chart'; // Transactions passed to chart are in USD
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { startOfToday, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { RecentTransactions } from './_components/recent-transactions'; // Receives transactions with amounts in USD

export default function DashboardPage() {
  const { getFilteredTransactions, transactions: allTransactions } = useTransactions();
  const [dateFilterOption, setDateFilterOption] = useState<DateFilterOption>('This Month');
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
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

  // filteredTransactionsForChartAndSummary will have amounts in USD
  const filteredTransactionsForChartAndSummary = useMemo(() => {
    if (!currentDate) return [];
    return getFilteredTransactions(dateRange);
  }, [getFilteredTransactions, dateRange, currentDate]);

  // Calculations are done in USD
  const totalIncome = useMemo(() => 
    filteredTransactionsForChartAndSummary
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0), // t.amount is USD
    [filteredTransactionsForChartAndSummary]
  );

  const totalExpenses = useMemo(() =>
    filteredTransactionsForChartAndSummary
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0), // t.amount is USD
    [filteredTransactionsForChartAndSummary]
  );

  const balance = totalIncome - totalExpenses; // USD

  // recentTransactionsToDisplay have amounts in USD
  const recentTransactionsToDisplay = useMemo(() => {
    return allTransactions.slice(0, 5); 
  }, [allTransactions]);


  if (!currentDate) {
    return <div className="flex items-center justify-center h-full"><p>Loading dashboard...</p></div>;
  }

  return (
    <div className="container mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <DateRangeFilter selectedOption={dateFilterOption} onOptionChange={setDateFilterOption} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* SummaryCard expects value in USD, it will format it */}
        <SummaryCard title="Total Income" value={totalIncome} icon={<TrendingUp className="h-5 w-5 text-green-500" />} valueClassName="text-green-600 dark:text-green-400" />
        <SummaryCard title="Total Expenses" value={totalExpenses} icon={<TrendingDown className="h-5 w-5 text-red-500" />} valueClassName="text-red-600 dark:text-red-400" />
        <SummaryCard title="Balance" value={balance} icon={<Landmark className="h-5 w-5 text-primary" />} valueClassName={balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}/>
      </div>

      <Tabs defaultValue="charts" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 mb-6 sm:w-auto sm:inline-flex">
          <TabsTrigger value="charts">Gráficas</TabsTrigger>
          <TabsTrigger value="summary">Resumen General</TabsTrigger>
          <TabsTrigger value="analysis">Análisis</TabsTrigger>
        </TabsList>
        
        <TabsContent value="charts">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Ingresos vs Egresos ({dateFilterOption})</CardTitle>
            </CardHeader>
            <CardContent>
              {/* TransactionsChart receives transactions with amounts in USD */}
              <TransactionsChart transactions={filteredTransactionsForChartAndSummary} dateFilterOption={dateFilterOption} />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="summary">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground sr-only sm:not-sr-only">Resumen General</h2>
            {/* RecentTransactions receives transactions with amounts in USD */}
            <RecentTransactions transactions={recentTransactionsToDisplay} title="Transacciones Recientes" maxItems={5} />
          </div>
        </TabsContent>

        <TabsContent value="analysis">
          <div className="space-y-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <Eye className="h-5 w-5 mr-2 text-primary" />
                  Detección de patrones de gasto
                </CardTitle>
                <CardDescription>
                  Analiza tus hábitos de gasto para identificar tendencias y áreas de mejora.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  (Contenido de análisis de patrones de gasto próximamente)
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <Lightbulb className="h-5 w-5 mr-2 text-yellow-500" />
                  Recomendaciones para ahorrar
                </CardTitle>
                <CardDescription>
                  Obtén sugerencias personalizadas para optimizar tus finanzas y alcanzar tus metas de ahorro.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  (Recomendaciones de ahorro personalizadas próximamente)
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <BarChartBig className="h-5 w-5 mr-2 text-green-500" />
                  Previsión financiera
                </CardTitle>
                <CardDescription>
                  Proyecta tu saldo futuro basándose en tu historial de transacciones y patrones.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  (Predicción de saldo futuro próximamente)
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      
    </div>
  );
}
