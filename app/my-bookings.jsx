import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState, useCallback } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
const statusMap = {
  confirmed: { label: 'Đã xác nhận', color: COLORS.success, bg: '#dcfce7' },
  pending: { label: 'Chờ xác nhận', color: '#ca8a04', bg: '#fef9c3' },
  canceled: { label: 'Đã hủy', color: COLORS.danger, bg: '#fee2e2' },
};

export default function MyBookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      
      const { data, error } = await supabase
        .from('bookings')
        .select('*, rooms(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setBookings(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = (id) => {
    Alert.alert('Hủy đặt phòng', 'Bạn có chắc chắn muốn hủy yêu cầu đặt phòng này?', [
      { text: 'Không', style: 'cancel' },
      { 
        text: 'Hủy', 
        style: 'destructive',
        onPress: async () => {
          try {
            await supabase.from('bookings').update({ status: 'canceled' }).eq('id', id);
            fetchBookings();
          } catch(e) {
            Alert.alert('Lỗi', 'Không thể hủy lúc này.');
          }
        }
      }
    ]);
  };

  const renderItem = ({ item }) => {
    const s = statusMap[item.status] || statusMap.pending;
    const r = item.rooms || {};
    const bookingDate = new Date(item.created_at).toLocaleDateString('vi-VN');
    const priceFormatted = r.price ? `${(Number(r.price) / 1000000).toFixed(1)} triệu/tháng` : 'Đang cập nhật';
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{r.title || 'Phòng không tồn tại'}</Text>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>{r.address || 'Đang cập nhật'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="cash-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>{priceFormatted}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>Ngày đặt: {bookingDate}</Text>
        </View>
        <View style={styles.cardActions}>
          {item.status === 'pending' && (
            <TouchableOpacity style={styles.cancelBtn} onPress={() => handleCancel(item.id)}>
              <Text style={styles.cancelBtnText}>Hủy đặt phòng</Text>
            </TouchableOpacity>
          )}
          {r.id && (
            <TouchableOpacity style={styles.detailBtn} onPress={() => router.push(`/room/${r.id}`)}>
              <Text style={styles.detailBtnText}>Xem phòng</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Đặt phòng của tôi</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={bookings}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.lg }}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyTitle}>Bạn chưa có đặt phòng nào</Text>
              <Text style={styles.emptySubtitle}>Hãy tìm và đặt phòng trọ phù hợp!</Text>
              <TouchableOpacity style={styles.findBtn} onPress={() => router.push('/(tabs)/rooms')}>
                <Text style={styles.findBtnText}>Tìm phòng ngay</Text>
              </TouchableOpacity>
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
  headerTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.text, marginLeft: SPACING.md },
  card: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    padding: SPACING.lg, ...SHADOWS.small,
  },
  cardHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: SPACING.md,
  },
  cardTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.text, flex: 1 },
  badge: { borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { fontSize: FONTS.sizes.xs, fontWeight: '600' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs },
  infoText: { fontSize: FONTS.sizes.sm, color: COLORS.gray600, marginLeft: SPACING.sm },
  cardActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: SPACING.md },
  cancelBtn: {
    borderWidth: 1, borderColor: COLORS.danger, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs, marginRight: SPACING.sm,
  },
  cancelBtnText: { fontSize: FONTS.sizes.sm, color: COLORS.danger },
  detailBtn: {
    borderWidth: 1, borderColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
  },
  detailBtnText: { fontSize: FONTS.sizes.sm, color: COLORS.primary },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.gray600, marginTop: SPACING.lg },
  emptySubtitle: { fontSize: FONTS.sizes.md, color: COLORS.gray400, marginTop: SPACING.sm },
  findBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xxl, paddingVertical: SPACING.md, marginTop: SPACING.xl,
  },
  findBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md },
});
