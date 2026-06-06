import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { getReceipts, getMonthlyStats } from '../services/storageService';
import { Receipt, MonthlyStats, Category, CATEGORY_COLORS, CATEGORY_ICONS } from '../types';
import MonthPicker from '../components/MonthPicker';
import {
  currentMonthKey,
  formatCurrency,
  receiptsForMonth,
  categoryTotals,
  pct,
  formatDate,
} from '../utils/helpers';

export default function DashboardScreen() {
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());
  const [allReceipts, setAllReceipts] = useState<Receipt[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const [receipts, stats] = await Promise.all([getReceipts(), getMonthlyStats(6)]);
    setAllReceipts(receipts);
    setMonthlyStats(stats);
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

  const monthReceipts = receiptsForMonth(allReceipts, selectedMonth);
  const monthTotal = monthReceipts.reduce((s, r) => s + r.totalAmount, 0);
  const taxClaimableTotal = monthReceipts.filter((r) => r.taxClaimable).reduce((s, r) => s + r.totalAmount, 0);
  const catTotals = categoryTotals(monthReceipts);

  const currentStats = monthlyStats.find((s) => s.month === selectedMonth);
  const prevMonth = monthlyStats.find((s, i) => {
    const prevIdx = monthlyStats.findIndex((x) => x.month === selectedMonth) + 1;
    return i === prevIdx;
  });
  const vsLastMonth =
    prevMonth && prevMonth.totalSpending > 0
      ? ((monthTotal - prevMonth.totalSpending) / prevMonth.totalSpending) * 100
      : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <Text style={styles.headerSub}>Track your spending patterns</Text>
      </View>

      {/* Month picker */}
      <View style={styles.monthPickerContainer}>
        <MonthPicker value={selectedMonth} onChange={setSelectedMonth} />
      </View>

      {/* Summary cards */}
      <View style={styles.cardsRow}>
        <View style={[styles.summaryCard, styles.primaryCard]}>
          <Ionicons name="wallet-outline" size={22} color="#FFFFFF" />
          <Text style={styles.cardLabel}>Total Spent</Text>
          <Text style={styles.cardAmount}>{formatCurrency(monthTotal)}</Text>
          {vsLastMonth !== null && (
            <View style={styles.trendRow}>
              <Ionicons
                name={vsLastMonth >= 0 ? 'trending-up' : 'trending-down'}
                size={14}
                color={vsLastMonth >= 0 ? '#FF8B94' : '#A8E6CF'}
              />
              <Text style={[styles.trendText, { color: vsLastMonth >= 0 ? '#FF8B94' : '#A8E6CF' }]}>
                {vsLastMonth >= 0 ? '+' : ''}{vsLastMonth.toFixed(1)}% vs last month
              </Text>
            </View>
          )}
        </View>

        <View style={styles.cardsCol}>
          <View style={[styles.summaryCard, styles.taxCard]}>
            <Ionicons name="receipt-outline" size={18} color="#00B894" />
            <Text style={[styles.cardLabel, { color: '#00B894' }]}>Tax Claimable</Text>
            <Text style={[styles.cardAmount, { color: '#00B894', fontSize: 18 }]}>
              {formatCurrency(taxClaimableTotal)}
            </Text>
          </View>
          <View style={[styles.summaryCard, styles.countCard]}>
            <Ionicons name="documents-outline" size={18} color="#6C63FF" />
            <Text style={[styles.cardLabel, { color: '#6C63FF' }]}>Receipts</Text>
            <Text style={[styles.cardAmount, { color: '#6C63FF', fontSize: 18 }]}>
              {monthReceipts.length}
            </Text>
          </View>
        </View>
      </View>

      {/* Category breakdown */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Spending by Category</Text>
        {catTotals.length === 0 ? (
          <Text style={styles.noData}>No spending data for this month</Text>
        ) : (
          catTotals.map(({ category, total }) => (
            <View key={category} style={styles.categoryRow}>
              <View style={styles.categoryLabelRow}>
                <Text style={styles.catIcon}>{CATEGORY_ICONS[category]}</Text>
                <Text style={styles.catName}>{category}</Text>
                <Text style={styles.catAmount}>{formatCurrency(total)}</Text>
              </View>
              <View style={styles.barBg}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${pct(total, monthTotal)}%` as any,
                      backgroundColor: CATEGORY_COLORS[category],
                    },
                  ]}
                />
              </View>
              <Text style={styles.barPct}>{pct(total, monthTotal).toFixed(0)}%</Text>
            </View>
          ))
        )}
      </View>

      {/* Recent receipts for this month */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Receipts</Text>
        {monthReceipts.length === 0 ? (
          <Text style={styles.noData}>No receipts this month</Text>
        ) : (
          monthReceipts.slice(0, 5).map((r) => (
            <View key={r.id} style={styles.recentRow}>
              <View style={styles.recentLeft}>
                <Text style={styles.recentMerchant}>{r.merchantName}</Text>
                <Text style={styles.recentDate}>{formatDate(r.date)}</Text>
              </View>
              <View style={styles.recentRight}>
                <Text style={styles.recentAmount}>{formatCurrency(r.totalAmount)}</Text>
                {r.taxClaimable && (
                  <View style={styles.taxDot}>
                    <Text style={styles.taxDotText}>Tax</Text>
                  </View>
                )}
              </View>
            </View>
          ))
        )}
      </View>

      {/* 6-month trend */}
      {monthlyStats.filter((s) => s.totalSpending > 0).length > 1 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6-Month Trend</Text>
          <View style={styles.trendChart}>
            {[...monthlyStats].reverse().map((s) => {
              const maxSpend = Math.max(...monthlyStats.map((x) => x.totalSpending), 1);
              const height = Math.max(8, (s.totalSpending / maxSpend) * 80);
              const isSelected = s.month === selectedMonth;
              return (
                <TouchableOpacity
                  key={s.month}
                  style={styles.trendBar}
                  onPress={() => setSelectedMonth(s.month)}
                >
                  <Text style={styles.trendBarAmount}>
                    {s.totalSpending > 0 ? `$${(s.totalSpending / 1000).toFixed(1)}k` : ''}
                  </Text>
                  <View
                    style={[
                      styles.trendBarFill,
                      { height, backgroundColor: isSelected ? '#6C63FF' : '#D6D3FF' },
                    ]}
                  />
                  <Text style={[styles.trendBarLabel, isSelected && { color: '#6C63FF', fontWeight: '700' }]}>
                    {s.month.split('-')[1]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  content: { paddingBottom: 40 },
  header: {
    backgroundColor: '#6C63FF',
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  headerSub: { fontSize: 13, color: '#D6D3FF', marginTop: 4 },
  monthPickerContainer: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingVertical: 4,
  },
  cardsRow: { flexDirection: 'row', padding: 16, gap: 12 },
  cardsCol: { flex: 1, gap: 12 },
  summaryCard: {
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  primaryCard: { flex: 1, backgroundColor: '#6C63FF' },
  taxCard: { backgroundColor: '#FFFFFF', flex: 1 },
  countCard: { backgroundColor: '#FFFFFF', flex: 1 },
  cardLabel: { fontSize: 12, color: '#D6D3FF', marginTop: 6, marginBottom: 4 },
  cardAmount: { fontSize: 22, fontWeight: '800', color: '#FFFFFF' },
  trendRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 4 },
  trendText: { fontSize: 11 },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#2D3436', marginBottom: 14 },
  noData: { color: '#B2BEC3', fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  categoryRow: { marginBottom: 14 },
  categoryLabelRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  catIcon: { fontSize: 16, marginRight: 8 },
  catName: { flex: 1, fontSize: 14, color: '#2D3436', fontWeight: '500' },
  catAmount: { fontSize: 14, fontWeight: '700', color: '#2D3436' },
  barBg: { height: 8, backgroundColor: '#F0F0F0', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  barPct: { fontSize: 11, color: '#B2BEC3', marginTop: 3, textAlign: 'right' },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  recentLeft: { flex: 1 },
  recentMerchant: { fontSize: 14, fontWeight: '600', color: '#2D3436' },
  recentDate: { fontSize: 12, color: '#636E72', marginTop: 2 },
  recentRight: { alignItems: 'flex-end' },
  recentAmount: { fontSize: 14, fontWeight: '700', color: '#6C63FF' },
  taxDot: {
    backgroundColor: '#00B89420',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    marginTop: 4,
  },
  taxDotText: { fontSize: 10, color: '#00B894', fontWeight: '600' },
  trendChart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 120 },
  trendBar: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  trendBarAmount: { fontSize: 9, color: '#636E72', marginBottom: 4 },
  trendBarFill: { width: 28, borderRadius: 6, marginBottom: 6 },
  trendBarLabel: { fontSize: 12, color: '#636E72' },
});
