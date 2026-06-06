import { Receipt, MonthlyStats, Category, ALL_CATEGORIES } from '../types';
import { getApiKey } from './storageService';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function resolveApiKey(): Promise<string> {
  // Prefer env var, fall back to stored key
  const envKey = process.env.GEMINI_API_KEY;
  if (envKey && envKey.length > 0) return envKey;
  const stored = await getApiKey();
  if (stored && stored.length > 0) return stored;
  throw new Error('NO_API_KEY');
}

async function callGemini(
  parts: object[],
  apiKey: string,
): Promise<string> {
  const url = `${GEMINI_ENDPOINT}?key=${apiKey}`;
  const body = {
    contents: [{ parts }],
    generationConfig: {
      temperature: 0.2,
      topK: 32,
      topP: 1,
      maxOutputTokens: 4096,
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
    ],
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errBody = await response.text();
    console.error('Gemini API error:', response.status, errBody);
    if (response.status === 400 && errBody.includes('API_KEY')) {
      throw new Error('INVALID_API_KEY');
    }
    throw new Error(`Gemini API error ${response.status}: ${errBody}`);
  }

  const data = await response.json();
  const text: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  return text;
}

// ─── Receipt Scanning ────────────────────────────────────────────────────────

export interface GeminiReceiptResult {
  merchantName: string;
  date: string;
  items: {
    name: string;
    price: number;
    quantity: number;
    category: Category;
  }[];
  totalAmount: number;
  currency: string;
}

const SCAN_PROMPT = `Analyze this receipt image and extract all information. Return ONLY valid JSON with this exact structure:
{
  "merchantName": "store name",
  "date": "YYYY-MM-DD",
  "items": [
    {"name": "item name", "price": 0.00, "quantity": 1, "category": "Food & Dining"}
  ],
  "totalAmount": 0.00,
  "currency": "USD"
}
Categories must be one of: Food & Dining, Transport, Shopping, Health & Medical, Entertainment, Utilities, Education, Travel, Other.
If you cannot read something clearly, make a reasonable guess. Return ONLY the JSON, no other text.`;

export async function scanReceipt(base64Image: string): Promise<GeminiReceiptResult> {
  const apiKey = await resolveApiKey();

  // Strip data URI prefix if present
  const pureBase64 = base64Image.includes(',')
    ? base64Image.split(',')[1]
    : base64Image;

  const parts = [
    {
      inlineData: {
        mimeType: 'image/jpeg',
        data: pureBase64,
      },
    },
    { text: SCAN_PROMPT },
  ];

  const rawText = await callGemini(parts, apiKey);

  // Extract JSON from the response (Gemini sometimes wraps in markdown code fences)
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('Could not parse receipt data from AI response');
  }

  const parsed = JSON.parse(jsonMatch[0]) as GeminiReceiptResult;

  // Sanitize categories
  const validCategories = new Set<string>(ALL_CATEGORIES);
  parsed.items = parsed.items.map((item) => ({
    ...item,
    category: validCategories.has(item.category) ? item.category : 'Other',
    quantity: item.quantity ?? 1,
    price: Number(item.price) || 0,
  }));
  parsed.totalAmount = Number(parsed.totalAmount) || 0;

  // Ensure date is valid ISO date
  if (!parsed.date || !/^\d{4}-\d{2}-\d{2}$/.test(parsed.date)) {
    parsed.date = new Date().toISOString().split('T')[0];
  }

  return parsed;
}

// ─── Spending Advisor ────────────────────────────────────────────────────────

const ADVISOR_SYSTEM_PROMPT = `You are a smart, friendly personal finance advisor embedded in a receipt tracking app called Resit.io.
Analyze the user's spending data and provide:
1. A brief summary of their spending patterns
2. 3-5 specific, actionable money-saving tips tailored to their actual spending
3. Tax optimization advice based on their claimable receipts
4. A motivational closing note

Use clear, friendly language. Format your response in markdown with headers and bullet points.
Be specific — reference the actual amounts and categories you see in the data.`;

export async function getSpendingAdvice(
  stats: MonthlyStats[],
  recentReceipts: Receipt[],
): Promise<string> {
  const apiKey = await resolveApiKey();

  // Build a concise data summary for the prompt
  const statsSummary = stats
    .slice(0, 3)
    .map((s) => {
      const topCats = Object.entries(s.byCategory)
        .filter(([, v]) => v > 0)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([k, v]) => `${k}: $${v.toFixed(2)}`)
        .join(', ');
      return `${s.month}: Total $${s.totalSpending.toFixed(2)}, ${s.receiptCount} receipts, Tax-claimable: $${s.taxClaimableTotal.toFixed(2)} | Top categories: ${topCats}`;
    })
    .join('\n');

  const recentSummary = recentReceipts
    .slice(0, 10)
    .map((r) => `${r.merchantName} (${r.category}): $${r.totalAmount.toFixed(2)} on ${r.date}`)
    .join('\n');

  const userPrompt = `Here is my spending data from the last few months:

**Monthly Stats:**
${statsSummary || 'No data yet'}

**Recent Receipts:**
${recentSummary || 'No recent receipts'}

Please analyze my spending and give me personalized advice.`;

  const parts = [
    { text: ADVISOR_SYSTEM_PROMPT },
    { text: userPrompt },
  ];

  return callGemini(parts, apiKey);
}
