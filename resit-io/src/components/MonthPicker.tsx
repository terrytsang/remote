import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addMonths, formatMonth, currentMonthKey } from '../utils/helpers';

interface Props {
  value: string; // YYYY-MM
  onChange: (month: string) => void;
}

export default function MonthPicker({ value, onChange }: Props) {
  const isCurrentMonth = value === currentMonthKey();

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.arrow}
        onPress={() => onChange(addMonths(value, -1))}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="chevron-back" size={22} color="#6C63FF" />
      </TouchableOpacity>

      <Text style={styles.label}>{formatMonth(value)}</Text>

      <TouchableOpacity
        style={[styles.arrow, isCurrentMonth && styles.arrowDisabled]}
        onPress={() => {
          if (!isCurrentMonth) onChange(addMonths(value, 1));
        }}
        disabled={isCurrentMonth}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons
          name="chevron-forward"
          size={22}
          color={isCurrentMonth ? '#CBD5E0' : '#6C63FF'}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  arrow: {
    padding: 6,
  },
  arrowDisabled: {
    opacity: 0.5,
  },
  label: {
    fontSize: 17,
    fontWeight: '700',
    color: '#2D3436',
    marginHorizontal: 16,
    minWidth: 160,
    textAlign: 'center',
  },
});
