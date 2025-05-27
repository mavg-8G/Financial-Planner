
'use server';
/**
 * @fileOverview Generates personalized savings recommendations.
 *
 * - generateSavingsRecommendations - Calls the Genkit flow for savings advice.
 * - GenerateSavingsRecommendationsInput - Input type for the flow.
 * - GenerateSavingsRecommendationsOutput - Output type for the flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExpenseTransactionDetailSchema = z.object({
  category: z.string().describe('The category of the expense.'),
  amountInUSD: z.number().describe('The amount of the expense in USD.'),
  date: z.string().describe('The date of the expense (YYYY-MM-DD).'),
});

const GenerateSavingsRecommendationsInputSchema = z.object({
  expenseTransactions: z.array(ExpenseTransactionDetailSchema).describe('A list of recent expense transactions (amounts in USD).'),
  totalIncomeInUSD: z.number().describe('The total income in USD for the period corresponding to the expenses.'),
});
export type GenerateSavingsRecommendationsInput = z.infer<typeof GenerateSavingsRecommendationsInputSchema>;

const GenerateSavingsRecommendationsOutputSchema = z.object({
  recommendations: z.array(z.string()).describe('A list of 3-5 actionable and personalized savings recommendations.'),
});
export type GenerateSavingsRecommendationsOutput = z.infer<typeof GenerateSavingsRecommendationsOutputSchema>;

export async function generateSavingsRecommendations(input: GenerateSavingsRecommendationsInput): Promise<GenerateSavingsRecommendationsOutput> {
  return generateSavingsRecommendationsFlow(input);
}

const savingsPrompt = ai.definePrompt({
  name: 'savingsRecommendationsPrompt',
  input: {schema: GenerateSavingsRecommendationsInputSchema},
  output: {schema: GenerateSavingsRecommendationsOutputSchema},
  prompt: `You are a helpful financial advisor. Based on the following expense transactions and total income for the period (all in USD), provide 3-5 specific, actionable, and personalized recommendations to help the user save money.

Focus on practical advice rather than generic tips. For example, instead of "spend less", suggest areas where spending seems high or could be optimized.

Expense Transactions:
{{#each expenseTransactions}}
- Category: {{{category}}}, Amount: {{{amountInUSD}}} USD, Date: {{{date}}}
{{/each}}

Total Income for Period: {{{totalIncomeInUSD}}} USD

Provide your recommendations as a list of strings.
`,
});

const generateSavingsRecommendationsFlow = ai.defineFlow(
  {
    name: 'generateSavingsRecommendationsFlow',
    inputSchema: GenerateSavingsRecommendationsInputSchema,
    outputSchema: GenerateSavingsRecommendationsOutputSchema,
  },
  async (input) => {
    if (input.expenseTransactions.length === 0) {
      return {
        recommendations: ["No expense data provided. Add some expenses to get savings recommendations."],
      };
    }
    if (input.totalIncomeInUSD <= 0 && input.expenseTransactions.length > 0) {
        return {
            recommendations: ["Income data is needed for meaningful savings recommendations. Please ensure income is recorded for the period."]
        }
    }
     if (input.totalIncomeInUSD < input.expenseTransactions.reduce((sum, tx) => sum + tx.amountInUSD, 0)) {
        // Optional: Add specific advice if expenses exceed income
    }

    const {output} = await savingsPrompt(input);
    if (!output) {
        throw new Error('No output from savingsRecommendationsPrompt');
    }
    return output;
  }
);
