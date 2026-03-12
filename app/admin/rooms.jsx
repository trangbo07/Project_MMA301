import React, { useEffect, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Image, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import supabase from '../../config/supabaseClient';

export default function ManageRoomsScreen() {
  const router = useRouter();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rooms')
        .select('id, title, address, price, status, area, banner')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRooms(data || []);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const handleDelete = (roomId) => {
    Alert.alert('Xóa phòng', 'Bạn có chắc muốn xóa phòng này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa', style: 'destructive',
        onPress: async () => {
          await supabase.from('rooms').delete().eq('id', roomId);
          fetchRooms();
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Image source={{ uri: item.banner || 'https://via.placeholder.com/100' }} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.cardPrice}>
          {(Number(item.price) / 1000000).toFixed(1)} triệu/tháng
        </Text>
        <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.statusTag, item.status === 'available' ? styles.statusAvailable : styles.statusRented]}
          >
            <Text style={styles.statusText}>
              {item.status === 'available' ? 'Còn trống' : 'Đã thuê'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => handleDelete(item.id)}>
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Quản lý phòng</Text>
        <Text style={styles.totalText}>{rooms.length} phòng</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={rooms}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.lg }}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="home-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyText}>Chưa có phòng nào</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { flex: 1, fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.text, marginLeft: SPACING.md },
  totalText: { fontSize: FONTS.sizes.sm, color: COLORS.gray500 },
  card: {
    flexDirection: 'row', backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg, ...SHADOWS.small, overflow: 'hidden',
  },
  cardImage: { width: 90, height: 90, backgroundColor: COLORS.gray200 },
  cardContent: { flex: 1, padding: SPACING.md },
  cardTitle: { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.text },
  cardPrice: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.secondary, marginTop: 2 },
  cardAddress: { fontSize: FONTS.sizes.xs, color: COLORS.gray500, marginTop: 2 },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.sm },
  statusTag: { borderRadius: RADIUS.full, paddingHorizontal: 8, paddingVertical: 2 },
  statusAvailable: { backgroundColor: '#dcfce7' },
  statusRented: { backgroundColor: COLORS.gray200 },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: FONTS.sizes.md, color: COLORS.gray400, marginTop: SPACING.md },
});
