
'use server';
/**
 * @fileOverview Generates a short-term financial forecast.
 *
 * - generateFinancialForecast - Calls the Genkit flow for financial forecasting.
 * - GenerateFinancialForecastInput - Input type for the flow.
 * - GenerateFinancialForecastOutput - Output type for the flow.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TransactionForForecastSchema = z.object({
  type: z.enum(['income', 'expense']).describe('Type of transaction.'),
  amountInUSD: z.number().describe('Amount in USD.'),
  date: z.string().describe('Date of transaction (YYYY-MM-DD).'),
  category: z.string().describe('Category of transaction.'),
});

const GenerateFinancialForecastInputSchema = z.object({
  transactions: z.array(TransactionForForecastSchema).describe('List of income and expense transactions for the recent period (amounts in USD).'),
  currentTotalBalanceInUSD: z.number().describe('The current total balance across all accounts in USD.'),
  forecastPeriodDays: z.number().optional().default(30).describe('The number of days to forecast (e.g., 30 for a monthly forecast).'),
});
export type GenerateFinancialForecastInput = z.infer<typeof GenerateFinancialForecastInputSchema>;

const GenerateFinancialForecastOutputSchema = z.object({
  forecastSummary: z.string().describe('A concise summary of the financial forecast for the next period (e.g., 30 days), including projected balance and net change.'),
  keyInsights: z.array(z.string()).describe('2-3 key insights, observations, or potential risks based on the transaction trends and forecast.'),
});
export type GenerateFinancialForecastOutput = z.infer<typeof GenerateFinancialForecastOutputSchema>;

export async function generateFinancialForecast(input: GenerateFinancialForecastInput): Promise<GenerateFinancialForecastOutput> {
  return generateFinancialForecastFlow(input);
}

const forecastPrompt = ai.definePrompt({
  name: 'financialForecastPrompt',
  input: {schema: GenerateFinancialForecastInputSchema},
  output: {schema: GenerateFinancialForecastOutputSchema},
  prompt: `You are a financial forecasting expert. Analyze the provided transaction history (amounts in USD) and the current total balance (in USD).

Based on this data:
1.  Provide a financial forecast for the next {{{forecastPeriodDays}}} days. This summary should include a projected total balance and the estimated net change (positive or negative) in balance over this period.
2.  List 2-3 key insights, observations, or potential financial risks based on the recent transaction trends and the forecast.

Current Total Balance: {{{currentTotalBalanceInUSD}}} USD

Transaction History (for trend analysis):
{{#each transactions}}
- Type: {{{type}}}, Amount: {{{amountInUSD}}} USD, Date: {{{date}}}, Category: {{{category}}}
{{/each}}

Be realistic and base your forecast on observed trends. If data is insufficient for a reliable forecast, state that clearly.
Structure your output according to the defined schema.
`,
});

const generateFinancialForecastFlow = ai.defineFlow(
  {
    name: 'generateFinancialForecastFlow',
    inputSchema: GenerateFinancialForecastInputSchema,
    outputSchema: GenerateFinancialForecastOutputSchema,
  },
  async (input) => {
    if (input.transactions.length < 5) { // Require a minimum amount of data
      return {
        forecastSummary: "Insufficient transaction data to generate a reliable forecast. Please add more transactions.",
        keyInsights: ["At least 5-10 transactions over a relevant period are recommended for a basic forecast."],
      };
    }

    const {output} = await forecastPrompt(input);
     if (!output) {
        throw new Error('No output from financialForecastPrompt');
    }
    return output;
  }
);
