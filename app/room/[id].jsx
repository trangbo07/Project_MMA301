import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, ActivityIndicator, Dimensions, Linking, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import supabase from '../../config/supabaseClient';

const { width } = Dimensions.get('window');

export default function RoomDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgIndex, setImgIndex] = useState(0);
  const [user, setUser] = useState(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const { data: { user: u } } = await supabase.auth.getUser();
        setUser(u);
        if (u) {
          const { data: fav } = await supabase.from('favorites').select('id').eq('user_id', u.id).eq('room_id', id).maybeSingle();
          if (fav) setIsFavorite(true);
        }
      } catch (e) {}
      await fetchRoom();
    };
    init();
  }, [id]);

  const fetchRoom = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('rooms').select('*').eq('id', id).maybeSingle();
      if (error) throw error;
      if (!data) { setLoading(false); return; }
      const normalized = { ...data, images: [], amenities: [], targets: [], surroundings: [] };
      try {
        const { data: imgs } = await supabase.from('room_images').select('image_url').eq('room_id', id);
        if (imgs) normalized.images = imgs.map(x => ({ url: x.image_url })).filter(x => x.url);
      } catch (_) {}
      try {
        const { data: ams } = await supabase.from('room_amenities').select('amenities(name)').eq('room_id', id);
        if (ams) normalized.amenities = ams.map(x => ({ name: x?.amenities?.name })).filter(x => x.name);
      } catch (_) {}
      try {
        const { data: tgs } = await supabase.from('room_targets').select('targets(name)').eq('room_id', id);
        if (tgs) normalized.targets = tgs.map(x => ({ name: x?.targets?.name })).filter(x => x.name);
      } catch (_) {}
      try {
        const { data: surs } = await supabase.from('room_surroundings').select('surroundings(name)').eq('room_id', id);
        if (surs) normalized.surroundings = surs.map(x => ({ name: x?.surroundings?.name })).filter(x => x.name);
      } catch (_) {}
      setRoom(normalized);
    } catch (_) {}
    finally { setLoading(false); }
  };

  const toggleFavorite = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    if (actionLoading) return;
    setActionLoading(true);
    try {
      if (isFavorite) {
        await supabase.from('favorites').delete().eq('user_id', user.id).eq('room_id', id);
        setIsFavorite(false);
      } else {
        await supabase.from('favorites').insert({ user_id: user.id, room_id: id });
        setIsFavorite(true);
      }
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể thao tác lúc này.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBooking = async () => {
    if (!user) {
      router.push('/(auth)/login');
      return;
    }
    Alert.alert(
      'Xác nhận đặt phòng',
      'Bạn muốn đặt phòng này? Quản trị viên sẽ liên hệ với bạn để xác nhận.',
      [
        { text: 'Hủy', style: 'cancel' },
        { 
          text: 'Đặt ngay', 
          onPress: async () => {
            if (actionLoading) return;
            setActionLoading(true);
            try {
              const d = new Date();
              d.setDate(d.getDate() + 7); // Mặc định ngày dọn vào là 7 ngày tới
              const dateStr = d.toISOString().split('T')[0];
              
              const d2 = new Date(d);
              d2.setMonth(d2.getMonth() + 1); // Cho thuê 1 tháng
              const dateOutStr = d2.toISOString().split('T')[0];
              
              const { error } = await supabase.from('bookings').insert({
                user_id: user.id,
                room_id: String(id), 
                status: 'pending',
                check_in_date: dateStr,
                check_out_date: dateOutStr,
                total_price: room.price
              });
              if (error) throw error;
              Alert.alert('Thành công', 'Đã gửi yêu cầu đặt phòng. Quản trị viên sẽ sớm xem xét.');
            } catch (e) {
              console.error('Booking Error:', e);
              Alert.alert('Lỗi', `Không thể đặt phòng lúc này: ${e.message || JSON.stringify(e)}`);
            } finally {
              setActionLoading(false);
            }
          }
        }
      ]
    );
  };

  const displayImages = useMemo(() => {
    if (!room) return [];
    const main = room.banner || 'https://via.placeholder.com/400x300';
    const extras = (room.images || []).map(i => i.url).filter(u => u && u !== main);
    return [main, ...extras];
  }, [room]);

  const amenityIcons = {
    'Wifi': 'wifi', 'Tủ lạnh': 'snow', 'Máy giặt': 'water',
    'Phòng tắm riêng': 'water-outline', 'Điều hòa': 'thermometer',
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (!room) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={COLORS.gray300} />
          <Text style={styles.emptyText}>Không tìm thấy phòng</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>Chi tiết phòng</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerBtn} onPress={toggleFavorite} disabled={actionLoading}>
            <Ionicons name={isFavorite ? "heart" : "heart-outline"} size={22} color={isFavorite ? COLORS.danger : COLORS.gray600} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerBtn}>
            <Ionicons name="share-outline" size={22} color={COLORS.gray600} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View style={styles.imageCarousel}>
          <ScrollView
            horizontal pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setImgIndex(idx);
            }}
          >
            {displayImages.map((uri, i) => (
              <Image key={i} source={{ uri }} style={styles.carouselImage} />
            ))}
          </ScrollView>
          {/* Image Dots */}
          <View style={styles.dotsContainer}>
            {displayImages.map((_, i) => (
              <View key={i} style={[styles.dot, imgIndex === i && styles.dotActive]} />
            ))}
          </View>
          {/* Image Counter */}
          <View style={styles.imgCounter}>
            <Text style={styles.imgCounterText}>{imgIndex + 1}/{displayImages.length}</Text>
          </View>
        </View>

        {/* Room Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.statusRow}>
            <View style={[styles.statusBadge, room.status === 'available' ? styles.statusAvailable : styles.statusRented]}>
              <Text style={[styles.statusText, room.status === 'available' ? styles.statusTextAvailable : styles.statusTextRented]}>
                {room.status === 'available' ? 'Còn trống' : 'Đã đặt'}
              </Text>
            </View>
          </View>
          <Text style={styles.roomTitle}>{room.title}</Text>
          <View style={styles.addressRow}>
            <Ionicons name="location" size={16} color={COLORS.secondary} />
            <Text style={styles.roomAddress}>{room.address}</Text>
          </View>
          <View style={styles.specsRow}>
            <View style={styles.specItem}>
              <Ionicons name="home-outline" size={16} color={COLORS.secondary} />
              <Text style={styles.specText}>Khoảng {room.area}m²</Text>
            </View>
          </View>
        </View>

        {/* Price Card */}
        <View style={styles.priceCard}>
          <Text style={styles.priceLabel}>Giá thuê</Text>
          <Text style={styles.priceValue}>
            {Number(room.price).toLocaleString('vi-VN')} ₫<Text style={styles.priceUnit}>/tháng</Text>
          </Text>
        </View>

        {/* Description */}
        {room.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Giới thiệu</Text>
            <Text style={styles.descriptionText}>
              {room.description.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ')}
            </Text>
          </View>
        )}

        {/* Targets */}
        {room.targets?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Đối tượng</Text>
            <View style={styles.tagsWrap}>
              {room.targets.map((t, i) => (
                <View key={i} style={styles.tagBadge}>
                  <Text style={styles.tagBadgeText}>{t.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Amenities */}
        {room.amenities?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tiện nghi</Text>
            <View style={styles.amenitiesGrid}>
              {room.amenities.map((a, i) => (
                <View key={i} style={styles.amenityItem}>
                  <Ionicons name={amenityIcons[a.name] || 'checkmark-circle'} size={20} color={COLORS.secondary} />
                  <Text style={styles.amenityText}>{a.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Surroundings */}
        {room.surroundings?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Môi trường xung quanh</Text>
            <View style={styles.tagsWrap}>
              {room.surroundings.map((s, i) => (
                <View key={i} style={[styles.tagBadge, { borderColor: COLORS.primary }]}>
                  <Text style={styles.tagBadgeText}>{s.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Safety Note */}
        <View style={styles.safetyNote}>
          <Text style={styles.safetyText}>
            💡 Lưu ý: Hãy kiểm tra kỹ thông tin và xem trực tiếp phòng trước khi đặt cọc.
          </Text>
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.bottomPrice}>
          <Text style={styles.bottomPriceText}>
            {Number(room.price).toLocaleString('vi-VN')} ₫
          </Text>
          <Text style={styles.bottomPriceUnit}>/tháng</Text>
        </View>
        <View style={styles.bottomActions}>
          <TouchableOpacity
            style={styles.callBtn}
            onPress={() => Linking.openURL('tel:0372858098')}
          >
            <Ionicons name="call" size={18} color={COLORS.white} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.zaloBtn}
            onPress={() => Linking.openURL('https://zalo.me/0372858098')}
          >
            <Text style={styles.zaloBtnText}>Zalo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bookBtn}
            onPress={handleBooking}
            disabled={actionLoading}
          >
            <Text style={styles.bookBtnText}>Đặt phòng</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.white, paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerBtn: { padding: SPACING.sm },
  headerTitle: { flex: 1, fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.text, marginLeft: SPACING.sm },
  headerActions: { flexDirection: 'row' },
  // Image Carousel
  imageCarousel: { position: 'relative' },
  carouselImage: { width, height: width * 0.65, backgroundColor: COLORS.gray200 },
  dotsContainer: {
    position: 'absolute', bottom: 12,
    flexDirection: 'row', alignSelf: 'center',
  },
  dot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.4)', marginHorizontal: 3,
  },
  dotActive: { backgroundColor: COLORS.white, width: 18 },
  imgCounter: {
    position: 'absolute', bottom: 12, right: 12,
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: RADIUS.sm,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  imgCounterText: { color: COLORS.white, fontSize: FONTS.sizes.xs },
  // Info Card
  infoCard: {
    backgroundColor: COLORS.white, padding: SPACING.lg,
    marginBottom: SPACING.sm, ...SHADOWS.small,
  },
  statusRow: { flexDirection: 'row', marginBottom: SPACING.sm },
  statusBadge: { borderRadius: RADIUS.full, paddingHorizontal: 10, paddingVertical: 3 },
  statusAvailable: { backgroundColor: '#dcfce7' },
  statusRented: { backgroundColor: '#fee2e2' },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: '600' },
  statusTextAvailable: { color: '#166534' },
  statusTextRented: { color: '#991b1b' },
  roomTitle: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.sm },
  roomAddress: { fontSize: FONTS.sizes.sm, color: COLORS.gray600, marginLeft: SPACING.xs, flex: 1 },
  specsRow: { flexDirection: 'row', marginTop: SPACING.xs },
  specItem: { flexDirection: 'row', alignItems: 'center', marginRight: SPACING.lg },
  specText: { fontSize: FONTS.sizes.sm, color: COLORS.gray600, marginLeft: 4 },
  // Price Card
  priceCard: {
    backgroundColor: COLORS.white, padding: SPACING.lg,
    marginBottom: SPACING.sm, ...SHADOWS.small,
  },
  priceLabel: { fontSize: FONTS.sizes.sm, color: COLORS.gray500 },
  priceValue: { fontSize: FONTS.sizes.xxxl, fontWeight: '800', color: COLORS.secondary },
  priceUnit: { fontSize: FONTS.sizes.md, fontWeight: '400', color: COLORS.gray500 },
  // Sections
  section: {
    backgroundColor: COLORS.white, padding: SPACING.lg,
    marginBottom: SPACING.sm, ...SHADOWS.small,
  },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  descriptionText: { fontSize: FONTS.sizes.md, color: COLORS.gray700, lineHeight: 22 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap' },
  tagBadge: {
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
    marginRight: SPACING.sm, marginBottom: SPACING.sm,
  },
  tagBadgeText: { fontSize: FONTS.sizes.sm, color: COLORS.gray700 },
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  amenityItem: {
    flexDirection: 'row', alignItems: 'center',
    width: '50%', marginBottom: SPACING.md,
  },
  amenityText: { fontSize: FONTS.sizes.sm, color: COLORS.gray700, marginLeft: SPACING.sm },
  safetyNote: {
    backgroundColor: '#fffbeb', padding: SPACING.lg,
    marginHorizontal: SPACING.lg, borderRadius: RADIUS.md, marginTop: SPACING.md,
  },
  safetyText: { fontSize: FONTS.sizes.sm, color: '#92400e', lineHeight: 20 },
  // Bottom Bar
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.border,
    ...SHADOWS.medium,
  },
  bottomPrice: { flexDirection: 'row', alignItems: 'baseline' },
  bottomPriceText: { fontSize: FONTS.sizes.xl, fontWeight: '800', color: COLORS.secondary },
  bottomPriceUnit: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, marginLeft: 2 },
  bottomActions: { flexDirection: 'row' },
  callBtn: {
    backgroundColor: COLORS.success, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
  },
  zaloBtn: {
    backgroundColor: '#0068FF', borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
  },
  zaloBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md },
  bookBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
  },
  bookBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md },
  // Empty
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: FONTS.sizes.lg, color: COLORS.gray400, marginTop: SPACING.md },
  backButton: { marginTop: SPACING.lg, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm },
  backButtonText: { color: COLORS.white, fontWeight: '600' },
});
