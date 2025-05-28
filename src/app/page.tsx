
"use client";
import type React from 'react';
import { useState, useMemo, useEffect } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Landmark, Lightbulb, BarChartBig, Eye, ListChecks, Send, Loader2, Sparkles, ArrowUpRightSquare } from 'lucide-react';
import { useTransactions } from '@/contexts/transactions-provider';
import type { DateFilterOption } from '@/lib/constants';
import { SummaryCard } from './_components/summary-card';
import { DateRangeFilter } from './_components/date-range-filter';
import { TransactionsChart } from './_components/transactions-chart';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { startOfToday, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { RecentTransactions } from './_components/recent-transactions';
import { analyzeSpendingPatterns, type AnalyzeSpendingPatternsInput, type AnalyzeSpendingPatternsOutput } from '@/ai/flows/analyze-spending-patterns-flow';
import { generateSavingsRecommendations, type GenerateSavingsRecommendationsInput, type GenerateSavingsRecommendationsOutput } from '@/ai/flows/generate-savings-recommendations-flow';
import { generateFinancialForecast, type GenerateFinancialForecastInput, type GenerateFinancialForecastOutput } from '@/ai/flows/generate-financial-forecast-flow';
import { useCurrency } from '@/contexts/currency-provider';
import { usePaymentMethods } from '@/contexts/payment-method-provider';
import { useLanguage } from '@/contexts/language-provider';

export default function DashboardPage() {
  const { getFilteredTransactions, transactions: allTransactions } = useTransactions();
  const { paymentMethods } = usePaymentMethods();
  const { formatCurrency } = useCurrency();
  const { getUIText } = useLanguage();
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

  const filteredTransactionsForChartAndSummary = useMemo(() => {
    if (!currentDate) return [];
    return getFilteredTransactions(dateRange);
  }, [getFilteredTransactions, dateRange, currentDate]);

  const totalIncome = useMemo(() => 
    filteredTransactionsForChartAndSummary
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactionsForChartAndSummary]
  );

  const totalExpenses = useMemo(() =>
    filteredTransactionsForChartAndSummary
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactionsForChartAndSummary]
  );

  const balance = totalIncome - totalExpenses;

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
            summary: getUIText({ en: "No expenses in the selected period to analyze.", es: "No hay gastos en el período seleccionado para analizar." }),
            topCategories: [],
            spendingTrends: [getUIText({ en: "No trends can be identified without expense data.", es: "No se pueden identificar tendencias sin datos de gastos." })],
            insightsAndSuggestions: [getUIText({ en: "Please add some expense transactions or adjust the date filter to get an analysis.", es: "Por favor, registra algunos gastos o ajusta el filtro de fecha para obtener un análisis." })]
        });
        setIsAnalyzing(false);
        return;
      }
      
      const totalExpensesForFlow = expenseTransactionsForAnalysis.reduce((sum, t) => sum + t.amount, 0);

      const flowInput: AnalyzeSpendingPatternsInput = {
        expenseTransactions: expenseTransactionsForAnalysis.map(t => ({
          category: t.category,
          amountInUSD: t.amount,
          date: t.date,
          description: t.description,
        })),
        totalExpensesInUSD: totalExpensesForFlow,
      };
      const result = await analyzeSpendingPatterns(flowInput);
      setAnalysisResult(result);
    } catch (error) {
      console.error("Error analyzing spending patterns:", error);
      setAnalysisError(getUIText({ en: "An error occurred while analyzing spending patterns. Please try again.", es: "Ocurrió un error al analizar los patrones de gasto. Por favor, inténtalo de nuevo." }));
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
      const totalIncomeForPeriod = totalIncome;

       if (expenseTransactionsForAnalysis.length === 0 && totalIncomeForPeriod === 0) {
        setSavingsRecommendations({
            recommendations: [getUIText({ en: "No income or expense data in the selected period. Add transactions to get recommendations.", es: "No hay datos de ingresos o gastos en el período seleccionado. Agrega transacciones para obtener recomendaciones." })]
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
      setSavingsError(getUIText({ en: "An error occurred while generating savings recommendations. Please try again.", es: "Ocurrió un error al generar recomendaciones de ahorro. Por favor, inténtalo de nuevo." }));
    } finally {
      setIsGeneratingSavings(false);
    }
  };

  const handleGenerateFinancialForecast = async () => {
    setIsGeneratingForecast(true);
    setForecastError(null);
    setFinancialForecast(null);

    try {
      const transactionsForForecast = filteredTransactionsForChartAndSummary; 
      const currentTotalBalanceInUSD = paymentMethods.reduce((sum, pm) => sum + pm.currentBalance, 0);

      if (transactionsForForecast.length < 3) {
         setFinancialForecast({
            forecastSummary: getUIText({ en: "More transaction data is needed for a reliable forecast.", es: "Se necesitan más datos de transacciones para una previsión fiable." }),
            keyInsights: [getUIText({ en: "Add more income and expense transactions over a period of time.", es: "Añade más transacciones de ingresos y gastos durante un período de tiempo." })],
        });
        setIsGeneratingForecast(false);
        return;
      }

      const flowInput: GenerateFinancialForecastInput = {
        transactions: transactionsForForecast.map(t => ({
          type: t.type,
          amountInUSD: t.amount,
          date: t.date,
          category: t.category,
        })),
        currentTotalBalanceInUSD: currentTotalBalanceInUSD,
      };
      const result = await generateFinancialForecast(flowInput);
      setFinancialForecast(result);
    } catch (error) {
      console.error("Error generating financial forecast:", error);
      setForecastError(getUIText({ en: "An error occurred while generating the financial forecast. Please try again.", es: "Ocurrió un error al generar la previsión financiera. Por favor, inténtalo de nuevo." }));
    } finally {
      setIsGeneratingForecast(false);
    }
  };


  if (!currentDate) {
    return <div className="flex items-center justify-center h-full"><p>{getUIText({ en: "Loading dashboard...", es: "Cargando panel..." })}</p></div>;
  }

  const dashboardTitle = getUIText({ en: "Dashboard", es: "Panel de Control" });
  const summaryTitle = getUIText({ en: "Overall Summary", es: "Resumen General" });
  const incomeVsExpensesTitle = getUIText({ en: "Income vs Expenses", es: "Ingresos vs Gastos" });
  const chartsTab = getUIText({ en: "Charts", es: "Gráficas" });
  const summaryTab = getUIText({ en: "Summary", es: "Resumen" });
  const analysisTab = getUIText({ en: "Analysis", es: "Análisis" });
  
  const spendingPatternsTitle = getUIText({ en: "Spending Pattern Detection", es: "Detección de Patrones de Gasto" });
  const spendingPatternsDesc = getUIText({ en: "Analyze your spending habits in the selected period to identify trends and areas for improvement.", es: "Analiza tus hábitos de gasto en el período seleccionado para identificar tendencias y áreas de mejora." });
  const analyzeButtonText = getUIText({ en: "Analyze My Expenses", es: "Analizar Mis Gastos" });
  const analyzingText = getUIText({ en: "Analyzing spending patterns...", es: "Analizando patrones de gasto..." });
  const retryAnalysisText = getUIText({ en: "Retry Analysis", es: "Reintentar Análisis" });
  const analysisSummaryTitle = getUIText({ en: "Analysis Summary:", es: "Resumen del Análisis:" });
  const topSpendingCategoriesTitle = getUIText({ en: "Top Spending Categories:", es: "Principales Categorías de Gasto:" });
  const observedTrendsTitle = getUIText({ en: "Observed Trends:", es: "Tendencias Observadas:" });
  const suggestionsTitle = getUIText({ en: "Suggestions & Observations:", es: "Sugerencias y Observaciones:" });
  const reanalyzeButtonText = getUIText({ en: "Re-Analyze", es: "Volver a Analizar" });

  const savingsRecTitle = getUIText({ en: "Savings Recommendations", es: "Recomendaciones para Ahorrar" });
  const savingsRecDesc = getUIText({ en: "Get personalized suggestions to optimize your finances and achieve your savings goals.", es: "Obtén sugerencias personalizadas para optimizar tus finanzas y alcanzar tus metas de ahorro." });
  const getRecButtonText = getUIText({ en: "Get Recommendations", es: "Obtener Recomendaciones" });
  const generatingRecText = getUIText({ en: "Generating recommendations...", es: "Generando recomendaciones..." });
  const retryButtonText = getUIText({ en: "Retry", es: "Reintentar" });
  const savingsSuggestionsTitle = getUIText({ en: "Savings Suggestions:", es: "Sugerencias de Ahorro:" });
  const noRecsText = getUIText({ en: "No specific recommendations were generated at this time.", es: "No se generaron recomendaciones específicas en este momento." });
  const regenerateButtonText = getUIText({ en: "Re-Generate", es: "Volver a Generar" });

  const forecastTitle = getUIText({ en: "Financial Forecast", es: "Previsión Financiera" });
  const forecastDesc = getUIText({ en: "Project your future balance based on your transaction history and patterns.", es: "Proyecta tu saldo futuro basándose en tu historial de transacciones y patrones." });
  const generateForecastButtonText = getUIText({ en: "Generate Forecast", es: "Generar Previsión" });
  const generatingForecastText = getUIText({ en: "Generating forecast...", es: "Generando previsión..." });
  const forecastSummaryTitle = getUIText({ en: "Forecast Summary:", es: "Resumen de la Previsión:" });
  const keyObservationsTitle = getUIText({ en: "Key Observations:", es: "Observaciones Clave:" });


  return (
    <div className="container mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-3xl font-bold text-foreground">{dashboardTitle}</h1>
        <DateRangeFilter selectedOption={dateFilterOption} onOptionChange={setDateFilterOption} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <SummaryCard title={getUIText({ en: "Total Income", es: "Ingresos Totales" })} value={totalIncome} icon={<TrendingUp className="h-5 w-5 text-green-500" />} valueClassName="text-green-600 dark:text-green-400" />
        <SummaryCard title={getUIText({ en: "Total Expenses", es: "Gastos Totales" })} value={totalExpenses} icon={<TrendingDown className="h-5 w-5 text-red-500" />} valueClassName="text-red-600 dark:text-red-400" />
        <SummaryCard title={getUIText({ en: "Balance", es: "Saldo" })} value={balance} icon={<Landmark className="h-5 w-5 text-primary" />} valueClassName={balance >= 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600 dark:text-red-400"}/>
      </div>

      <Tabs defaultValue="charts" className="w-full">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-3 mb-6 sm:w-auto sm:inline-flex">
          <TabsTrigger value="charts">{chartsTab}</TabsTrigger>
          <TabsTrigger value="summary">{summaryTab}</TabsTrigger>
          <TabsTrigger value="analysis">{analysisTab}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="charts">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">{incomeVsExpensesTitle} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})</CardTitle>
            </CardHeader>
            <CardContent>
              <TransactionsChart transactions={filteredTransactionsForChartAndSummary} dateFilterOption={dateFilterOption} />
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="summary">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold text-foreground sr-only sm:not-sr-only">{summaryTitle}</h2>
            <RecentTransactions transactions={recentTransactionsToDisplay} />
          </div>
        </TabsContent>

        <TabsContent value="analysis">
          <div className="space-y-6">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <Eye className="h-5 w-5 mr-2 text-primary" />
                  {spendingPatternsTitle} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                </CardTitle>
                <CardDescription>{spendingPatternsDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                {!analysisResult && !isAnalyzing && !analysisError && (
                  <Button onClick={handleAnalyzeSpending} disabled={isAnalyzing}>
                    <Send className="mr-2 h-4 w-4" />
                    {analyzeButtonText} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                  </Button>
                )}
                {isAnalyzing && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-2 text-muted-foreground">{analyzingText}</p>
                  </div>
                )}
                {analysisError && (
                  <div className="text-destructive py-4">
                    <p>{analysisError}</p>
                    <Button onClick={handleAnalyzeSpending} variant="outline" className="mt-2">{retryAnalysisText}</Button>
                  </div>
                )}
                {analysisResult && !isAnalyzing && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-md text-foreground mb-1">{analysisSummaryTitle}</h3>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{analysisResult.summary}</p>
                    </div>

                    {analysisResult.topCategories.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><ListChecks className="mr-2 h-5 w-5 text-blue-500" />{topSpendingCategoriesTitle}</h3>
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
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><TrendingUp className="mr-2 h-5 w-5 text-green-500" />{observedTrendsTitle}</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {analysisResult.spendingTrends.map((trend, index) => (
                            <li key={`trend-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{trend}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysisResult.insightsAndSuggestions.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />{suggestionsTitle}</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {analysisResult.insightsAndSuggestions.map((insight, index) => (
                            <li key={`insight-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Button onClick={handleAnalyzeSpending} variant="outline" className="mt-4">
                        <Send className="mr-2 h-4 w-4" />
                        {reanalyzeButtonText} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <Sparkles className="h-5 w-5 mr-2 text-yellow-500" />
                  {savingsRecTitle} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                </CardTitle>
                <CardDescription>{savingsRecDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                {!savingsRecommendations && !isGeneratingSavings && !savingsError && (
                  <Button onClick={handleGenerateSavingsRecommendations} disabled={isGeneratingSavings}>
                    <Sparkles className="mr-2 h-4 w-4" />
                    {getRecButtonText} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                  </Button>
                )}
                {isGeneratingSavings && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-2 text-muted-foreground">{generatingRecText}</p>
                  </div>
                )}
                {savingsError && (
                  <div className="text-destructive py-4">
                    <p>{savingsError}</p>
                    <Button onClick={handleGenerateSavingsRecommendations} variant="outline" className="mt-2">{retryButtonText}</Button>
                  </div>
                )}
                {savingsRecommendations && !isGeneratingSavings && (
                  <div className="space-y-3">
                    <h3 className="font-semibold text-md text-foreground">{savingsSuggestionsTitle}</h3>
                    {savingsRecommendations.recommendations.length > 0 ? (
                      <ul className="list-disc list-inside space-y-1 pl-1">
                        {savingsRecommendations.recommendations.map((rec, index) => (
                          <li key={`rec-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{rec}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">{noRecsText}</p>
                    )}
                    <Button onClick={handleGenerateSavingsRecommendations} variant="outline" className="mt-4">
                        <Sparkles className="mr-2 h-4 w-4" />
                        {regenerateButtonText} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="text-xl flex items-center">
                  <ArrowUpRightSquare className="h-5 w-5 mr-2 text-green-500" />
                  {forecastTitle} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                </CardTitle>
                <CardDescription>{forecastDesc}</CardDescription>
              </CardHeader>
              <CardContent>
                {!financialForecast && !isGeneratingForecast && !forecastError && (
                  <Button onClick={handleGenerateFinancialForecast} disabled={isGeneratingForecast}>
                    <ArrowUpRightSquare className="mr-2 h-4 w-4" />
                    {generateForecastButtonText} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
                  </Button>
                )}
                {isGeneratingForecast && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="ml-2 text-muted-foreground">{generatingForecastText}</p>
                  </div>
                )}
                {forecastError && (
                  <div className="text-destructive py-4">
                    <p>{forecastError}</p>
                    <Button onClick={handleGenerateFinancialForecast} variant="outline" className="mt-2">{retryButtonText}</Button>
                  </div>
                )}
                {financialForecast && !isGeneratingForecast && (
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-semibold text-md text-foreground mb-1">{forecastSummaryTitle}</h3>
                      <p className="text-sm text-muted-foreground whitespace-pre-wrap">{financialForecast.forecastSummary}</p>
                    </div>
                    {financialForecast.keyInsights.length > 0 && (
                      <div>
                        <h3 className="font-semibold text-md text-foreground mb-2 flex items-center"><Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />{keyObservationsTitle}</h3>
                        <ul className="list-disc list-inside space-y-1 pl-1">
                          {financialForecast.keyInsights.map((insight, index) => (
                            <li key={`insight-forecast-${index}`} className="text-sm text-muted-foreground whitespace-pre-wrap">{insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Button onClick={handleGenerateFinancialForecast} variant="outline" className="mt-4">
                        <ArrowUpRightSquare className="mr-2 h-4 w-4" />
                        {regenerateButtonText} ({getUIText({en: dateFilterOption, es: dateFilterOption === "This Month" ? "Este Mes" : dateFilterOption === "This Year" ? "Este Año" : dateFilterOption === "This Week" ? "Esta Semana" : "Hoy"})})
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
