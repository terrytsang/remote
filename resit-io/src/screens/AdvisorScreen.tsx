import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getReceipts, getMonthlyStats } from '../services/storageService';
import { getSpendingAdvice } from '../services/geminiService';
import { Receipt, MonthlyStats } from '../types';
import { formatCurrency, currentMonthKey } from '../utils/helpers';

type AdvisorState = 'idle' | 'loading' | 'success' | 'error_no_key' | 'error_other';

function MarkdownText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <View style={{ gap: 4 }}>
      {lines.map((line, i) => {
        if (line.startsWith('## ')) {
          return (
            <Text key={i} style={md.h2}>
              {line.slice(3)}
            </Text>
          );
        }
        if (line.startsWith('### ')) {
          return (
            <Text key={i} style={md.h3}>
              {line.slice(4)}
            </Text>
          );
        }
        if (line.startsWith('**') && line.endsWith('**')) {
          return (
            <Text key={i} style={md.bold}>
              {line.slice(2, -2)}
            </Text>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <View key={i} style={md.bulletRow}>
              <Text style={md.bullet}>•</Text>
              <Text style={md.bulletText}>{line.slice(2)}</Text>
            </View>
          );
        }
        if (line.trim() === '') {
          return <View key={i} style={{ height: 8 }} />;
        }
        return (
          <Text key={i} style={md.body}>
            {line}
          </Text>
        );
      })}
    </View>
  );
}

const md = StyleSheet.create({
  h2: { fontSize: 17, fontWeight: '800', color: '#2D3436', marginTop: 12, marginBottom: 4 },
  h3: { fontSize: 15, fontWeight: '700', color: '#2D3436', marginTop: 8, marginBottom: 2 },
  bold: { fontSize: 14, fontWeight: '700', color: '#2D3436' },
  body: { fontSize: 14, color: '#636E72', lineHeight: 22 },
  bulletRow: { flexDirection: 'row', gap: 8, marginLeft: 4 },
  bullet: { fontSize: 14, color: '#6C63FF', fontWeight: '700', marginTop: 2 },
  bulletText: { flex: 1, fontSize: 14, color: '#636E72', lineHeight: 22 },
});

export default function AdvisorScreen() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [stats, setStats] = useState<MonthlyStats[]>([]);
  const [advice, setAdvice] = useState<string>('');
  const [state, setState] = useState<AdvisorState>('idle');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [r, s] = await Promise.all([getReceipts(), getMonthlyStats(3)]);
    setReceipts(r);
    setStats(s);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleAnalyze = async () => {
    setState('loading');
    setAdvice('');
    try {
      const result = await getSpendingAdvice(stats, receipts);
      setAdvice(result);
      setState('success');
    } catch (err: any) {
      if (err.message === 'NO_API_KEY' || err.message === 'INVALID_API_KEY') {
        setState('error_no_key');
      } else {
        setState('error_other');
        setAdvice(err.message ?? 'Unknown error');
      }
    }
  };

  const monthKey = currentMonthKey();
  const thisMonthReceipts = receipts.filter((r) => r.date.startsWith(monthKey));
  const thisMonthTotal = thisMonthReceipts.reduce((s, r) => s + r.totalAmount, 0);
  const taxClaimableTotal = receipts.filter((r) => r.taxClaimable).reduce((s, r) => s + r.totalAmount, 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Text style={styles.headerEmoji}>🤖</Text>
        </View>
        <Text style={styles.headerTitle}>AI Spending Advisor</Text>
        <Text style={styles.headerSub}>Powered by Google Gemini</Text>
      </View>

      {/* Spending snapshot */}
      <View style={styles.snapshot}>
        <Text style={styles.snapshotTitle}>Your Snapshot</Text>
        <View style={styles.snapshotRow}>
          <View style={styles.snapshotItem}>
            <Ionicons name="wallet-outline" size={20} color="#6C63FF" />
            <Text style={styles.snapshotLabel}>This Month</Text>
            <Text style={styles.snapshotValue}>{formatCurrency(thisMonthTotal)}</Text>
          </View>
          <View style={styles.snapshotDivider} />
          <View style={styles.snapshotItem}>
            <Ionicons name="documents-outline" size={20} color="#6C63FF" />
            <Text style={styles.snapshotLabel}>Receipts</Text>
            <Text style={styles.snapshotValue}>{receipts.length}</Text>
          </View>
          <View style={styles.snapshotDivider} />
          <View style={styles.snapshotItem}>
            <Ionicons name="receipt-outline" size={20} color="#00B894" />
            <Text style={styles.snapshotLabel}>Tax Claims</Text>
            <Text style={[styles.snapshotValue, { color: '#00B894' }]}>
              {formatCurrency(taxClaimableTotal)}
            </Text>
          </View>
        </View>
      </View>

      {/* Analyze button */}
      {state !== 'loading' && (
        <TouchableOpacity
          style={styles.analyzeBtn}
          onPress={handleAnalyze}
          disabled={receipts.length === 0}
        >
          <Ionicons name="sparkles" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.analyzeBtnText}>
            {state === 'success' ? 'Refresh Analysis' : 'Get AI Spending Analysis'}
          </Text>
        </TouchableOpacity>
      )}

      {receipts.length === 0 && (
        <View style={styles.noDataBox}>
          <Text style={styles.noDataEmoji}>📊</Text>
          <Text style={styles.noDataTitle}>No spending data yet</Text>
          <Text style={styles.noDataHint}>
            Add some receipts first, then come back for personalized spending advice.
          </Text>
        </View>
      )}

      {/* Loading state */}
      {state === 'loading' && (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#6C63FF" />
          <Text style={styles.loadingText}>Analyzing your spending patterns...</Text>
          <Text style={styles.loadingHint}>Gemini AI is reviewing your data</Text>
        </View>
      )}

      {/* Error: No API key */}
      {state === 'error_no_key' && (
        <View style={styles.errorBox}>
          <Ionicons name="key-outline" size={32} color="#FF6584" />
          <Text style={styles.errorTitle}>API Key Required</Text>
          <Text style={styles.errorText}>
            Please add your free Google Gemini API key in the Settings tab to use AI analysis.
          </Text>
          <Text style={styles.errorLink}>
            Get a free key at: aistudio.google.com
          </Text>
        </View>
      )}

      {/* Error: Other */}
      {state === 'error_other' && (
        <View style={styles.errorBox}>
          <Ionicons name="warning-outline" size={32} color="#FF6584" />
          <Text style={styles.errorTitle}>Analysis Failed</Text>
          <Text style={styles.errorText}>{advice}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={handleAnalyze}>
            <Text style={styles.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Success: Show advice */}
      {state === 'success' && advice.length > 0 && (
        <View style={styles.adviceCard}>
          <View style={styles.adviceHeader}>
            <Text style={styles.adviceHeaderEmoji}>✨</Text>
            <Text style={styles.adviceHeaderTitle}>Your Personalized Analysis</Text>
          </View>
          <MarkdownText text={advice} />
        </View>
      )}

      {/* Tips section (always shown) */}
      <View style={styles.tipsSection}>
        <Text style={styles.tipsSectionTitle}>Quick Tips</Text>
        {QUICK_TIPS.map((tip, i) => (
          <View key={i} style={styles.tipCard}>
            <Text style={styles.tipIcon}>{tip.icon}</Text>
            <View style={styles.tipBody}>
              <Text style={styles.tipTitle}>{tip.title}</Text>
              <Text style={styles.tipText}>{tip.text}</Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const QUICK_TIPS = [
  {
    icon: '🏷️',
    title: 'Tag Tax-Claimable Receipts',
    text: 'Mark work-related expenses as tax claimable. Business meals, transport, and office supplies often qualify.',
  },
  {
    icon: '📅',
    title: 'Review Monthly',
    text: 'Check the Dashboard at the end of each month to spot overspending before it becomes a habit.',
  },
  {
    icon: '🎯',
    title: 'Set Category Budgets',
    text: 'Identify your top spending category and set a monthly target to reduce it by 10-15%.',
  },
  {
    icon: '🧾',
    title: 'Scan Immediately',
    text: 'Scan receipts right after purchase while the paper is crisp — better OCR accuracy.',
  },
];

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  content: { paddingBottom: 40 },
  header: {
    backgroundColor: '#6C63FF',
    paddingTop: 52,
    paddingBottom: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF30',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  headerEmoji: { fontSize: 32 },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  headerSub: { fontSize: 13, color: '#D6D3FF', marginTop: 4 },
  snapshot: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  snapshotTitle: { fontSize: 14, fontWeight: '700', color: '#636E72', marginBottom: 12 },
  snapshotRow: { flexDirection: 'row', alignItems: 'center' },
  snapshotItem: { flex: 1, alignItems: 'center' },
  snapshotDivider: { width: 1, height: 40, backgroundColor: '#F0F0F0' },
  snapshotLabel: { fontSize: 11, color: '#636E72', marginTop: 4 },
  snapshotValue: { fontSize: 15, fontWeight: '700', color: '#2D3436', marginTop: 2 },
  analyzeBtn: {
    backgroundColor: '#6C63FF',
    borderRadius: 14,
    paddingVertical: 15,
    marginHorizontal: 16,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  analyzeBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  noDataBox: { alignItems: 'center', padding: 40 },
  noDataEmoji: { fontSize: 48, marginBottom: 16 },
  noDataTitle: { fontSize: 18, fontWeight: '700', color: '#2D3436', marginBottom: 8 },
  noDataHint: { fontSize: 14, color: '#636E72', textAlign: 'center', lineHeight: 22 },
  loadingBox: {
    alignItems: 'center',
    padding: 40,
    gap: 12,
  },
  loadingText: { fontSize: 17, fontWeight: '700', color: '#2D3436' },
  loadingHint: { fontSize: 13, color: '#636E72' },
  errorBox: {
    backgroundColor: '#FFF5F7',
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 16,
    marginTop: 16,
    alignItems: 'center',
    gap: 12,
  },
  errorTitle: { fontSize: 17, fontWeight: '700', color: '#FF6584' },
  errorText: { fontSize: 14, color: '#636E72', textAlign: 'center', lineHeight: 22 },
  errorLink: { fontSize: 13, color: '#6C63FF', fontWeight: '600' },
  retryBtn: {
    backgroundColor: '#6C63FF',
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 8,
  },
  retryBtnText: { color: '#FFFFFF', fontWeight: '600' },
  adviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  adviceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 10 },
  adviceHeaderEmoji: { fontSize: 22 },
  adviceHeaderTitle: { fontSize: 16, fontWeight: '700', color: '#2D3436' },
  tipsSection: { marginHorizontal: 16, marginTop: 16 },
  tipsSectionTitle: { fontSize: 16, fontWeight: '700', color: '#2D3436', marginBottom: 12 },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    gap: 12,
  },
  tipIcon: { fontSize: 26 },
  tipBody: { flex: 1 },
  tipTitle: { fontSize: 14, fontWeight: '700', color: '#2D3436', marginBottom: 4 },
  tipText: { fontSize: 13, color: '#636E72', lineHeight: 20 },
});
