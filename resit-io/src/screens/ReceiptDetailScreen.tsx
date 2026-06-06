import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Switch,
  Alert,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, Receipt, ReceiptItem, Category, ALL_CATEGORIES, CATEGORY_ICONS } from '../types';
import { saveReceipt, updateReceipt, deleteReceipt } from '../services/storageService';
import { generateId, formatCurrency, dominantCategory, calcTotal, formatDate } from '../utils/helpers';
import CategoryBadge from '../components/CategoryBadge';

type Nav = StackNavigationProp<RootStackParamList, 'ReceiptDetail'>;
type Route = RouteProp<RootStackParamList, 'ReceiptDetail'>;

interface Props {
  navigation: Nav;
  route: Route;
}

export default function ReceiptDetailScreen({ navigation, route }: Props) {
  const { receipt: existingReceipt, scannedData, imageUri } = route.params ?? {};
  const isNew = !existingReceipt;

  const [merchantName, setMerchantName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [items, setItems] = useState<ReceiptItem[]>([]);
  const [taxClaimable, setTaxClaimable] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  useEffect(() => {
    if (existingReceipt) {
      setMerchantName(existingReceipt.merchantName);
      setDate(existingReceipt.date);
      setItems(existingReceipt.items);
      setTaxClaimable(existingReceipt.taxClaimable);
      setNotes(existingReceipt.notes ?? '');
    } else if (scannedData) {
      setMerchantName(scannedData.merchantName ?? '');
      setDate(scannedData.date ?? new Date().toISOString().split('T')[0]);
      setItems(
        (scannedData.items ?? []).map((i) => ({
          ...i,
          id: i.id ?? generateId(),
        })) as ReceiptItem[],
      );
    }
  }, []);

  const total = calcTotal(items);

  const updateItemField = (id: string, field: keyof ReceiptItem, value: string | number | Category) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addItem = () => {
    const newItem: ReceiptItem = {
      id: generateId(),
      name: 'New Item',
      price: 0,
      quantity: 1,
      category: 'Other',
    };
    setItems((prev) => [...prev, newItem]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const openCategoryPicker = (itemId: string) => {
    setEditingItemId(itemId);
    setCategoryPickerVisible(true);
  };

  const selectCategory = (cat: Category) => {
    if (editingItemId) {
      updateItemField(editingItemId, 'category', cat);
    }
    setCategoryPickerVisible(false);
    setEditingItemId(null);
  };

  const handleSave = async () => {
    if (!merchantName.trim()) {
      Alert.alert('Required', 'Please enter a merchant name.');
      return;
    }
    setSaving(true);
    try {
      const receipt: Receipt = {
        id: existingReceipt?.id ?? generateId(),
        merchantName: merchantName.trim(),
        date,
        imageUri: imageUri ?? existingReceipt?.imageUri ?? '',
        items,
        totalAmount: total,
        taxClaimable,
        category: dominantCategory(items),
        notes: notes.trim() || undefined,
        createdAt: existingReceipt?.createdAt ?? new Date().toISOString(),
      };
      if (isNew) {
        await saveReceipt(receipt);
      } else {
        await updateReceipt(receipt);
      }
      navigation.popToTop();
    } catch (e: any) {
      Alert.alert('Error', e.message ?? 'Could not save receipt');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Receipt', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          if (existingReceipt) {
            await deleteReceipt(existingReceipt.id);
          }
          navigation.popToTop();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={26} color="#6C63FF" />
          </TouchableOpacity>
          <Text style={styles.title}>{isNew ? 'New Receipt' : 'Edit Receipt'}</Text>
          {!isNew && (
            <TouchableOpacity onPress={handleDelete} style={styles.deleteHeaderBtn}>
              <Ionicons name="trash-outline" size={22} color="#FF6584" />
            </TouchableOpacity>
          )}
          {isNew && <View style={{ width: 40 }} />}
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {/* Receipt image */}
          {(imageUri || existingReceipt?.imageUri) ? (
            <Image
              source={{ uri: imageUri || existingReceipt?.imageUri }}
              style={styles.receiptImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.noImageBox}>
              <Text style={styles.noImageEmoji}>🧾</Text>
              <Text style={styles.noImageText}>No photo attached</Text>
            </View>
          )}

          {/* Merchant & Date */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Merchant Name</Text>
            <TextInput
              style={styles.input}
              value={merchantName}
              onChangeText={setMerchantName}
              placeholder="e.g. Whole Foods Market"
              placeholderTextColor="#B2BEC3"
            />

            <Text style={[styles.sectionLabel, { marginTop: 14 }]}>Date</Text>
            <TextInput
              style={styles.input}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#B2BEC3"
              keyboardType="numeric"
            />
          </View>

          {/* Tax claimable toggle */}
          <View style={styles.taxRow}>
            <View style={styles.taxLeft}>
              <Ionicons name="receipt-outline" size={22} color="#00B894" />
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.taxTitle}>Tax Claimable</Text>
                <Text style={styles.taxHint}>Mark this receipt for tax deductions</Text>
              </View>
            </View>
            <Switch
              value={taxClaimable}
              onValueChange={setTaxClaimable}
              trackColor={{ false: '#E8ECF0', true: '#00B89460' }}
              thumbColor={taxClaimable ? '#00B894' : '#FFFFFF'}
            />
          </View>

          {/* Items */}
          <View style={styles.section}>
            <View style={styles.itemsHeader}>
              <Text style={styles.sectionTitle}>Items</Text>
              <TouchableOpacity style={styles.addItemBtn} onPress={addItem}>
                <Ionicons name="add" size={18} color="#6C63FF" />
                <Text style={styles.addItemText}>Add Item</Text>
              </TouchableOpacity>
            </View>

            {items.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                <View style={styles.itemRow}>
                  <TextInput
                    style={[styles.input, styles.itemNameInput]}
                    value={item.name}
                    onChangeText={(v) => updateItemField(item.id, 'name', v)}
                    placeholder="Item name"
                    placeholderTextColor="#B2BEC3"
                  />
                  <TextInput
                    style={[styles.input, styles.itemPriceInput]}
                    value={item.price === 0 ? '' : String(item.price)}
                    onChangeText={(v) => updateItemField(item.id, 'price', parseFloat(v) || 0)}
                    placeholder="0.00"
                    placeholderTextColor="#B2BEC3"
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.itemFooterRow}>
                  <TouchableOpacity
                    style={styles.categoryPickerBtn}
                    onPress={() => openCategoryPicker(item.id)}
                  >
                    <CategoryBadge category={item.category} size="sm" />
                    <Ionicons name="chevron-down" size={14} color="#636E72" style={{ marginLeft: 4 }} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => removeItem(item.id)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle-outline" size={20} color="#FF6584" />
                  </TouchableOpacity>
                </View>
              </View>
            ))}

            {items.length === 0 && (
              <Text style={styles.noItems}>No items yet. Add items manually or rescan.</Text>
            )}
          </View>

          {/* Notes */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Notes (optional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Any notes about this receipt..."
              placeholderTextColor="#B2BEC3"
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Total */}
          <View style={styles.totalBox}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalAmount}>{formatCurrency(total)}</Text>
          </View>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name="checkmark-circle" size={22} color="#FFFFFF" style={{ marginRight: 8 }} />
            <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Receipt'}</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Category picker modal */}
        <Modal
          visible={categoryPickerVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setCategoryPickerVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setCategoryPickerVisible(false)}
          >
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>Select Category</Text>
              <FlatList
                data={ALL_CATEGORIES}
                keyExtractor={(c) => c}
                renderItem={({ item: cat }) => (
                  <TouchableOpacity style={styles.categoryOption} onPress={() => selectCategory(cat)}>
                    <Text style={styles.categoryOptionIcon}>{CATEGORY_ICONS[cat]}</Text>
                    <Text style={styles.categoryOptionText}>{cat}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  deleteHeaderBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: '#2D3436' },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  receiptImage: { width: '100%', height: 200, backgroundColor: '#E8ECF0' },
  noImageBox: {
    height: 120,
    backgroundColor: '#F0EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noImageEmoji: { fontSize: 40 },
  noImageText: { fontSize: 14, color: '#6C63FF', marginTop: 8 },
  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  sectionLabel: { fontSize: 13, color: '#636E72', fontWeight: '600', marginBottom: 6 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#2D3436' },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#2D3436',
  },
  taxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  taxLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  taxTitle: { fontSize: 15, fontWeight: '700', color: '#2D3436' },
  taxHint: { fontSize: 12, color: '#636E72', marginTop: 2 },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0EEFF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  addItemText: { fontSize: 13, color: '#6C63FF', fontWeight: '600', marginLeft: 4 },
  itemCard: {
    borderWidth: 1,
    borderColor: '#E8ECF0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  itemRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  itemNameInput: { flex: 1 },
  itemPriceInput: { width: 80 },
  itemFooterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  categoryPickerBtn: { flexDirection: 'row', alignItems: 'center' },
  noItems: { color: '#B2BEC3', fontSize: 14, textAlign: 'center', paddingVertical: 12 },
  notesInput: { height: 80, textAlignVertical: 'top' },
  totalBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#6C63FF',
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 16,
    marginTop: 14,
  },
  totalLabel: { fontSize: 16, fontWeight: '600', color: '#D6D3FF' },
  totalAmount: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  saveBtn: {
    backgroundColor: '#6C63FF',
    borderRadius: 14,
    paddingVertical: 15,
    marginHorizontal: 16,
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000050',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 16,
    maxHeight: '70%',
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#2D3436', marginBottom: 16, textAlign: 'center' },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  categoryOptionIcon: { fontSize: 22, marginRight: 14 },
  categoryOptionText: { fontSize: 16, color: '#2D3436', fontWeight: '500' },
});
