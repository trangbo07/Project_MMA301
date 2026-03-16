import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList, Image,
    Modal,
    StyleSheet,
    Text,
    TextInput, TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../../constants/theme';

const { width } = Dimensions.get('window');

const PRICE_RANGES = ['Mức giá', 'Dưới 2 triệu', '2 - 5 triệu', '5 - 10 triệu', 'Trên 10 triệu'];
const SORT_OPTIONS = ['Mới nhất', 'Giá thấp đến cao', 'Giá cao đến thấp'];

export default function RoomsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [total, setTotal] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState(params.q || '');
  const [debouncedSearch, setDebouncedSearch] = useState(params.q || '');
  const [selectedPrice, setSelectedPrice] = useState('Mức giá');
  const [sortBy, setSortBy] = useState('Mới nhất');
  const [showFilter, setShowFilter] = useState(false);
  const [showSort, setShowSort] = useState(false);

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchKeyword.trim()), 300);
    return () => clearTimeout(t);
  }, [searchKeyword]);

  // Reset page on filter change
  useEffect(() => { setPage(1); }, [debouncedSearch, selectedPrice, sortBy]);

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      let orderCol = 'created_at', asc = false;
      if (sortBy === 'Giá thấp đến cao') { orderCol = 'price'; asc = true; }
      if (sortBy === 'Giá cao đến thấp') { orderCol = 'price'; asc = false; }

      let query = supabase
        .from('rooms')
        .select('id, title, address, price, status, area, banner', { count: 'exact' });

      if (debouncedSearch) {
        const pattern = `%${debouncedSearch}%`;
        query = query.or(`title.ilike.${pattern},address.ilike.${pattern}`);
      }

      switch (selectedPrice) {
        case 'Dưới 2 triệu': query = query.lt('price', 2000000); break;
        case '2 - 5 triệu': query = query.gte('price', 2000000).lte('price', 5000000); break;
        case '5 - 10 triệu': query = query.gte('price', 5000000).lte('price', 10000000); break;
        case 'Trên 10 triệu': query = query.gt('price', 10000000); break;
      }

      const { data, count, error } = await query
        .order(orderCol, { ascending: asc })
        .range(from, to);
      if (error) throw error;
      setRooms(data || []);
      setTotal(count || 0);
    } catch (_) {}
    finally { setLoading(false); }
  }, [page, debouncedSearch, selectedPrice, sortBy]);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const renderRoom = ({ item, index }) => (
    <TouchableOpacity
      style={styles.roomCard}
      activeOpacity={0.85}
      onPress={() => router.push(`/room/${item.id}`)}
    >
      <Image
        source={{ uri: item.banner || 'https://via.placeholder.com/300x200' }}
        style={styles.roomImage}
      />
      {index < 2 && (
        <View style={styles.hotBadge}>
          <Text style={styles.hotBadgeText}>HOT</Text>
        </View>
      )}
      <View style={styles.roomInfo}>
        <Text style={styles.roomTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.roomPrice}>
          Từ {(Number(item.price) / 1000000).toFixed(1)} triệu/tháng
        </Text>
        <View style={styles.tagsRow}>
          <View style={styles.tag}><Text style={styles.tagText}>Phòng trọ</Text></View>
          <View style={styles.tag}><Text style={styles.tagText}>{item.area}m²</Text></View>
        </View>
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={13} color={COLORS.gray500} />
          <Text style={styles.roomAddress} numberOfLines={1}>{item.address}</Text>
        </View>
        <View style={styles.statusRow}>
          <Text style={styles.ownerText}>Chủ trọ</Text>
          <View style={[styles.statusBadge, item.status === 'available' ? styles.statusAvailable : styles.statusRented]}>
            <Text style={styles.statusText}>
              {item.status === 'available' ? 'Còn trống' : 'Đã thuê'}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search Bar */}
      <View style={styles.searchBar}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={18} color={COLORS.gray400} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm trọ ở đâu?"
            placeholderTextColor={COLORS.gray400}
            value={searchKeyword}
            onChangeText={setSearchKeyword}
            returnKeyType="search"
          />
        </View>
      </View>

      {/* Filter & Sort Bar */}
      <View style={styles.filterBar}>
        <TouchableOpacity style={styles.filterChip} onPress={() => setShowFilter(true)}>
          <Ionicons name="funnel-outline" size={14} color={COLORS.primary} />
          <Text style={styles.filterChipText}>
            {selectedPrice === 'Mức giá' ? 'Mức giá' : selectedPrice}
          </Text>
          <Ionicons name="chevron-down" size={14} color={COLORS.gray500} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.filterChip} onPress={() => setShowSort(true)}>
          <Ionicons name="swap-vertical-outline" size={14} color={COLORS.primary} />
          <Text style={styles.filterChipText}>{sortBy}</Text>
          <Ionicons name="chevron-down" size={14} color={COLORS.gray500} />
        </TouchableOpacity>
        <Text style={styles.totalText}>{total} kết quả</Text>
      </View>

      {/* Room List */}
      {loading && rooms.length === 0 ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={rooms}
          renderItem={renderRoom}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: 20 }}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="home-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyText}>Không có phòng nào</Text>
            </View>
          }
          ListFooterComponent={
            rooms.length > 0 ? (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  disabled={page <= 1}
                  onPress={() => setPage(p => p - 1)}
                >
                  <Text style={styles.pageBtnText}>← Trước</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>{page}/{totalPages}</Text>
                <TouchableOpacity
                  style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                  disabled={page >= totalPages}
                  onPress={() => setPage(p => p + 1)}
                >
                  <Text style={styles.pageBtnText}>Sau →</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}

      {/* Price Filter Modal */}
      <Modal visible={showFilter} transparent animationType="fade" onRequestClose={() => setShowFilter(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowFilter(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Chọn mức giá</Text>
            {PRICE_RANGES.map(range => (
              <TouchableOpacity
                key={range}
                style={[styles.modalOption, selectedPrice === range && styles.modalOptionActive]}
                onPress={() => { setSelectedPrice(range); setShowFilter(false); }}
              >
                <Text style={[styles.modalOptionText, selectedPrice === range && styles.modalOptionTextActive]}>
                  {range}
                </Text>
                {selectedPrice === range && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Sort Modal */}
      <Modal visible={showSort} transparent animationType="fade" onRequestClose={() => setShowSort(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowSort(false)}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Sắp xếp theo</Text>
            {SORT_OPTIONS.map(opt => (
              <TouchableOpacity
                key={opt}
                style={[styles.modalOption, sortBy === opt && styles.modalOptionActive]}
                onPress={() => { setSortBy(opt); setShowSort(false); }}
              >
                <Text style={[styles.modalOptionText, sortBy === opt && styles.modalOptionTextActive]}>
                  {opt}
                </Text>
                {sortBy === opt && <Ionicons name="checkmark" size={20} color={COLORS.primary} />}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchBar: {
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white,
  },
  searchInputContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, marginLeft: SPACING.sm, fontSize: FONTS.sizes.md, color: COLORS.text },
  filterBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  filterChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
    marginRight: SPACING.sm, borderWidth: 1, borderColor: COLORS.border,
  },
  filterChipText: { fontSize: FONTS.sizes.xs, color: COLORS.gray700, marginHorizontal: 4 },
  totalText: { fontSize: FONTS.sizes.xs, color: COLORS.gray500, marginLeft: 'auto' },
  // Room Card
  roomCard: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    ...SHADOWS.small, overflow: 'hidden', flexDirection: 'row',
  },
  roomImage: { width: width * 0.3, height: 'auto', minHeight: 140, backgroundColor: COLORS.gray200 },
  hotBadge: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: COLORS.danger, borderRadius: RADIUS.sm,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  hotBadgeText: { color: COLORS.white, fontSize: 9, fontWeight: '800' },
  roomInfo: { flex: 1, padding: SPACING.md },
  roomTitle: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  roomPrice: { fontSize: FONTS.sizes.md, fontWeight: '800', color: COLORS.secondary, marginBottom: 6 },
  tagsRow: { flexDirection: 'row', marginBottom: 4 },
  tag: {
    backgroundColor: COLORS.gray100, borderRadius: RADIUS.sm,
    paddingHorizontal: 6, paddingVertical: 2, marginRight: 4,
    borderWidth: 1, borderColor: COLORS.border,
  },
  tagText: { fontSize: FONTS.sizes.xs, color: COLORS.gray600 },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  roomAddress: { fontSize: FONTS.sizes.xs, color: COLORS.gray500, marginLeft: 3, flex: 1 },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ownerText: { fontSize: FONTS.sizes.xs, color: COLORS.gray500 },
  statusBadge: { borderRadius: RADIUS.full, paddingHorizontal: 8, paddingVertical: 2 },
  statusAvailable: { backgroundColor: '#dcfce7' },
  statusRented: { backgroundColor: COLORS.gray200 },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: '600' },
  // Pagination
  pagination: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  pageBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
  },
  pageBtnDisabled: { backgroundColor: COLORS.gray300 },
  pageBtnText: { color: COLORS.white, fontWeight: '600', fontSize: FONTS.sizes.sm },
  pageInfo: { marginHorizontal: SPACING.lg, fontSize: FONTS.sizes.md, color: COLORS.gray600, fontWeight: '600' },
  // Empty
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: FONTS.sizes.md, color: COLORS.gray400, marginTop: SPACING.md },
  // Modal
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center', alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    width: width * 0.8, padding: SPACING.xl,
  },
  modalTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', marginBottom: SPACING.lg, color: COLORS.text },
  modalOption: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.gray100,
  },
  modalOptionActive: { backgroundColor: COLORS.gray50 },
  modalOptionText: { fontSize: FONTS.sizes.md, color: COLORS.gray700 },
  modalOptionTextActive: { color: COLORS.primary, fontWeight: '600' },
});
