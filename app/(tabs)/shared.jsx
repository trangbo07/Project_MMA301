import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../../constants/theme';

const BUDGET_FILTERS = ['Tất cả', 'Dưới 2 triệu', '2 - 4 triệu', 'Trên 4 triệu'];
const SHARED_KEYWORDS = [
  'o ghep',
  'oghep',
  'share',
  'roommate',
  'ghep',
  'phong ghep',
  'tim ban o chung',
];

function normalizeText(input) {
  return String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function SharedScreen() {
  const router = useRouter();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [selectedBudget, setSelectedBudget] = useState('Tất cả');

  const fetchSharedRooms = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rooms')
        .select('id, title, address, price, status, area, banner, description, created_at')
        .eq('status', 'available')
        .order('created_at', { ascending: false })
        .limit(120);

      if (error) throw error;

      const base = data || [];
      const filtered = base.filter((room) => {
        const text = normalizeText(`${room.title} ${room.description || ''} ${room.address || ''}`);
        return SHARED_KEYWORDS.some((keyword) => text.includes(keyword));
      });

      // Fallback: if backend has not tagged shared rooms yet, show available low-cost rooms.
      setRooms(filtered.length > 0 ? filtered : base.filter((room) => Number(room.price) <= 5000000));
    } catch (_) {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSharedRooms();
  }, [fetchSharedRooms]);

  const filteredRooms = useMemo(() => {
    const q = normalizeText(searchText);

    return rooms.filter((room) => {
      const text = normalizeText(`${room.title} ${room.address || ''} ${room.description || ''}`);
      const byKeyword = q ? text.includes(q) : true;

      const pricePerPerson = (Number(room.price) || 0) / 2;
      let byBudget = true;
      if (selectedBudget === 'Dưới 2 triệu') byBudget = pricePerPerson < 2000000;
      if (selectedBudget === '2 - 4 triệu') byBudget = pricePerPerson >= 2000000 && pricePerPerson <= 4000000;
      if (selectedBudget === 'Trên 4 triệu') byBudget = pricePerPerson > 4000000;

      return byKeyword && byBudget;
    });
  }, [rooms, searchText, selectedBudget]);

  const renderSharedRoom = ({ item }) => {
    const totalPrice = Number(item.price) || 0;
    const estimatePerPerson = totalPrice / 2;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        onPress={() => router.push(`/room/${item.id}`)}
      >
        <Image
          source={{ uri: item.banner || 'https://via.placeholder.com/300x200' }}
          style={styles.cardImage}
        />
        <View style={styles.sharedBadge}>
          <Ionicons name="people" size={12} color={COLORS.white} />
          <Text style={styles.sharedBadgeText}>Ở ghép</Text>
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
          <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>

          <View style={styles.priceRow}>
            <View>
              <Text style={styles.priceHint}>Ước tính / người</Text>
              <Text style={styles.pricePerPerson}>
                {(estimatePerPerson / 1000000).toFixed(1)} triệu/tháng
              </Text>
            </View>
            <View style={styles.totalPriceWrap}>
              <Text style={styles.totalPriceLabel}>Tổng phòng</Text>
              <Text style={styles.totalPriceValue}>{(totalPrice / 1000000).toFixed(1)}tr</Text>
            </View>
          </View>

          <View style={styles.metaRow}>
            <View style={styles.metaTag}>
              <Ionicons name="resize-outline" size={12} color={COLORS.gray500} />
              <Text style={styles.metaTagText}>{item.area}m²</Text>
            </View>
            <TouchableOpacity style={styles.detailBtn} onPress={() => router.push(`/room/${item.id}`)}>
              <Text style={styles.detailBtnText}>Xem chi tiết</Text>
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ở Ghép</Text>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchInputRow}>
          <Ionicons name="search" size={18} color={COLORS.gray400} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm khu vực hoặc nhu cầu ở ghép"
            placeholderTextColor={COLORS.gray400}
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        <FlatList
          data={BUDGET_FILTERS}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, selectedBudget === item && styles.filterChipActive]}
              onPress={() => setSelectedBudget(item)}
            >
              <Text style={[styles.filterChipText, selectedBudget === item && styles.filterChipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredRooms}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderSharedRoom}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <Ionicons name="people-outline" size={52} color={COLORS.gray300} />
              <Text style={styles.emptyTitle}>Chưa có tin ở ghép phù hợp</Text>
              <Text style={styles.emptySubtitle}>Bạn thử đổi từ khóa hoặc mức giá để tìm thêm.</Text>
            </View>
          }
          refreshing={loading}
          onRefresh={fetchSharedRooms}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.text },
  searchWrap: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.gray50,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchInput: { flex: 1, marginLeft: SPACING.sm, fontSize: FONTS.sizes.md, color: COLORS.text },
  filterList: { paddingTop: SPACING.sm },
  filterChip: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.gray50,
  },
  filterChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterChipText: { fontSize: FONTS.sizes.xs, color: COLORS.gray700 },
  filterChipTextActive: { color: COLORS.white, fontWeight: '700' },
  listContent: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    ...SHADOWS.small,
  },
  cardImage: { width: '100%', height: 160, backgroundColor: COLORS.gray200 },
  sharedBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sharedBadgeText: { color: COLORS.white, fontSize: FONTS.sizes.xs, fontWeight: '700', marginLeft: 4 },
  cardContent: { padding: SPACING.md },
  cardTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.gray800 },
  cardAddress: { marginTop: 4, fontSize: FONTS.sizes.sm, color: COLORS.gray500 },
  priceRow: {
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceHint: { fontSize: FONTS.sizes.xs, color: COLORS.gray500 },
  pricePerPerson: { marginTop: 2, fontSize: FONTS.sizes.md, fontWeight: '800', color: COLORS.secondary },
  totalPriceWrap: { alignItems: 'flex-end' },
  totalPriceLabel: { fontSize: FONTS.sizes.xs, color: COLORS.gray500 },
  totalPriceValue: { marginTop: 2, fontSize: FONTS.sizes.sm, color: COLORS.gray700, fontWeight: '700' },
  metaRow: { marginTop: SPACING.sm, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaTag: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.gray50,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metaTagText: { marginLeft: 4, fontSize: FONTS.sizes.xs, color: COLORS.gray600 },
  detailBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  detailBtnText: { color: COLORS.white, fontSize: FONTS.sizes.xs, fontWeight: '700' },
  emptyWrap: { alignItems: 'center', paddingVertical: 64, paddingHorizontal: SPACING.xl },
  emptyTitle: { marginTop: SPACING.md, fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.gray600 },
  emptySubtitle: { marginTop: SPACING.xs, fontSize: FONTS.sizes.sm, color: COLORS.gray400, textAlign: 'center' },
});
