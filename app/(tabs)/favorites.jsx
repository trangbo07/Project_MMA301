import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../../constants/theme';

const { width } = Dimensions.get('window');

export default function FavoritesScreen() {
  const router = useRouter();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  const fetchFavorites = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(u);

      const { data, error } = await supabase
        .from('favorites')
        .select('room_id, rooms(*)')
        .eq('user_id', u.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFavorites(data || []);
    } catch (error) {
      console.error('Lỗi tải danh sách yêu thích:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const renderRoom = ({ item }) => {
    const room = item.rooms;
    if (!room) return null;

    return (
      <TouchableOpacity
        style={styles.roomCard}
        activeOpacity={0.85}
        onPress={() => router.push(`/room/${room.id}`)}
      >
        <Image
          source={{ uri: room.banner || 'https://via.placeholder.com/300x200' }}
          style={styles.roomImage}
        />
        <View style={styles.roomInfo}>
          <Text style={styles.roomTitle} numberOfLines={2}>{room.title}</Text>
          <Text style={styles.roomPrice}>
            Từ {(Number(room.price) / 1000000).toFixed(1)} triệu/tháng
          </Text>
          <View style={styles.tagsRow}>
            <View style={styles.tag}><Text style={styles.tagText}>Phòng trọ</Text></View>
            <View style={styles.tag}><Text style={styles.tagText}>{room.area}m²</Text></View>
          </View>
          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={13} color={COLORS.gray500} />
            <Text style={styles.roomAddress} numberOfLines={1}>{room.address}</Text>
          </View>
          <View style={styles.statusRow}>
            <Text style={styles.ownerText}>Chủ trọ</Text>
            <View style={[styles.statusBadge, room.status === 'available' ? styles.statusAvailable : styles.statusRented]}>
              <Text style={styles.statusText}>
                {room.status === 'available' ? 'Còn trống' : 'Đã thuê'}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Phòng yêu thích</Text>
        </View>
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Phòng yêu thích</Text>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="person-circle-outline" size={60} color={COLORS.gray300} />
          <Text style={styles.emptyText}>Vui lòng đăng nhập để xem danh sách yêu thích</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginBtnText}>Đăng nhập</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Phòng yêu thích</Text>
        <Text style={styles.totalText}>{favorites.length} phòng</Text>
      </View>

      <FlatList
        data={favorites}
        renderItem={renderRoom}
        keyExtractor={(item) => String(item.room_id)}
        contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md, paddingBottom: 20 }}
        ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="heart-dislike-outline" size={60} color={COLORS.gray300} />
            <Text style={styles.emptyText}>Bạn chưa yêu thích phòng nào</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.text },
  totalText: { fontSize: FONTS.sizes.sm, color: COLORS.gray500 },
  // Room Card
  roomCard: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    ...SHADOWS.small, overflow: 'hidden', flexDirection: 'row',
  },
  roomImage: { width: width * 0.3, height: 'auto', minHeight: 140, backgroundColor: COLORS.gray200 },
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
  // Empty
  emptyContainer: { alignItems: 'center', paddingVertical: 80, paddingHorizontal: SPACING.xl },
  emptyText: { fontSize: FONTS.sizes.md, color: COLORS.gray500, marginTop: SPACING.md, textAlign: 'center', lineHeight: 22 },
  loginBtn: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md },
});
