import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, Image, ScrollView, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { getItemById, updateItem, deleteItem } from '../utils/database';

export default function DetailScreen({ route, navigation }) {
  const { itemId } = route.params;
  const [item, setItem] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadItem();
  }, []);

  const loadItem = async () => {
    const data = await getItemById(itemId);
    setItem(data);
    setForm({
      item_name: data.item_name,
      quantity: data.quantity || '',
      unit: data.unit || '',
      notes: data.notes || '',
    });
  };

  const handleSave = async () => {
    if (!form.item_name.trim()) {
      Alert.alert('필수 입력', '품목명을 입력해주세요.');
      return;
    }
    setSaving(true);
    try {
      await updateItem(itemId, form);
      setEditing(false);
      loadItem();
    } catch (e) {
      Alert.alert('오류', '저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('삭제 확인', '이 항목을 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제', style: 'destructive',
        onPress: async () => {
          await deleteItem(itemId);
          navigation.goBack();
        },
      },
    ]);
  };

  if (!item) return <ActivityIndicator style={{ flex: 1 }} color="#4CAF50" />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 30 }}>
        {item.photo_uri ? (
          <Image source={{ uri: item.photo_uri }} style={styles.photo} resizeMode="contain" />
        ) : (
          <View style={styles.noPhoto}>
            <Text style={styles.noPhotoText}>📷 사진 없음</Text>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>재고 정보</Text>
            <View style={styles.headerActions}>
              {!editing && (
                <TouchableOpacity onPress={() => setEditing(true)} style={styles.editBtn}>
                  <Text style={styles.editBtnText}>✏️ 수정</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
                <Text style={styles.deleteBtnText}>🗑️ 삭제</Text>
              </TouchableOpacity>
            </View>
          </View>

          {editing ? (
            <>
              <Text style={styles.label}>품목명 *</Text>
              <TextInput
                style={styles.input}
                value={form.item_name}
                onChangeText={v => setForm(p => ({ ...p, item_name: v }))}
              />
              <View style={styles.row}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.label}>수량</Text>
                  <TextInput
                    style={styles.input}
                    value={form.quantity}
                    onChangeText={v => setForm(p => ({ ...p, quantity: v }))}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ width: 10 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>단위</Text>
                  <TextInput
                    style={styles.input}
                    value={form.unit}
                    onChangeText={v => setForm(p => ({ ...p, unit: v }))}
                  />
                </View>
              </View>
              <Text style={styles.label}>메모</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={form.notes}
                onChangeText={v => setForm(p => ({ ...p, notes: v }))}
                multiline
              />
              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.cancelBtn}
                  onPress={() => setEditing(false)}
                >
                  <Text style={styles.cancelBtnText}>취소</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>저장</Text>}
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <InfoRow label="품목명" value={item.item_name} />
              <InfoRow label="수량" value={item.quantity ? `${item.quantity} ${item.unit || ''}` : '-'} />
              <InfoRow label="메모" value={item.notes || '-'} />
              <InfoRow label="등록일" value={item.created_at?.slice(0, 19)} />
            </>
          )}
        </View>

        {item.raw_text ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>OCR 원본 텍스트</Text>
            <Text style={styles.rawText}>{item.raw_text}</Text>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  photo: { width: '100%', height: 250, backgroundColor: '#000' },
  noPhoto: {
    height: 120, backgroundColor: '#e8e8e8',
    alignItems: 'center', justifyContent: 'center',
  },
  noPhotoText: { color: '#aaa', fontSize: 15 },
  card: {
    margin: 12, backgroundColor: '#fff',
    borderRadius: 12, padding: 16, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  headerActions: { flexDirection: 'row', gap: 8 },
  editBtn: { backgroundColor: '#2196F3', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  editBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  deleteBtn: { backgroundColor: '#e74c3c', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5 },
  deleteBtnText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  infoRow: { flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  infoLabel: { width: 70, color: '#888', fontSize: 14 },
  infoValue: { flex: 1, color: '#222', fontSize: 14 },
  label: { fontSize: 13, color: '#666', marginBottom: 4, marginTop: 10 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, backgroundColor: '#fafafa',
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  row: { flexDirection: 'row' },
  editActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  cancelBtn: {
    flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
    paddingVertical: 12, alignItems: 'center',
  },
  cancelBtnText: { color: '#666', fontWeight: 'bold' },
  saveBtn: {
    flex: 1, backgroundColor: '#4CAF50', borderRadius: 8,
    paddingVertical: 12, alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
  rawText: { fontSize: 13, color: '#666', lineHeight: 20, marginTop: 8 },
});
