import AsyncStorage from '@react-native-async-storage/async-storage';
import { Receipt, MonthlyStats, Category } from '../types';

const RECEIPTS_KEY = '@resit_receipts';
const API_KEY_STORAGE = '@resit_gemini_api_key';

// ─── Receipt CRUD ────────────────────────────────────────────────────────────

export async function getReceipts(): Promise<Receipt[]> {
  try {
    const raw = await AsyncStorage.getItem(RECEIPTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Receipt[];
  } catch (e) {
    console.error('getReceipts error:', e);
    return [];
  }
}

export async function getReceiptById(id: string): Promise<Receipt | null> {
  const receipts = await getReceipts();
  return receipts.find((r) => r.id === id) ?? null;
}

export async function saveReceipt(receipt: Receipt): Promise<void> {
  try {
    const receipts = await getReceipts();
    receipts.unshift(receipt); // newest first
    await AsyncStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
  } catch (e) {
    console.error('saveReceipt error:', e);
    throw e;
  }
}

export async function updateReceipt(updated: Receipt): Promise<void> {
  try {
    const receipts = await getReceipts();
    const idx = receipts.findIndex((r) => r.id === updated.id);
    if (idx === -1) throw new Error(`Receipt ${updated.id} not found`);
    receipts[idx] = updated;
    await AsyncStorage.setItem(RECEIPTS_KEY, JSON.stringify(receipts));
  } catch (e) {
    console.error('updateReceipt error:', e);
    throw e;
  }
}

export async function deleteReceipt(id: string): Promise<void> {
  try {
    const receipts = await getReceipts();
    const filtered = receipts.filter((r) => r.id !== id);
    await AsyncStorage.setItem(RECEIPTS_KEY, JSON.stringify(filtered));
  } catch (e) {
    console.error('deleteReceipt error:', e);
    throw e;
  }
}

// ─── Stats ───────────────────────────────────────────────────────────────────

export async function getMonthlyStats(monthsBack = 6): Promise<MonthlyStats[]> {
  const receipts = await getReceipts();
  const statsMap: Record<string, MonthlyStats> = {};

  // Build empty buckets for the last N months
  const now = new Date();
  for (let i = 0; i < monthsBack; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    statsMap[key] = {
      month: key,
      totalSpending: 0,
      byCategory: {
        'Food & Dining': 0,
        Transport: 0,
        Shopping: 0,
        'Health & Medical': 0,
        Entertainment: 0,
        Utilities: 0,
        Education: 0,
        Travel: 0,
        Other: 0,
      },
      taxClaimableTotal: 0,
      receiptCount: 0,
    };
  }

  // Aggregate receipts into buckets
  for (const r of receipts) {
    const d = new Date(r.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (!statsMap[key]) continue;
    const s = statsMap[key];
    s.totalSpending += r.totalAmount;
    s.receiptCount += 1;
    if (r.taxClaimable) s.taxClaimableTotal += r.totalAmount;
    const cat: Category = r.category ?? 'Other';
    s.byCategory[cat] = (s.byCategory[cat] ?? 0) + r.totalAmount;
  }

  return Object.values(statsMap).sort((a, b) => b.month.localeCompare(a.month));
}

// ─── API Key ─────────────────────────────────────────────────────────────────

export async function saveApiKey(key: string): Promise<void> {
  await AsyncStorage.setItem(API_KEY_STORAGE, key);
}

export async function getApiKey(): Promise<string | null> {
  return AsyncStorage.getItem(API_KEY_STORAGE);
}

export async function clearApiKey(): Promise<void> {
  await AsyncStorage.removeItem(API_KEY_STORAGE);
}
