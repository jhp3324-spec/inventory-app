import React, { useState, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getAllItems, deleteItem } from '../utils/database';
import { exportToExcel, exportToPDF } from '../utils/exportService';

export default function HomeScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllItems(search);
      setItems(data);
    } catch (e) {
      Alert.alert('오류', '목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useFocusEffect(useCallback(() => { loadItems(); }, [loadItems]));

  const handleDelete = (id, name) => {
    Alert.alert('삭제 확인', `"${name}"을(를) 삭제하시겠습니까?`, [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제', style: 'destructive',
        onPress: async () => {
          await deleteItem(id);
          loadItems();
        },
      },
    ]);
  };

  const handleExport = async (type) => {
    if (items.length === 0) {
      Alert.alert('알림', '내보낼 항목이 없습니다.');
      return;
    }
    setExporting(true);
    try {
      if (type === 'excel') await exportToExcel(items);
      else await exportToPDF(items);
    } catch (e) {
      Alert.alert('오류', '내보내기에 실패했습니다.');
    } finally {
      setExporting(false);
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('Detail', { itemId: item.id })}
      onLongPress={() => handleDelete(item.id, item.item_name)}
    >
      <View style={styles.cardLeft}>
        <Text style={styles.itemName}>{item.item_name}</Text>
        <Text style={styles.itemSub}>
          {item.quantity ? `${item.quantity} ${item.unit || ''}` : '수량 미입력'}
          {item.notes ? `  |  ${item.notes.slice(0, 20)}` : ''}
        </Text>
        <Text style={styles.itemDate}>{item.created_at?.slice(0, 10)}</Text>
      </View>
      <Text style={styles.arrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍  품목명 검색..."
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={loadItems}
          returnKeyType="search"
        />
      </View>

      <View style={styles.exportRow}>
        <TouchableOpacity
          style={[styles.exportBtn, { backgroundColor: '#217346' }]}
          onPress={() => handleExport('excel')}
          disabled={exporting}
        >
          <Text style={styles.exportText}>📊 엑셀</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.exportBtn, { backgroundColor: '#e74c3c' }]}
          onPress={() => handleExport('pdf')}
          disabled={exporting}
        >
          <Text style={styles.exportText}>📄 PDF</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#4CAF50" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id.toString()}
          renderItem={renderItem}
          ListEmptyComponent={
            <Text style={styles.empty}>등록된 재고가 없습니다.{'\n'}+ 버튼으로 추가하세요!</Text>
          }
          contentContainerStyle={items.length === 0 && styles.emptyContainer}
        />
      )}

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('Scan')}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  searchRow: { padding: 12, backgroundColor: '#fff', elevation: 2 },
  searchInput: {
    backgroundColor: '#f0f0f0', borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 15,
  },
  exportRow: { flexDirection: 'row', padding: 8, gap: 8, backgroundColor: '#fff', paddingBottom: 12 },
  exportBtn: {
    flex: 1, borderRadius: 8, paddingVertical: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  exportText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  card: {
    backgroundColor: '#fff', marginHorizontal: 12, marginTop: 10,
    borderRadius: 10, padding: 14, flexDirection: 'row',
    alignItems: 'center', elevation: 2,
  },
  cardLeft: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: 'bold', color: '#222' },
  itemSub: { fontSize: 13, color: '#666', marginTop: 3 },
  itemDate: { fontSize: 11, color: '#aaa', marginTop: 4 },
  arrow: { fontSize: 22, color: '#ccc', marginLeft: 8 },
  empty: { textAlign: 'center', color: '#aaa', fontSize: 15, lineHeight: 26 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center' },
  fab: {
    position: 'absolute', right: 20, bottom: 24,
    width: 58, height: 58, borderRadius: 29,
    backgroundColor: '#4CAF50', alignItems: 'center',
    justifyContent: 'center', elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 30, lineHeight: 34 },
});
