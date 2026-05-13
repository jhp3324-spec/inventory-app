import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Image, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { performOCR, parseInventoryFromText } from '../utils/ocrService';
import { insertItem } from '../utils/database';

export default function ScanScreen({ navigation }) {
  const [photoUri, setPhotoUri] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [rawText, setRawText] = useState('');
  const [form, setForm] = useState({ item_name: '', quantity: '', unit: '', notes: '' });
  const [step, setStep] = useState('capture'); // 'capture' | 'review' | 'saving'

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '카메라 권한이 필요합니다.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      base64: false,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setPhotoUri(uri);
      await processOCR(uri);
    }
  };

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('권한 필요', '갤러리 접근 권한이 필요합니다.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
    });
    if (!result.canceled) {
      const uri = result.assets[0].uri;
      setPhotoUri(uri);
      await processOCR(uri);
    }
  };

  const processOCR = async (uri) => {
    setScanning(true);
    setStep('review');
    try {
      const text = await performOCR(uri);
      setRawText(text);
      const parsed = parseInventoryFromText(text);
      setForm({
        item_name: parsed.item_name || '',
        quantity: parsed.quantity || '',
        unit: parsed.unit || '',
        notes: '',
      });
    } catch (e) {
      Alert.alert('OCR 오류', e.message || '텍스트 인식에 실패했습니다. 직접 입력해주세요.');
      setForm({ item_name: '', quantity: '', unit: '', notes: '' });
    } finally {
      setScanning(false);
    }
  };

  const handleSave = async () => {
    if (!form.item_name.trim()) {
      Alert.alert('필수 입력', '품목명을 입력해주세요.');
      return;
    }
    setStep('saving');
    try {
      await insertItem({ ...form, raw_text: rawText, photo_uri: photoUri });
      Alert.alert('저장 완료', '재고가 등록되었습니다.', [
        { text: '확인', onPress: () => navigation.goBack() },
      ]);
    } catch (e) {
      Alert.alert('오류', '저장에 실패했습니다.');
      setStep('review');
    }
  };

  const reset = () => {
    setPhotoUri(null);
    setRawText('');
    setForm({ item_name: '', quantity: '', unit: '', notes: '' });
    setStep('capture');
  };

  if (step === 'capture') {
    return (
      <View style={styles.captureContainer}>
        <Text style={styles.captureTitle}>사진으로 재고 추가</Text>
        <Text style={styles.captureSubtitle}>상품 라벨이나 재고 목록을 촬영하세요</Text>
        <TouchableOpacity style={styles.cameraBtn} onPress={takePhoto}>
          <Text style={styles.cameraBtnIcon}>📷</Text>
          <Text style={styles.cameraBtnText}>카메라로 촬영</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.cameraBtn, styles.galleryBtn]} onPress={pickFromGallery}>
          <Text style={styles.cameraBtnIcon}>🖼️</Text>
          <Text style={styles.cameraBtnText}>갤러리에서 선택</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
        {photoUri && (
          <View style={styles.photoContainer}>
            <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="contain" />
            <TouchableOpacity style={styles.retakeBtn} onPress={reset}>
              <Text style={styles.retakeBtnText}>다시 찍기</Text>
            </TouchableOpacity>
          </View>
        )}

        {scanning ? (
          <View style={styles.scanningBox}>
            <ActivityIndicator size="large" color="#4CAF50" />
            <Text style={styles.scanningText}>텍스트 인식 중...</Text>
          </View>
        ) : (
          <>
            {rawText ? (
              <View style={styles.ocrBox}>
                <Text style={styles.ocrLabel}>인식된 텍스트</Text>
                <Text style={styles.ocrText}>{rawText}</Text>
              </View>
            ) : null}

            <View style={styles.form}>
              <Text style={styles.formTitle}>재고 정보 입력</Text>

              <Text style={styles.label}>품목명 *</Text>
              <TextInput
                style={styles.input}
                value={form.item_name}
                onChangeText={v => setForm(p => ({ ...p, item_name: v }))}
                placeholder="예: 사과, A4용지, 우유"
              />

              <View style={styles.row}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.label}>수량</Text>
                  <TextInput
                    style={styles.input}
                    value={form.quantity}
                    onChangeText={v => setForm(p => ({ ...p, quantity: v }))}
                    keyboardType="numeric"
                    placeholder="예: 10"
                  />
                </View>
                <View style={{ width: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>단위</Text>
                  <TextInput
                    style={styles.input}
                    value={form.unit}
                    onChangeText={v => setForm(p => ({ ...p, unit: v }))}
                    placeholder="개, kg..."
                  />
                </View>
              </View>

              <Text style={styles.label}>메모</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.notes}
                onChangeText={v => setForm(p => ({ ...p, notes: v }))}
                multiline
                numberOfLines={3}
                placeholder="추가 정보를 입력하세요"
              />

              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={step === 'saving'}
              >
                {step === 'saving' ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>💾  저장하기</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  captureContainer: {
    flex: 1, backgroundColor: '#f5f5f5',
    alignItems: 'center', justifyContent: 'center', padding: 30,
  },
  captureTitle: { fontSize: 22, fontWeight: 'bold', color: '#222', marginBottom: 8 },
  captureSubtitle: { fontSize: 14, color: '#888', marginBottom: 40, textAlign: 'center' },
  cameraBtn: {
    width: '100%', backgroundColor: '#4CAF50', borderRadius: 14,
    paddingVertical: 20, alignItems: 'center', marginBottom: 16, elevation: 3,
  },
  galleryBtn: { backgroundColor: '#2196F3' },
  cameraBtnIcon: { fontSize: 36, marginBottom: 6 },
  cameraBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  photoContainer: { backgroundColor: '#000', position: 'relative' },
  photo: { width: '100%', height: 220 },
  retakeBtn: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  retakeBtnText: { color: '#fff', fontSize: 12 },
  scanningBox: { padding: 30, alignItems: 'center' },
  scanningText: { marginTop: 12, color: '#666', fontSize: 15 },
  ocrBox: {
    margin: 12, backgroundColor: '#fff', borderRadius: 10,
    padding: 14, elevation: 1,
  },
  ocrLabel: { fontSize: 12, color: '#888', marginBottom: 6 },
  ocrText: { fontSize: 13, color: '#444', lineHeight: 20 },
  form: { margin: 12, backgroundColor: '#fff', borderRadius: 10, padding: 16, elevation: 1 },
  formTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 14 },
  label: { fontSize: 13, color: '#666', marginBottom: 4, marginTop: 10 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, backgroundColor: '#fafafa',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row' },
  saveBtn: {
    backgroundColor: '#4CAF50', borderRadius: 10, paddingVertical: 14,
    alignItems: 'center', marginTop: 20, elevation: 2,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
