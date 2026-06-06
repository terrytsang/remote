export type Category =
  | 'Food & Dining'
  | 'Transport'
  | 'Shopping'
  | 'Health & Medical'
  | 'Entertainment'
  | 'Utilities'
  | 'Education'
  | 'Travel'
  | 'Other';

export const ALL_CATEGORIES: Category[] = [
  'Food & Dining',
  'Transport',
  'Shopping',
  'Health & Medical',
  'Entertainment',
  'Utilities',
  'Education',
  'Travel',
  'Other',
];

export const CATEGORY_ICONS: Record<Category, string> = {
  'Food & Dining': '🍽️',
  'Transport': '🚗',
  'Shopping': '🛍️',
  'Health & Medical': '🏥',
  'Entertainment': '🎬',
  'Utilities': '💡',
  'Education': '📚',
  'Travel': '✈️',
  'Other': '📦',
};

export const CATEGORY_COLORS: Record<Category, string> = {
  'Food & Dining': '#FF6B6B',
  'Transport': '#4ECDC4',
  'Shopping': '#FFE66D',
  'Health & Medical': '#A8E6CF',
  'Entertainment': '#FF8B94',
  'Utilities': '#A8D8EA',
  'Education': '#AA96DA',
  'Travel': '#FCBAD3',
  'Other': '#B2B2B2',
};

export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  category: Category;
  quantity?: number;
}

export interface Receipt {
  id: string;
  merchantName: string;
  date: string; // ISO string
  imageUri: string;
  items: ReceiptItem[];
  totalAmount: number;
  taxClaimable: boolean;
  category: Category; // dominant category
  notes?: string;
  createdAt: string;
}

export interface MonthlyStats {
  month: string; // YYYY-MM
  totalSpending: number;
  byCategory: Record<Category, number>;
  taxClaimableTotal: number;
  receiptCount: number;
}

// Navigation param lists
export type RootStackParamList = {
  MainTabs: undefined;
  Camera: undefined;
  ReceiptDetail: { receipt?: Receipt; scannedData?: Partial<Receipt>; imageUri?: string };
};

export type BottomTabParamList = {
  Home: undefined;
  Dashboard: undefined;
  Advisor: undefined;
  Settings: undefined;
};
