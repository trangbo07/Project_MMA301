import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Image, Dimensions, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import supabase from '../../config/supabaseClient';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [hotRooms, setHotRooms] = useState([]);

  useEffect(() => {
    checkAuth();
    fetchHotRooms();
  }, []);

  const checkAuth = async () => {
    const { data: { user: u } } = await supabase.auth.getUser();
    if (u) { setIsLoggedIn(true); setUser(u); }
  };

  const fetchHotRooms = async () => {
    try {
      const { data } = await supabase
        .from('rooms')
        .select('id, title, address, price, area, banner, status')
        .eq('status', 'available')
        .order('created_at', { ascending: false })
        .limit(6);
      if (data) setHotRooms(data);
    } catch (_) {}
  };

  const handleSearch = () => {
    router.push({ pathname: '/(tabs)/rooms', params: { q: searchText } });
  };

  const renderRoomCard = ({ item }) => (
    <TouchableOpacity
      style={styles.roomCard}
      activeOpacity={0.85}
      onPress={() => router.push(`/room/${item.id}`)}
    >
      <Image
        source={{ uri: item.banner || 'https://via.placeholder.com/300x200' }}
        style={styles.roomImage}
      />
      <View style={styles.hotBadge}>
        <Text style={styles.hotBadgeText}>HOT</Text>
      </View>
      <View style={styles.roomInfo}>
        <Text style={styles.roomTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.roomPrice}>
          {(Number(item.price) / 1000000).toFixed(1)} triệu/tháng
        </Text>
        <View style={styles.roomMeta}>
          <View style={styles.metaTag}>
            <Text style={styles.metaTagText}>{item.area}m²</Text>
          </View>
        </View>
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={12} color={COLORS.gray500} />
          <Text style={styles.roomAddress} numberOfLines={1}>{item.address}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image
              source={require('../../assets/images/icon.png')}
              style={styles.logo}
            />
            <Text style={styles.logoText}>TRỌ HOÀ LẠC</Text>
          </View>
          <View style={styles.headerRight}>
            {isLoggedIn ? (
              <TouchableOpacity onPress={() => router.push('/(tabs)/profile')}>
                <Ionicons name="person-circle" size={32} color={COLORS.primary} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.loginBtn}
                onPress={() => router.push('/(auth)/login')}
              >
                <Text style={styles.loginBtnText}>Đăng nhập</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroGradient}>
            <Text style={styles.heroTitle}>TÌM NHANH, KIẾM DỄ</Text>
            <Text style={styles.heroHighlight}>TRỌ MỚI HOÀ LẠC</Text>
            <Text style={styles.heroSubtitle}>
              Trang thông tin và cho thuê phòng trọ nhanh chóng, hiệu quả
            </Text>
          </View>
        </View>

        {/* Search Box */}
        <View style={styles.searchContainer}>
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'all' && styles.tabActive]}
              onPress={() => setActiveTab('all')}
            >
              <Text style={[styles.tabText, activeTab === 'all' && styles.tabTextActive]}>
                Tất cả
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'room' && styles.tabActive]}
              onPress={() => setActiveTab('room')}
            >
              <Text style={[styles.tabText, activeTab === 'room' && styles.tabTextActive]}>
                Phòng trọ
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.searchInputRow}>
            <Ionicons name="search" size={18} color={COLORS.gray400} />
            <TextInput
              style={styles.searchInput}
              placeholder="Bạn muốn tìm trọ ở đâu?"
              placeholderTextColor={COLORS.gray400}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
          </View>

          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Ionicons name="search" size={18} color={COLORS.white} />
            <Text style={styles.searchBtnText}>Tìm kiếm</Text>
          </TouchableOpacity>
        </View>

        {/* Promo Banners */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.promoScroll}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
        >
          <View style={[styles.promoBanner, { backgroundColor: '#1e293b' }]}>
            <Text style={styles.promoTitle}>KHỞI ĐẦU VÀNG</Text>
            <Text style={styles.promoSubtitle}>NHẬN QUÀ HOÀNH TRÁNG</Text>
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>30%</Text>
            </View>
          </View>
          <View style={[styles.promoBanner, { backgroundColor: '#7c3aed' }]}>
            <Text style={styles.promoTitle}>GÓI QUẢNG CÁO</Text>
            <Text style={styles.promoSubtitle}>GIẢM ĐẾN 50%</Text>
          </View>
          <View style={[styles.promoBanner, { backgroundColor: '#059669' }]}>
            <Text style={styles.promoTitle}>NẠP TIỀN HÔM NAY</Text>
            <Text style={styles.promoSubtitle}>Nhận ưu đãi 10%</Text>
          </View>
        </ScrollView>

        {/* Hot Listings */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>LỰA CHỌN CHỖ Ở HOT</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/rooms')}>
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={hotRooms}
          renderItem={renderRoomCard}
          keyExtractor={(item) => String(item.id)}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
          ItemSeparatorComponent={() => <View style={{ width: SPACING.md }} />}
          scrollEnabled
        />

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  // Header
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 32, height: 32, borderRadius: 6 },
  logoText: { fontSize: FONTS.sizes.lg, fontWeight: '800', color: COLORS.primary, marginLeft: SPACING.sm },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  loginBtn: {
    backgroundColor: COLORS.primary, paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm, borderRadius: RADIUS.md,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '600', fontSize: FONTS.sizes.sm },
  // Hero
  heroSection: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },
  heroGradient: {
    backgroundColor: COLORS.gray800, borderRadius: RADIUS.lg,
    padding: SPACING.xxl, ...SHADOWS.medium,
  },
  heroTitle: { color: COLORS.white, fontSize: FONTS.sizes.xxl, fontWeight: '800' },
  heroHighlight: { color: COLORS.secondary, fontSize: FONTS.sizes.xxxl, fontWeight: '900', marginTop: SPACING.xs },
  heroSubtitle: { color: COLORS.gray300, fontSize: FONTS.sizes.sm, marginTop: SPACING.sm, lineHeight: 20 },
  // Search
  searchContainer: {
    margin: SPACING.lg, backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg, padding: SPACING.lg, ...SHADOWS.medium,
  },
  tabRow: { flexDirection: 'row', marginBottom: SPACING.md },
  tab: {
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full, marginRight: SPACING.sm,
    backgroundColor: COLORS.gray100,
  },
  tabActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: FONTS.sizes.sm, color: COLORS.gray600 },
  tabTextActive: { color: COLORS.white, fontWeight: '600' },
  searchInputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.md,
  },
  searchInput: { flex: 1, marginLeft: SPACING.sm, fontSize: FONTS.sizes.md, color: COLORS.text },
  searchBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.secondary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
  },
  searchBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md, marginLeft: SPACING.sm },
  // Promo
  promoScroll: { marginTop: SPACING.xl },
  promoBanner: {
    width: width * 0.7, borderRadius: RADIUS.lg,
    padding: SPACING.xl, marginRight: SPACING.md, minHeight: 140,
    justifyContent: 'center',
  },
  promoTitle: { color: COLORS.white, fontSize: FONTS.sizes.lg, fontWeight: '800' },
  promoSubtitle: { color: '#fbbf24', fontSize: FONTS.sizes.md, fontWeight: '600', marginTop: SPACING.xs },
  promoBadge: {
    position: 'absolute', right: 16, top: 16,
    backgroundColor: '#ef4444', borderRadius: RADIUS.full,
    width: 44, height: 44, justifyContent: 'center', alignItems: 'center',
  },
  promoBadgeText: { color: COLORS.white, fontWeight: '900', fontSize: FONTS.sizes.sm },
  // Section
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.lg, marginTop: SPACING.xxl, marginBottom: SPACING.md,
  },
  sectionTitle: { fontSize: FONTS.sizes.lg, fontWeight: '800', color: COLORS.text },
  seeAllText: { fontSize: FONTS.sizes.sm, color: COLORS.primary, fontWeight: '600' },
  // Room Card
  roomCard: {
    width: width * 0.55, backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg, ...SHADOWS.small, overflow: 'hidden',
  },
  roomImage: { width: '100%', height: 130, backgroundColor: COLORS.gray200 },
  hotBadge: {
    position: 'absolute', top: 8, left: 8,
    backgroundColor: COLORS.danger, borderRadius: RADIUS.sm,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  hotBadgeText: { color: COLORS.white, fontSize: 10, fontWeight: '800' },
  roomInfo: { padding: SPACING.md },
  roomTitle: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  roomPrice: { fontSize: FONTS.sizes.md, fontWeight: '800', color: COLORS.secondary, marginBottom: 6 },
  roomMeta: { flexDirection: 'row', marginBottom: 4 },
  metaTag: {
    backgroundColor: COLORS.gray100, borderRadius: RADIUS.sm,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  metaTagText: { fontSize: FONTS.sizes.xs, color: COLORS.gray600 },
  addressRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  roomAddress: { fontSize: FONTS.sizes.xs, color: COLORS.gray500, marginLeft: 3, flex: 1 },
});
