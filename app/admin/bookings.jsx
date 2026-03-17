import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import supabase from '../../config/supabaseClient';

const statusMap = {
  confirmed: { label: 'Đã xác nhận', color: COLORS.success, bg: '#dcfce7' },
  pending: { label: 'Chờ xác nhận', color: '#ca8a04', bg: '#fef9c3' },
  canceled: { label: 'Đã hủy', color: COLORS.danger, bg: '#fee2e2' },
};

export default function AdminBookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [adminId, setAdminId] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        setAdminId(data?.user?.id || null);
      } catch {
        setAdminId(null);
      }
    })();
  }, []);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('bookings')
        .select(
          'id, room_id, user_id, check_in_date, check_out_date, guests_count, total_price, status, message, rejection_reason, approved_by, approved_at, created_at, updated_at',
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      setBookings(data || []);
    } catch (e) {
      Alert.alert('Lỗi', e.message || 'Không tải được đơn đặt phòng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const updateStatus = (id, nextStatus) => {
    Alert.alert(
      'Cập nhật trạng thái',
      `Bạn chắc chắn muốn chuyển đơn này sang trạng thái "${statusMap[nextStatus]?.label || nextStatus}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          style: 'default',
          onPress: async () => {
            try {
              setUpdatingId(id);
              const payload = {
                status: nextStatus,
              };
              if (nextStatus === 'confirmed' || nextStatus === 'canceled') {
                payload.approved_by = adminId || null;
                payload.approved_at = new Date().toISOString();
              }
              const { error } = await supabase
                .from('bookings')
                .update(payload)
                .eq('id', id);
              if (error) throw error;
              await fetchBookings();
            } catch (e) {
              Alert.alert('Lỗi', e.message || 'Không thể cập nhật trạng thái');
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const s = statusMap[item.status] || statusMap.pending;
    const isBusy = updatingId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            Đơn đặt phòng
          </Text>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="person-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>
            Người đặt: {item.user_id ? item.user_id : 'Ẩn danh'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>Ngày tạo đơn: {item.created_at?.slice(0, 10) || '-'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="home-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>
            Nhận phòng: {item.check_in_date || '-'} • Trả phòng: {item.check_out_date || '-'}
          </Text>
        </View>

        {item.guests_count != null && (
          <View style={styles.infoRow}>
            <Ionicons name="people-outline" size={14} color={COLORS.gray500} />
            <Text style={styles.infoText}>Số khách: {item.guests_count}</Text>
          </View>
        )}

        {!!item.total_price && (
          <View style={styles.infoRow}>
            <Ionicons name="cash-outline" size={14} color={COLORS.gray500} />
            <Text style={styles.infoText}>
              Tổng tiền: {Number(item.total_price).toLocaleString('vi-VN')} VNĐ
            </Text>
          </View>
        )}

        {item.message && (
          <View style={styles.infoRow}>
            <Ionicons name="chatbubble-ellipses-outline" size={14} color={COLORS.gray500} />
            <Text style={styles.infoText} numberOfLines={2}>
              Ghi chú: {item.message}
            </Text>
          </View>
        )}

        {item.status === 'canceled' && item.rejection_reason && (
          <View style={styles.infoRow}>
            <Ionicons name="alert-circle-outline" size={14} color={COLORS.danger} />
            <Text style={[styles.infoText, { color: COLORS.danger }]} numberOfLines={2}>
              Lý do hủy: {item.rejection_reason}
            </Text>
          </View>
        )}

        {item.approved_at && (
          <View style={styles.infoRow}>
            <Ionicons name="checkmark-done-outline" size={14} color={COLORS.gray500} />
            <Text style={styles.infoText}>
              Duyệt lúc: {item.approved_at?.slice(0, 10) || '-'}
            </Text>
          </View>
        )}

        <View style={styles.cardActions}>
          <View style={styles.cardActionsLeft}>
            {item.room_id && (
              <TouchableOpacity
                style={styles.linkBtn}
                onPress={() => router.push(`/room/${item.room_id}`)}
              >
                <Ionicons name="eye-outline" size={14} color={COLORS.primary} />
                <Text style={styles.linkBtnText}>Xem phòng</Text>
              </TouchableOpacity>
            )}
          </View>
          {item.status === 'pending' && (
            <>
              <TouchableOpacity
                style={[styles.actionBtn, styles.rejectBtn]}
                onPress={() => updateStatus(item.id, 'canceled')}
                disabled={isBusy}
              >
                <Text style={styles.rejectBtnText}>{isBusy ? 'Đang xử lý...' : 'Từ chối'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.acceptBtn]}
                onPress={() => updateStatus(item.id, 'confirmed')}
                disabled={isBusy}
              >
                <Text style={styles.acceptBtnText}>{isBusy ? 'Đang xử lý...' : 'Xác nhận'}</Text>
              </TouchableOpacity>
            </>
          )}
          {item.status !== 'pending' && (
            <TouchableOpacity
              style={[styles.actionBtnOutline]}
              onPress={() => updateStatus(item.id, 'pending')}
              disabled={isBusy}
            >
              <Text style={styles.actionBtnOutlineText}>
                {isBusy ? 'Đang xử lý...' : 'Đưa về chờ xác nhận'}
              </Text>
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
        <Text style={styles.headerTitle}>Đơn đặt phòng</Text>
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
              <Text style={styles.emptyTitle}>Chưa có đơn đặt phòng nào</Text>
              <Text style={styles.emptySubtitle}>Khi người dùng đặt phòng, đơn sẽ hiển thị tại đây.</Text>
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.small,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    marginRight: SPACING.md,
  },
  badge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  infoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray600,
    marginLeft: SPACING.sm,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  cardActionsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  actionBtn: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  acceptBtn: {
    backgroundColor: COLORS.primary,
  },
  acceptBtnText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  rejectBtn: {
    backgroundColor: '#fee2e2',
  },
  rejectBtnText: {
    color: COLORS.danger,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  actionBtnOutline: {
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  actionBtnOutlineText: {
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingVertical: 0,
    marginRight: SPACING.sm,
  },
  linkBtnText: {
    marginLeft: 4,
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    fontWeight: '600',
  },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.gray600, marginTop: SPACING.lg },
  emptySubtitle: { fontSize: FONTS.sizes.md, color: COLORS.gray400, marginTop: SPACING.sm, textAlign: 'center' },
});

