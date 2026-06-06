import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../types';
import { scanReceipt } from '../services/geminiService';

type Nav = StackNavigationProp<RootStackParamList, 'Camera'>;

interface Props {
  navigation: Nav;
}

export default function CameraScreen({ navigation }: Props) {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera access is required to scan receipts.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setBase64(result.assets[0].base64 ?? null);
      setScanError(null);
    }
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Photo library access is required to import receipts.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setBase64(result.assets[0].base64 ?? null);
      setScanError(null);
    }
  };

  const handleScan = async () => {
    if (!base64) return;
    setScanning(true);
    setScanError(null);
    try {
      const data = await scanReceipt(base64);
      navigation.navigate('ReceiptDetail', {
        scannedData: {
          merchantName: data.merchantName,
          date: data.date,
          items: data.items.map((item, idx) => ({
            id: `item-${Date.now()}-${idx}`,
            name: item.name,
            price: item.price,
            quantity: item.quantity,
            category: item.category,
          })),
          totalAmount: data.totalAmount,
        },
        imageUri: imageUri ?? undefined,
      });
    } catch (err: any) {
      if (err.message === 'NO_API_KEY' || err.message === 'INVALID_API_KEY') {
        setScanError('Please add your Gemini API key in Settings before scanning.');
      } else {
        setScanError(`Scan failed: ${err.message || 'Unknown error'}`);
      }
    } finally {
      setScanning(false);
    }
  };

  const reset = () => {
    setImageUri(null);
    setBase64(null);
    setScanError(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={26} color="#6C63FF" />
        </TouchableOpacity>
        <Text style={styles.title}>Scan Receipt</Text>
        <View style={{ width: 40 }} />
      </View>

      {!imageUri ? (
        <View style={styles.pickArea}>
          <View style={styles.illustration}>
            <Text style={styles.illustrationEmoji}>📸</Text>
          </View>
          <Text style={styles.pickTitle}>Add a receipt photo</Text>
          <Text style={styles.pickHint}>Take a clear, well-lit photo of the full receipt</Text>

          <TouchableOpacity style={styles.primaryBtn} onPress={takePhoto}>
            <Ionicons name="camera" size={22} color="#FFFFFF" style={styles.btnIcon} />
            <Text style={styles.primaryBtnText}>Take Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={pickFromGallery}>
            <Ionicons name="images" size={22} color="#6C63FF" style={styles.btnIcon} />
            <Text style={styles.secondaryBtnText}>Choose from Gallery</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.previewArea}>
          <Image source={{ uri: imageUri }} style={styles.preview} resizeMode="contain" />

          {scanError && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle-outline" size={18} color="#FF6584" />
              <Text style={styles.errorText}>{scanError}</Text>
            </View>
          )}

          {scanning ? (
            <View style={styles.scanningBox}>
              <ActivityIndicator size="large" color="#6C63FF" />
              <Text style={styles.scanningText}>Scanning receipt with AI...</Text>
              <Text style={styles.scanningHint}>Extracting items, prices & categories</Text>
            </View>
          ) : (
            <>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleScan}>
                <Ionicons name="sparkles" size={22} color="#FFFFFF" style={styles.btnIcon} />
                <Text style={styles.primaryBtnText}>Scan with AI</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.secondaryBtn} onPress={reset}>
                <Ionicons name="refresh" size={20} color="#6C63FF" style={styles.btnIcon} />
                <Text style={styles.secondaryBtnText}>Choose Different Photo</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  content: { flexGrow: 1 },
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
  title: { fontSize: 18, fontWeight: '700', color: '#2D3436' },
  pickArea: { flex: 1, alignItems: 'center', paddingHorizontal: 32, paddingTop: 40 },
  illustration: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F0EEFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  illustrationEmoji: { fontSize: 52 },
  pickTitle: { fontSize: 22, fontWeight: '700', color: '#2D3436', marginBottom: 10 },
  pickHint: { fontSize: 14, color: '#636E72', textAlign: 'center', marginBottom: 40, lineHeight: 22 },
  previewArea: { padding: 16 },
  preview: {
    width: '100%',
    height: 340,
    borderRadius: 16,
    backgroundColor: '#E8ECF0',
    marginBottom: 20,
  },
  scanningBox: { alignItems: 'center', paddingVertical: 24, gap: 12 },
  scanningText: { fontSize: 17, fontWeight: '700', color: '#2D3436' },
  scanningHint: { fontSize: 13, color: '#636E72' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF5F7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    gap: 8,
  },
  errorText: { flex: 1, color: '#FF6584', fontSize: 14, lineHeight: 20 },
  primaryBtn: {
    backgroundColor: '#6C63FF',
    borderRadius: 14,
    paddingVertical: 15,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginBottom: 12,
    shadowColor: '#6C63FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondaryBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#6C63FF',
  },
  secondaryBtnText: { color: '#6C63FF', fontSize: 16, fontWeight: '600' },
  btnIcon: { marginRight: 8 },
});
