import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, Receipt, Category, ALL_CATEGORIES } from '../types';
import { getReceipts, deleteReceipt } from '../services/storageService';
import ReceiptCard from '../components/ReceiptCard';
import { formatCurrency } from '../utils/helpers';

type Nav = StackNavigationProp<RootStackParamList, 'MainTabs'>;

interface Props {
  navigation: Nav;
}

const FILTER_ALL = 'All';
const FILTER_TAX = 'Tax Claimable';

export default function HomeScreen({ navigation }: Props) {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>(FILTER_ALL);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const data = await getReceipts();
    setReceipts(data);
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

  const handleDelete = async (id: string) => {
    await deleteReceipt(id);
    await load();
  };

  const filtered = receipts.filter((r) => {
    const matchSearch =
      search.length === 0 ||
      r.merchantName.toLowerCase().includes(search.toLowerCase()) ||
      r.category.toLowerCase().includes(search.toLowerCase());

    const matchFilter =
      activeFilter === FILTER_ALL
        ? true
        : activeFilter === FILTER_TAX
        ? r.taxClaimable
        : r.category === activeFilter;

    return matchSearch && matchFilter;
  });

  const totalThisMonth = (() => {
    const now = new Date();
    const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return receipts
      .filter((r) => r.date.startsWith(key))
      .reduce((s, r) => s + r.totalAmount, 0);
  })();

  const filters = [FILTER_ALL, FILTER_TAX, ...ALL_CATEGORIES];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6C63FF" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.appName}>Resit.io</Text>
          <Text style={styles.subtitle}>Receipt Tracker</Text>
        </View>
        <View style={styles.monthSummary}>
          <Text style={styles.monthLabel}>This Month</Text>
          <Text style={styles.monthAmount}>{formatCurrency(totalThisMonth)}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={18} color="#636E72" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search receipts..."
          placeholderTextColor="#B2BEC3"
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color="#B2BEC3" />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter chips */}
      <FlatList
        horizontal
        data={filters}
        keyExtractor={(f) => f}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersRow}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.chip, activeFilter === item && styles.chipActive]}
            onPress={() => setActiveFilter(item)}
          >
            <Text style={[styles.chipText, activeFilter === item && styles.chipTextActive]}>
              {item}
            </Text>
          </TouchableOpacity>
        )}
      />

      {/* Receipt list */}
      <FlatList
        data={filtered}
        keyExtractor={(r) => r.id}
        contentContainerStyle={filtered.length === 0 ? styles.emptyContainer : styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🧾</Text>
            <Text style={styles.emptyTitle}>No receipts yet</Text>
            <Text style={styles.emptyHint}>
              {search.length > 0
                ? 'Try a different search term'
                : 'Tap the + button to scan your first receipt'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <ReceiptCard
            receipt={item}
            onPress={() => navigation.navigate('ReceiptDetail', { receipt: item })}
            onDelete={() => handleDelete(item.id)}
          />
        )}
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Camera')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: {
    backgroundColor: '#6C63FF',
    paddingTop: 52,
    paddingBottom: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appName: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  subtitle: { fontSize: 13, color: '#D6D3FF', marginTop: 2 },
  monthSummary: { alignItems: 'flex-end' },
  monthLabel: { fontSize: 12, color: '#D6D3FF' },
  monthAmount: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#2D3436', padding: 0 },
  filtersRow: { paddingHorizontal: 12, paddingVertical: 12, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8ECF0',
  },
  chipActive: { backgroundColor: '#6C63FF', borderColor: '#6C63FF' },
  chipText: { fontSize: 13, color: '#636E72', fontWeight: '500' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  list: { paddingBottom: 100 },
  emptyContainer: { flex: 1 },
  empty: { alignItems: 'center', paddingTop: 80, paddingHorizontal: 40 },
  emptyEmoji: { fontSize: 56, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#2D3436', marginBottom: 8 },
  emptyHint: { fontSize: 14, color: '#636E72', textAlign: 'center', lineHeight: 22 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#6C63FF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
});
