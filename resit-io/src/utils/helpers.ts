import { Receipt, Category, ALL_CATEGORIES } from '../types';

// ─── ID generation ────────────────────────────────────────────────────────────

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// ─── Currency formatting ──────────────────────────────────────────────────────

export function formatCurrency(
  amount: number,
  currency = 'USD',
  locale = 'en-US',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(amount);
}

// ─── Date formatting ──────────────────────────────────────────────────────────

export function formatDate(isoDate: string): string {
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonth(yyyyMM: string): string {
  const [year, month] = yyyyMM.split('-');
  const d = new Date(Number(year), Number(month) - 1, 1);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
}

export function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function monthKeyFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function addMonths(yyyyMM: string, delta: number): string {
  const [year, month] = yyyyMM.split('-').map(Number);
  const d = new Date(year, month - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// ─── Receipt helpers ──────────────────────────────────────────────────────────

/** Derive dominant category from items (highest cumulative spend wins). */
export function dominantCategory(items: { category: Category; price: number; quantity?: number }[]): Category {
  if (!items || items.length === 0) return 'Other';
  const totals: Partial<Record<Category, number>> = {};
  for (const item of items) {
    const amt = item.price * (item.quantity ?? 1);
    totals[item.category] = (totals[item.category] ?? 0) + amt;
  }
  let top: Category = 'Other';
  let topVal = -1;
  for (const [cat, val] of Object.entries(totals) as [Category, number][]) {
    if (val > topVal) {
      topVal = val;
      top = cat;
    }
  }
  return top;
}

/** Recalculate total from items */
export function calcTotal(items: { price: number; quantity?: number }[]): number {
  return items.reduce((sum, i) => sum + i.price * (i.quantity ?? 1), 0);
}

/** Filter receipts to a given month key (YYYY-MM) */
export function receiptsForMonth(receipts: Receipt[], monthKey: string): Receipt[] {
  return receipts.filter((r) => {
    const d = new Date(r.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    return key === monthKey;
  });
}

/** Percentage helper — avoids divide-by-zero */
export function pct(value: number, total: number): number {
  if (total === 0) return 0;
  return Math.min(100, (value / total) * 100);
}

/** Returns sorted category totals for a receipt list */
export function categoryTotals(receipts: Receipt[]): { category: Category; total: number }[] {
  const map: Partial<Record<Category, number>> = {};
  for (const r of receipts) {
    map[r.category] = (map[r.category] ?? 0) + r.totalAmount;
  }
  return ALL_CATEGORIES
    .map((cat) => ({ category: cat, total: map[cat] ?? 0 }))
    .filter((e) => e.total > 0)
    .sort((a, b) => b.total - a.total);
}
