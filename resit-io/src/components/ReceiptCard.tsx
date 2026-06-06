import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Receipt } from '../types';
import { formatCurrency, formatDate } from '../utils/helpers';
import CategoryBadge from './CategoryBadge';

interface Props {
  receipt: Receipt;
  onPress: () => void;
  onDelete: () => void;
}

export default function ReceiptCard({ receipt, onPress, onDelete }: Props) {
  const confirmDelete = () => {
    Alert.alert('Delete Receipt', `Remove "${receipt.merchantName}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.left}>
        <View style={styles.iconBox}>
          <Text style={styles.iconEmoji}>🧾</Text>
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.row}>
          <Text style={styles.merchant} numberOfLines={1}>
            {receipt.merchantName || 'Unknown Merchant'}
          </Text>
          <Text style={styles.amount}>{formatCurrency(receipt.totalAmount)}</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.date}>{formatDate(receipt.date)}</Text>
          {receipt.taxClaimable && (
            <View style={styles.taxBadge}>
              <Ionicons name="receipt-outline" size={10} color="#00B894" />
              <Text style={styles.taxText}> Tax Claimable</Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <CategoryBadge category={receipt.category} size="sm" />
          <Text style={styles.itemCount}>
            {receipt.items.length} item{receipt.items.length !== 1 ? 's' : ''}
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.deleteBtn} onPress={confirmDelete} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="trash-outline" size={18} color="#FF6584" />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  left: {
    marginRight: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F0EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconEmoji: {
    fontSize: 22,
  },
  body: {
    flex: 1,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  merchant: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2D3436',
    flex: 1,
    marginRight: 8,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
    color: '#6C63FF',
  },
  date: {
    fontSize: 12,
    color: '#636E72',
  },
  taxBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00B89420',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  taxText: {
    fontSize: 10,
    color: '#00B894',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  itemCount: {
    fontSize: 11,
    color: '#B2BEC3',
  },
  deleteBtn: {
    paddingLeft: 10,
    paddingVertical: 4,
  },
});
