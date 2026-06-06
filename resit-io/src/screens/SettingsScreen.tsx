import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { saveApiKey, getApiKey, clearApiKey } from '../services/storageService';

export default function SettingsScreen() {
  const [apiKey, setApiKey] = useState('');
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getApiKey().then((k) => {
      setSavedKey(k);
      if (k) setApiKey(k);
    });
  }, []);

  const handleSave = async () => {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      Alert.alert('Invalid Key', 'Please paste your Gemini API key.');
      return;
    }
    setSaving(true);
    try {
      await saveApiKey(trimmed);
      setSavedKey(trimmed);
      Alert.alert('Saved!', 'Your Gemini API key has been saved.');
    } finally {
      setSaving(false);
    }
  };

  const handleClear = () => {
    Alert.alert('Remove API Key', 'This will disable AI features until you add a new key.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await clearApiKey();
          setSavedKey(null);
          setApiKey('');
        },
      },
    ]);
  };

  const maskedKey = savedKey
    ? savedKey.slice(0, 6) + '••••••••••••' + savedKey.slice(-4)
    : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
        <Text style={styles.headerSub}>Configure your Resit.io preferences</Text>
      </View>

      {/* API Key section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="key-outline" size={20} color="#6C63FF" />
          <Text style={styles.sectionTitle}>Gemini API Key</Text>
        </View>
        <Text style={styles.sectionDesc}>
          Required for AI receipt scanning and spending advice. Get a free key from Google AI Studio.
        </Text>

        {savedKey && (
          <View style={styles.savedKeyBox}>
            <Ionicons name="checkmark-circle" size={16} color="#00B894" />
            <Text style={styles.savedKeyText}>
              Active: {showKey ? savedKey : maskedKey}
            </Text>
            <TouchableOpacity onPress={() => setShowKey((v) => !v)}>
              <Ionicons name={showKey ? 'eye-off' : 'eye'} size={16} color="#636E72" />
            </TouchableOpacity>
          </View>
        )}

        <Text style={styles.inputLabel}>
          {savedKey ? 'Update API Key' : 'Enter API Key'}
        </Text>
        <TextInput
          style={styles.input}
          value={apiKey}
          onChangeText={setApiKey}
          placeholder="AIza..."
          placeholderTextColor="#B2BEC3"
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!showKey}
        />

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Ionicons name="save-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.saveBtnText}>{saving ? 'Saving...' : 'Save Key'}</Text>
          </TouchableOpacity>

          {savedKey && (
            <TouchableOpacity style={styles.clearBtn} onPress={handleClear}>
              <Text style={styles.clearBtnText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={styles.linkBtn}
          onPress={() => Linking.openURL('https://aistudio.google.com/app/apikey')}
        >
          <Ionicons name="open-outline" size={15} color="#6C63FF" />
          <Text style={styles.linkBtnText}>Get free API key at aistudio.google.com</Text>
        </TouchableOpacity>
      </View>

      {/* How to get key */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="help-circle-outline" size={20} color="#6C63FF" />
          <Text style={styles.sectionTitle}>How to Get a Free API Key</Text>
        </View>
        {HOW_TO_STEPS.map((step, i) => (
          <View key={i} style={styles.step}>
            <View style={styles.stepNum}>
              <Text style={styles.stepNumText}>{i + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
        <View style={styles.freeNote}>
          <Ionicons name="gift-outline" size={16} color="#6C63FF" />
          <Text style={styles.freeNoteText}>
            Gemini 1.5 Flash is free with 15 requests/minute and 1,500 requests/day — more than enough for personal use.
          </Text>
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="information-circle-outline" size={20} color="#6C63FF" />
          <Text style={styles.sectionTitle}>About Resit.io</Text>
        </View>
        <Text style={styles.aboutText}>
          Resit.io is a smart receipt tracker that uses AI to automatically scan, categorize, and analyze your spending.
        </Text>
        <View style={styles.versionRow}>
          <Text style={styles.versionLabel}>Version</Text>
          <Text style={styles.versionValue}>1.0.0</Text>
        </View>
        <View style={styles.versionRow}>
          <Text style={styles.versionLabel}>AI Model</Text>
          <Text style={styles.versionValue}>Google Gemini 1.5 Flash</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const HOW_TO_STEPS = [
  'Go to aistudio.google.com and sign in with your Google account',
  'Click "Get API key" in the left sidebar',
  'Click "Create API key" and choose a project',
  'Copy the generated key and paste it above',
];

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
  section: {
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
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#2D3436' },
  sectionDesc: { fontSize: 14, color: '#636E72', lineHeight: 22, marginBottom: 14 },
  savedKeyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FFF8',
    borderRadius: 10,
    padding: 10,
    gap: 8,
    marginBottom: 14,
  },
  savedKeyText: { flex: 1, fontSize: 13, color: '#00B894', fontFamily: 'monospace' },
  inputLabel: { fontSize: 13, color: '#636E72', fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E8ECF0',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#2D3436',
    fontFamily: 'monospace',
  },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  saveBtn: {
    flex: 1,
    backgroundColor: '#6C63FF',
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  clearBtn: {
    backgroundColor: '#FFF5F7',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FF658440',
  },
  clearBtnText: { color: '#FF6584', fontSize: 14, fontWeight: '600' },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 4,
  },
  linkBtnText: { color: '#6C63FF', fontSize: 13, fontWeight: '500' },
  step: { flexDirection: 'row', gap: 12, marginBottom: 12, alignItems: 'flex-start' },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#6C63FF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  stepNumText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  stepText: { flex: 1, fontSize: 14, color: '#636E72', lineHeight: 22 },
  freeNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0EEFF',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginTop: 4,
  },
  freeNoteText: { flex: 1, fontSize: 13, color: '#6C63FF', lineHeight: 20 },
  aboutText: { fontSize: 14, color: '#636E72', lineHeight: 22, marginBottom: 14 },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  versionLabel: { fontSize: 14, color: '#636E72' },
  versionValue: { fontSize: 14, color: '#2D3436', fontWeight: '600' },
});
