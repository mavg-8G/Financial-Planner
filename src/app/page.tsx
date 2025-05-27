
"use client";
import type React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Landmark, Lightbulb, BarChartBig, Eye, ListChecks, Send, Loader2, Sparkles, ArrowUpRightSquare } from 'lucide-react';
import { useTransactions } from '@/contexts/transactions-provider';
import type { DateFilterOption } from '@/lib/constants';
import { SummaryCard } from './_components/summary-card';
import { DateRangeFilter } from './_components/date-range-filter';
import { TransactionsChart } from './_components/transactions-chart'; // Transactions passed to chart are in USD
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { startOfToday, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { RecentTransactions } from './_components/recent-transactions'; // Receives transactions with amounts in USD
import { analyzeSpendingPatterns, type AnalyzeSpendingPatternsInput, type AnalyzeSpendingPatternsOutput } from '@/ai/flows/analyze-spending-patterns-flow';
import { generateSavingsRecommendations, type GenerateSavingsRecommendationsInput, type GenerateSavingsRecommendationsOutput } from '@/ai/flows/generate-savings-recommendations-flow';
import { generateFinancialForecast, type GenerateFinancialForecastInput, type GenerateFinancialForecastOutput } from '@/ai/flows/generate-financial-forecast-flow';
import type { Transaction } from '@/lib/types';
import { useCurrency } from '@/contexts/currency-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';


export default function DashboardPage() {
  const { getFilteredTransactions, transactions: allTransactions } = useTransactions();
  const { paymentMethods } = usePaymentMethods();
  const { formatCurrency } = useCurrency();
  const [dateFilterOption, setDateFilterOption] = useState<DateFilterOption>('This Month');
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  const [analysisResult, setAnalysisResult] = useState<AnalyzeSpendingPatternsOutput | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [savingsRecommendations, setSavingsRecommendations] = useState<GenerateSavingsRecommendationsOutput | null>(null);
  const [isGeneratingSavings, setIsGeneratingSavings] = useState(false);
  const [savingsError, setSavingsError] = useState<string | null>(null);

  const [financialForecast, setFinancialForecast] = useState<GenerateFinancialForecastOutput | null>(null);
  const [isGeneratingForecast, setIsGeneratingForecast] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);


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

  const handleAnalyzeSpending = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisResult(null);

    try {
      const expenseTransactionsForAnalysis = filteredTransactionsForChartAndSummary.filter(t => t.type === 'expense');
      
      if (expenseTransactionsForAnalysis.length === 0) {
        setAnalysisResult({
            summary: "No hay gastos en el período seleccionado para analizar.",
            topCategories: [],
            spendingTrends: ["No se pueden identificar tendencias sin datos de gastos."],
            insightsAndSuggestions: ["Por favor, registra algunos gastos o ajusta el filtro de fecha para obtener un análisis."]
        });
        setIsAnalyzing(false);
        return;
      }
      
      const totalExpensesForFlow = expenseTransactionsForAnalysis.reduce((sum, t) => sum + t.amount, 0); // USD

      const flowInput: AnalyzeSpendingPatternsInput = {
        expenseTransactions: expenseTransactionsForAnalysis.map(t => ({
          category: t.category,
          amountInUSD: t.amount, // Already in USD
          date: t.date,
          description: t.description,
        })),
        totalExpensesInUSD: totalExpensesForFlow,
      };
      const result = await analyzeSpendingPatterns(flowInput);
      setAnalysisResult(result);
    } catch (error) {
      console.error("Error analyzing spending patterns:", error);
      setAnalysisError("Ocurrió un error al analizar los patrones de gasto. Por favor, inténtalo de nuevo.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateSavingsRecommendations = async () => {
    setIsGeneratingSavings(true);
    setSavingsError(null);
    setSavingsRecommendations(null);

    try {
      const expenseTransactionsForAnalysis = filteredTransactionsForChartAndSummary.filter(t => t.type === 'expense');
      const totalIncomeForPeriod = totalIncome; // USD, already calculated for the current filter

       if (expenseTransactionsForAnalysis.length === 0 && totalIncomeForPeriod === 0) {
        setSavingsRecommendations({
            recommendations: ["No hay datos de ingresos o gastos en el período seleccionado. Agrega transacciones para obtener recomendaciones."]
        });
        setIsGeneratingSavings(false);
        return;
      }
      
      const flowInput: GenerateSavingsRecommendationsInput = {
        expenseTransactions: expenseTransactionsForAnalysis.map(t => ({
          category: t.category,
          amountInUSD: t.amount,
          date: t.date,
        })),
        totalIncomeInUSD: totalIncomeForPeriod,
      };
      const result = await generateSavingsRecommendations(flowInput);
      setSavingsRecommendations(result);
    } catch (error) {
      console.error("Error generating savings recommendations:", error);
      setSavingsError("Ocurrió un error al generar recomendaciones de ahorro. Por favor, inténtalo de nuevo.");
    } finally {
      setIsGeneratingSavings(false);
    }
  };

  const handleGenerateFinancialForecast = async () => {
    setIsGeneratingForecast(true);
    setForecastError(null);
    setFinancialForecast(null);

    try {
      // Use filtered transactions (both income and expenses) for the forecast
      const transactionsForForecast = filteredTransactionsForChartAndSummary; 
      const currentTotalBalanceInUSD = paymentMethods.reduce((sum, pm) => sum + pm.currentBalance, 0); // USD

      if (transactionsForForecast.length < 3) { // Basic check, flow has more robust check
         setFinancialForecast({
            forecastSummary: "Se necesitan más datos de transacciones para una previsión fiable.",
            keyInsights: ["Añade más transacciones de ingresos y gastos durante un período de tiempo."],
        });
        setIsGeneratingForecast(false);
        return;
      }

      const flowInput: GenerateFinancialForecastInput = {
        transactions: transactionsForForecast.map(t => ({
          type: t.type,
          amountInUSD: t.amount, // USD
          date: t.date,
          category: t.category,
        })),
        currentTotalBalanceInUSD: currentTotalBalanceInUSD,
        // forecastPeriodDays: 30 (default in flow)
      };
      const result = await generateFinancialForecast(flowInput);
      setFinancialForecast(result);
    } catch (error) {
      console.error("Error generating financial forecast:", error);
      setForecastError("Ocurrió un error al generar la previsión financiera. Por favor, inténtalo de nuevo.");
    } finally {
      setIsGeneratingForecast(false);
    }
  };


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
                  Detección de patrones de gasto ({dateFilterOption})
                </CardTitle>
                <CardDescription>
                  Analiza tus hábitos de gasto en el período seleccionado para identificar tendencias y áreas de mejora.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!analysisResult && !isAnalyzing && !analysisError && (
                  <Button onClick={handleAnalyzeSpending} disabled={isAnalyzing}>
                    <Send className="mr-2 h-4 w-4" />
                    Analizar Mis Gastos ({dateFilterOption})
                  </Button>
                )}
                {isAnalyzing && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-2 text-muted-foreground">Analizando patrones de gasto...</p>
                  </div>
                )}
                {analysisError && (
                  <div className="text-destructive py-4">
                    <p>{analysisError}</p>
                    <Button onClick={handleAnalyzeSpending} variant="outline" className="mt-2">Reintentar Análisis</Button>
                  </div>
                )}
                {analysisResult && !isAnalyzing && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-md text-foreground mb-1">Resumen del Análisis:</h3>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{analysisResult.summary}</p>
                    </div>

                    {analysisResult.topCategories.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><ListChecks className="mr-2 h-5 w-5 text-blue-500" />Principales Categorías de Gasto:</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {analysisResult.topCategories.map(cat => (
                            <li key={cat.category} className="text-sm">
                              <span className="font-medium">{cat.category}</span>: {formatCurrency(cat.totalSpentInUSD)} ({cat.percentageOfTotal.toFixed(1)}%)
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysisResult.spendingTrends.length > 0 && (
                       <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><TrendingUp className="mr-2 h-5 w-5 text-green-500" />Tendencias Observadas:</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {analysisResult.spendingTrends.map((trend, index) => (
                            <li key={`trend-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{trend}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysisResult.insightsAndSuggestions.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />Sugerencias y Observaciones:</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {analysisResult.insightsAndSuggestions.map((insight, index) => (
                            <li key={`insight-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Button onClick={handleAnalyzeSpending} variant="outline" className="mt-4">
                        <Send className="mr-2 h-4 w-4" />
                        Volver a Analizar ({dateFilterOption})
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <Sparkles className="h-5 w-5 mr-2 text-yellow-500" />
                  Recomendaciones para ahorrar ({dateFilterOption})
                </CardTitle>
                <CardDescription>
                  Obtén sugerencias personalizadas para optimizar tus finanzas y alcanzar tus metas de ahorro.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!savingsRecommendations && !isGeneratingSavings && !savingsError && (
                  <Button onClick={handleGenerateSavingsRecommendations} disabled={isGeneratingSavings}>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Obtener Recomendaciones ({dateFilterOption})
                  </Button>
                )}
                {isGeneratingSavings && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-2 text-muted-foreground">Generando recomendaciones...</p>
                  </div>
                )}
                {savingsError && (
                  <div className="text-destructive py-4">
                    <p>{savingsError}</p>
                    <Button onClick={handleGenerateSavingsRecommendations} variant="outline" className="mt-2">Reintentar</Button>
                  </div>
                )}
                {savingsRecommendations && !isGeneratingSavings && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-md text-foreground">Sugerencias de Ahorro:</h3>
                    {savingsRecommendations.recommendations.length > 0 ? (
                      <ul className="list-disc list-inside space-y-1 pl-1">
                        {savingsRecommendations.recommendations.map((rec, index) => (
                          <li key={`rec-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{rec}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">No se generaron recomendaciones específicas en este momento.</p>
                    )}
                    <Button onClick={handleGenerateSavingsRecommendations} variant="outline" className="mt-4">
                        <Sparkles className="mr-2 h-4 w-4" />
                        Volver a Generar ({dateFilterOption})
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <ArrowUpRightSquare className="h-5 w-5 mr-2 text-green-500" />
                  Previsión financiera ({dateFilterOption})
                </CardTitle>
                <CardDescription>
                  Proyecta tu saldo futuro basándose en tu historial de transacciones y patrones.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!financialForecast && !isGeneratingForecast && !forecastError && (
                  <Button onClick={handleGenerateFinancialForecast} disabled={isGeneratingForecast}>
                    <ArrowUpRightSquare className="mr-2 h-4 w-4" />
                    Generar Previsión ({dateFilterOption})
                  </Button>
                )}
                {isGeneratingForecast && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-2 text-muted-foreground">Generando previsión...</p>
                  </div>
                )}
                {forecastError && (
                  <div className="text-destructive py-4">
                    <p>{forecastError}</p>
                    <Button onClick={handleGenerateFinancialForecast} variant="outline" className="mt-2">Reintentar</Button>
                  </div>
                )}
                {financialForecast && !isGeneratingForecast && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-md text-foreground mb-1">Resumen de la Previsión:</h3>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{financialForecast.forecastSummary}</p>
                    </div>
                    {financialForecast.keyInsights.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />Observaciones Clave:</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {financialForecast.keyInsights.map((insight, index) => (
                            <li key={`insight-forecast-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Button onClick={handleGenerateFinancialForecast} variant="outline" className="mt-4">
                        <ArrowUpRightSquare className="mr-2 h-4 w-4" />
                        Volver a Generar ({dateFilterOption})
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      
    </div>
  );
}

    