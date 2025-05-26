
"use client";
import { useState, useEffect } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartTooltipContent, type ChartConfig, ChartContainer } from '@/components/ui/chart';
import type { Transaction } from '@/lib/types';
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, eachWeekOfInterval, startOfWeek, endOfWeek, eachMonthOfInterval, startOfYear, endOfYear } from 'date-fns';
import type { DateFilterOption } from '@/lib/constants';

interface TransactionsChartProps {
  transactions: Transaction[];
  dateFilterOption: DateFilterOption;
}

interface ChartDataPoint {
  name: string;
  income: number;
  expenses: number;
}

const initialChartConfig = {
  income: {
    label: 'Income',
    color: 'hsl(var(--chart-1))',
  },
  expenses: {
    label: 'Expenses',
    color: 'hsl(var(--chart-2))',
  },
} satisfies ChartConfig;


function aggregateData(transactions: Transaction[], dateFilterOption: DateFilterOption, now: Date): ChartDataPoint[] {
  let interval: Interval;
  let dateFormat: string;
  let dataPointsMap: Map<string, { income: number; expenses: number }> = new Map();
  let datePointsGenerator: (interval: Interval) => Date[];

  switch (dateFilterOption) {
    case 'Today':
      // For 'Today', we might show hourly if we had timestamps, or just one bar.
      // Simplified: show one bar for today.
      const todayStr = format(now, 'MMM d');
      dataPointsMap.set(todayStr, { income: 0, expenses: 0 });
      dateFormat = 'MMM d'; // Not really used for iteration here
      interval = { start: now, end: now }; // Dummy interval
      datePointsGenerator = () => [now]; // Single point for today
      break;
    case 'This Week':
      interval = { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
      dateFormat = 'MMM d';
      datePointsGenerator = eachDayOfInterval;
      break;
    case 'This Month':
      interval = { start: startOfMonth(now), end: endOfMonth(now) };
      dateFormat = 'd'; // Day of the month
      datePointsGenerator = eachDayOfInterval;
      break;
    case 'This Year':
      interval = { start: startOfYear(now), end: endOfYear(now) };
      dateFormat = 'MMM'; // Month
      datePointsGenerator = (intrv) => eachMonthOfInterval(intrv).map(startOfMonth); // Use start of month for labeling
      break;
    default:
      return [];
  }
  
  if (datePointsGenerator && interval) {
    datePointsGenerator(interval).forEach(date => {
      const key = format(date, dateFormat);
      if (!dataPointsMap.has(key)) { // Initialize if not present (esp. for daily view in month)
        dataPointsMap.set(key, { income: 0, expenses: 0 });
      }
    });
  }


  transactions.forEach(t => {
    const date = parseISO(t.date);
    let key: string;

    if (dateFilterOption === 'Today') {
        key = format(now, 'MMM d');
    } else if (dateFilterOption === 'This Week' || dateFilterOption === 'This Month') {
        key = format(date, dateFormat);
    } else { // This Year
        key = format(startOfMonth(date), dateFormat); // Group by month for 'This Year'
    }

    if (dataPointsMap.has(key)) {
      const current = dataPointsMap.get(key)!;
      if (t.type === 'income') {
        current.income += t.amount;
      } else {
        current.expenses += t.amount;
      }
    }
    // If key is not in map (e.g. data from outside current period but filtered in), ignore for chart
  });
  
  // For daily view in month/week ensure all days are present
  if ((dateFilterOption === 'This Week' || dateFilterOption === 'This Month') && interval && datePointsGenerator) {
    const allDays = datePointsGenerator(interval);
    allDays.forEach(day => {
      const key = format(day, dateFormat);
      if (!dataPointsMap.has(key)) {
        dataPointsMap.set(key, { income: 0, expenses: 0 });
      }
    });
  }


  const sortedKeys = Array.from(dataPointsMap.keys());
  if (dateFilterOption === 'This Month') {
    sortedKeys.sort((a,b) => parseInt(a) - parseInt(b)); // Sort days numerically
  } else if (dateFilterOption === 'This Year') {
     const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
     sortedKeys.sort((a,b) => monthOrder.indexOf(a) - monthOrder.indexOf(b));
  }


  return sortedKeys.map(name => ({
    name,
    income: dataPointsMap.get(name)!.income,
    expenses: dataPointsMap.get(name)!.expenses,
  }));
}


export function TransactionsChart({ transactions, dateFilterOption }: TransactionsChartProps) {
  const [clientNow, setClientNow] = useState<Date | null>(null);
  const [chartConfig, setChartConfig] = useState<ChartConfig>(initialChartConfig);


  useEffect(() => {
    setClientNow(new Date());
    // Update chart colors based on theme.
    // This is a simplified example. You might need a more robust way to get theme variables.
    const rootStyle = getComputedStyle(document.documentElement);
    const incomeColor = rootStyle.getPropertyValue('--chart-1').trim();
    const expensesColor = rootStyle.getPropertyValue('--chart-2').trim();
    
    setChartConfig({
        income: {
            label: "Income",
            color: incomeColor || initialChartConfig.income.color,
        },
        expenses: {
            label: "Expenses",
            color: expensesColor || initialChartConfig.expenses.color,
        },
    });

  }, []);

  if (!clientNow) {
    return <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">Loading chart...</div>;
  }
  
  const data = aggregateData(transactions, dateFilterOption, clientNow);

  if (data.length === 0) {
    return <div className="h-[300px] w-full flex items-center justify-center text-muted-foreground">Not enough data to display chart.</div>;
  }

  return (
    <ChartContainer config={chartConfig} className="min-h-[300px] w-full">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid vertical={false} strokeDasharray="3 3" />
          <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
          <YAxis tickLine={false} axisLine={false} tickMargin={8} />
          <Tooltip
              cursorClassName="fill-muted"
              content={<ChartTooltipContent indicator="dot" />}
          />
          <Legend />
          <Bar dataKey="income" fill={chartConfig.income.color} radius={[4, 4, 0, 0]} />
          <Bar dataKey="expenses" fill={chartConfig.expenses.color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
}

