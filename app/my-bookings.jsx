import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import {
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../constants/theme';

const BOOKINGS = [
  {
    id: 1, roomName: 'Phòng trọ Quận 1', address: '123 Đường ABC, Quận 1',
    price: '2,500,000 VNĐ/tháng', status: 'confirmed',
    bookingDate: '2024-01-15', moveInDate: '2024-02-01',
  },
  {
    id: 2, roomName: 'Phòng trọ Quận 2', address: '456 Đường XYZ, Quận 2',
    price: '2,000,000 VNĐ/tháng', status: 'pending',
    bookingDate: '2024-01-20', moveInDate: '2024-02-15',
  },
];

const statusMap = {
  confirmed: { label: 'Đã xác nhận', color: COLORS.success, bg: '#dcfce7' },
  pending: { label: 'Chờ xác nhận', color: '#ca8a04', bg: '#fef9c3' },
  canceled: { label: 'Đã hủy', color: COLORS.danger, bg: '#fee2e2' },
};

export default function MyBookingsScreen() {
  const router = useRouter();

  const renderItem = ({ item }) => {
    const s = statusMap[item.status] || statusMap.pending;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{item.roomName}</Text>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="location-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>{item.address}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="cash-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>{item.price}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>Ngày đặt: {item.bookingDate}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="home-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>Nhận phòng: {item.moveInDate}</Text>
        </View>
        <View style={styles.cardActions}>
          {item.status === 'pending' && (
            <TouchableOpacity style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Hủy đặt phòng</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.detailBtn}>
            <Text style={styles.detailBtnText}>Xem chi tiết</Text>
          </TouchableOpacity>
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

      <FlatList
        data={BOOKINGS}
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
