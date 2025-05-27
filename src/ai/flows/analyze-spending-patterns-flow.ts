
'use server';
/**
 * @fileOverview Analyzes spending patterns from expense transactions.
 *
 * - analyzeSpendingPatterns - A function that calls the Genkit flow to analyze spending.
 * - AnalyzeSpendingPatternsInput - The input type for the flow.
 * - AnalyzeSpendingPatternsOutput - The return type for the flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TransactionDetailSchema = z.object({
  category: z.string().describe('The category of the expense.'),
  amountInUSD: z.number().describe('The amount of the expense in USD.'),
  date: z.string().describe('The date of the expense (YYYY-MM-DD).'),
  description: z.string().optional().describe('A brief description of the expense.'),
});

const AnalyzeSpendingPatternsInputSchema = z.object({
  expenseTransactions: z.array(TransactionDetailSchema).describe('A list of expense transactions to analyze. Amounts must be in USD.'),
  totalExpensesInUSD: z.number().describe('The total sum of all expense amounts in USD for the provided period.'),
});
export type AnalyzeSpendingPatternsInput = z.infer<typeof AnalyzeSpendingPatternsInputSchema>;

const AnalyzeSpendingPatternsOutputSchema = z.object({
  summary: z.string().describe('A concise summary of overall spending habits.'),
  topCategories: z.array(z.object({
    category: z.string().describe('The spending category.'),
    totalSpentInUSD: z.number().describe('Total amount spent in this category in USD.'),
    percentageOfTotal: z.number().describe('The percentage of total expenses this category represents (0-100).'),
  })).describe('Top spending categories, sorted by amount spent in descending order.'),
  spendingTrends: z.array(z.string()).describe('Notable spending trends observed over the period.'),
  insightsAndSuggestions: z.array(z.string()).describe('Actionable insights, observations, or suggestions for better financial management based on the patterns.'),
});
export type AnalyzeSpendingPatternsOutput = z.infer<typeof AnalyzeSpendingPatternsOutputSchema>;

export async function analyzeSpendingPatterns(input: AnalyzeSpendingPatternsInput): Promise<AnalyzeSpendingPatternsOutput> {
  return analyzeSpendingPatternsFlow(input);
}

const analyzeSpendingPatternsPrompt = ai.definePrompt({
  name: 'analyzeSpendingPatternsPrompt',
  input: {schema: AnalyzeSpendingPatternsInputSchema},
  output: {schema: AnalyzeSpendingPatternsOutputSchema},
  prompt: `You are a helpful financial assistant. Analyze the provided list of expense transactions (amounts are in USD) to identify spending patterns.

Based on the transactions, provide the following:
1.  **Summary**: A brief, overall summary of spending habits.
2.  **Top Categories**: Identify the top 3-5 spending categories. For each, state the category name, the total amount spent in USD, and its percentage of the total expenses (using the provided 'totalExpensesInUSD' for calculation).
3.  **Spending Trends**: Describe any notable trends in spending over time (e.g., increases or decreases in certain categories, recurring large expenses).
4.  **Insights and Suggestions**: Offer 2-3 actionable insights, observations, or practical suggestions for potential savings or better financial management based on the observed patterns.

Expense Transactions:
{{#each expenseTransactions}}
- Category: {{{category}}}, Amount: {{{amountInUSD}}} USD, Date: {{{date}}}{{#if description}}, Description: {{{description}}}{{/if}}
{{/each}}

Total Expenses for Period: {{{totalExpensesInUSD}}} USD

Please structure your output according to the defined schema.
Be concise and focus on providing useful, actionable information.
`,
});

const analyzeSpendingPatternsFlow = ai.defineFlow(
  {
    name: 'analyzeSpendingPatternsFlow',
    inputSchema: AnalyzeSpendingPatternsInputSchema,
    outputSchema: AnalyzeSpendingPatternsOutputSchema,
  },
  async (input) => {
    if (input.expenseTransactions.length === 0) {
      return {
        summary: "No expense data provided to analyze.",
        topCategories: [],
        spendingTrends: ["No trends can be identified without expense data."],
        insightsAndSuggestions: ["Please add some expense transactions to get an analysis."],
      };
    }
    // Consider limiting the number of transactions if it's too large for the prompt
    // For example, take the most recent 100-200 transactions or transactions from the last 3-6 months.
    // For now, we'll use what's passed.

    const {output} = await analyzeSpendingPatternsPrompt(input);
    if (!output) {
        throw new Error('No output from analyzeSpendingPatternsPrompt');
    }
    return output;
  }
);
