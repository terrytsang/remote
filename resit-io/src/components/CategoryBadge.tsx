import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Category, CATEGORY_COLORS, CATEGORY_ICONS } from '../types';

interface Props {
  category: Category;
  size?: 'sm' | 'md';
}

export default function CategoryBadge({ category, size = 'md' }: Props) {
  const color = CATEGORY_COLORS[category] ?? '#B2B2B2';
  const icon = CATEGORY_ICONS[category] ?? '📦';
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: color + '33', borderColor: color },
        isSmall && styles.badgeSm,
      ]}
    >
      <Text style={[styles.icon, isSmall && styles.iconSm]}>{icon}</Text>
      <Text
        style={[styles.label, { color }, isSmall && styles.labelSm]}
        numberOfLines={1}
      >
        {category}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  badgeSm: {
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  icon: {
    fontSize: 13,
    marginRight: 4,
  },
  iconSm: {
    fontSize: 10,
    marginRight: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  labelSm: {
    fontSize: 10,
  },
});
