import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions, FlatList,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../../constants/theme';
import { formatBudgetHint, suggestRooms } from '../../services/aiRoomSuggestion';

const { width } = Dimensions.get('window');
const AI_EXAMPLE_PROMPTS = [
  'Phòng dưới 3 triệu, gần khu Hòa Lạc',
  'Tìm phòng rộng trên 25m2, giá tầm 4 triệu',
  'Cần phòng còn trống, ưu tiên gần trường',
];

export default function HomeScreen() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [hotRooms, setHotRooms] = useState([]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [aiSummary, setAiSummary] = useState(null);
  const [aiPreference, setAiPreference] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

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

  const fetchRoomsForSuggestion = useCallback(async () => {
    const { data, error } = await supabase
      .from('rooms')
      .select('id, title, address, price, status, area, banner, created_at')
      .order('created_at', { ascending: false })
      .limit(120);

    if (error) throw error;
    return data || [];
  }, []);

  const handleAiSuggest = useCallback(async (promptOverride) => {
    const normalizedPrompt = String(promptOverride ?? aiPrompt).trim();
    if (!normalizedPrompt) {
      setAiSuggestions([]);
      setAiSummary(null);
      setAiPreference(null);
      return;
    }

    try {
      setAiLoading(true);
      const rooms = await fetchRoomsForSuggestion();
      const result = suggestRooms(rooms, normalizedPrompt, 4);
      setAiSuggestions(result.ranked || []);
      setAiSummary(result.summary || null);
      setAiPreference(result.preference || null);
    } catch (_) {
      setAiSuggestions([]);
      setAiSummary(null);
      setAiPreference(null);
    } finally {
      setAiLoading(false);
    }
  }, [aiPrompt, fetchRoomsForSuggestion]);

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
              source={require('../../assets/images/logo.png')}
              style={styles.logo}
            />
            <Text style={styles.logoText}>TRỌ HOÀ LẠC</Text>
          </View>
          <View style={styles.headerRight}>
            {isLoggedIn ? (
              <TouchableOpacity onPress={() => router.push('/(tabs)/profile')}>
                {user?.user_metadata?.avatar_url || user?.user_metadata?.picture ? (
                  <Image
                    source={{ uri: user?.user_metadata?.avatar_url || user?.user_metadata?.picture }}
                    style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: COLORS.primary }}
                  />
                ) : (
                  <Ionicons name="person-circle" size={32} color={COLORS.primary} />
                )}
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
            <Text style={styles.heroTitle}>HÒA LẠC CÓ TRỌ</Text>
            <Text style={styles.heroHighlight}>XINH 🎀</Text>
            <Text style={styles.heroSubtitle}>
              Khám phá ngay các tin trọ HOT nhất, chất lượng, giá tốt ở Hòa Lạc.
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

          <View style={styles.quickFilterRow}>
            <TouchableOpacity
              style={styles.quickFilterChip}
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/rooms')}
            >
              <Text style={styles.quickFilterLabel}>Mức giá</Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.gray600} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.quickFilterChip}
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/rooms')}
            >
              <Text style={styles.quickFilterLabel}>Diện tích</Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.gray600} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Ionicons name="search" size={18} color={COLORS.white} />
            <Text style={styles.searchBtnText}>Tìm kiếm</Text>
          </TouchableOpacity>

        </View>

        {/* Partner banners */}
        <View style={styles.partnerWrapper}>
          <Text style={styles.partnerTitle}>Đơn vị đồng hành</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.promoScroll}
            contentContainerStyle={{ paddingHorizontal: SPACING.lg }}
          >
            <View style={styles.partnerCard}>
              <Image
                source={require('../../assets/images/YoungHouse.png')}
                style={styles.partnerLogo}
                resizeMode="contain"
              />
              <Text style={styles.partnerName}>YoungHouse Hòa Lạc</Text>
            </View>
            <View style={styles.partnerCard}>
              <Image
                source={require('../../assets/images/skyhome.png')}
                style={styles.partnerLogo}
                resizeMode="contain"
              />
              <Text style={styles.partnerName}>SkyHome Hòa Lạc</Text>
            </View>
          </ScrollView>
        </View>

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

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerHeader}>
            <Image
              source={require('../../assets/images/logo.png')}
              style={styles.footerLogo}
            />
            <View style={styles.footerSocialRow}>
              <Ionicons name="logo-facebook" size={18} color={COLORS.gray700} />
              <Ionicons name="logo-twitter" size={18} color={COLORS.gray700} />
              <Ionicons name="logo-youtube" size={18} color={COLORS.gray700} />
              <Ionicons name="logo-instagram" size={18} color={COLORS.gray700} />
            </View>
          </View>

          <View style={styles.footerColumns}>
            <View style={styles.footerCol}>
              <Text style={styles.footerColTitle}>Hệ thống</Text>
              <Text style={styles.footerLink}>Trang chủ</Text>
              <Text style={styles.footerLink}>Phòng trọ</Text>
              <Text style={styles.footerLink}>Pass Phòng</Text>
              <Text style={styles.footerLink}>Yêu thích</Text>
              <Text style={styles.footerLink}>Blog</Text>
            </View>

            <View style={styles.footerCol}>
              <Text style={styles.footerColTitle}>Thông tin</Text>
              <Text style={styles.footerLink}>Về chúng tôi</Text>
              <Text style={styles.footerLink}>Liên hệ</Text>
              <Text style={styles.footerLink}>Điều khoản và điều kiện</Text>
              <Text style={styles.footerLink}>Chính sách bảo mật</Text>
            </View>

            <View style={styles.footerCol}>
              <Text style={styles.footerColTitle}>Kết nối với Trohoalac.com</Text>
              <Text style={styles.footerLink}>Facebook</Text>
              <Text style={styles.footerLink}>Zalo</Text>
              <Text style={styles.footerLink}>TikTok</Text>
              <Text style={styles.footerLink}>YouTube</Text>
            </View>

            <View style={styles.footerCol}>
              <Text style={styles.footerColTitle}>Đơn vị đồng hành</Text>
              <Text style={styles.footerLink}>YoungHouse Hòa Lạc</Text>
              <Text style={styles.footerLink}>SkyHome Hòa Lạc</Text>
              <Text style={styles.footerLink}>Hòa Lạc Apartment</Text>
              <Text style={styles.footerLink}>V Village</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {isChatOpen && (
        <View style={styles.chatPanel}>
          <View style={styles.chatPanelHeader}>
            <View style={styles.chatPanelTitleWrap}>
              <Ionicons name="sparkles" size={16} color={COLORS.warning} />
              <Text style={styles.chatPanelTitle}>Trợ lý tìm phòng</Text>
            </View>
            <TouchableOpacity style={styles.chatCloseBtn} onPress={() => setIsChatOpen(false)}>
              <Ionicons name="close" size={18} color={COLORS.gray600} />
            </TouchableOpacity>
          </View>

          <View style={styles.aiInputRow}>
            <TextInput
              style={styles.aiInput}
              placeholder="Nhắn nhu cầu của bạn..."
              placeholderTextColor={COLORS.gray400}
              value={aiPrompt}
              onChangeText={setAiPrompt}
              onSubmitEditing={() => handleAiSuggest()}
              returnKeyType="send"
            />
            <TouchableOpacity style={styles.aiSendBtn} onPress={() => handleAiSuggest()}>
              <Ionicons name="send" size={16} color={COLORS.white} />
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.aiPromptWrap}>
            {AI_EXAMPLE_PROMPTS.map((example) => (
              <TouchableOpacity
                key={example}
                style={styles.aiPromptChip}
                onPress={() => {
                  setAiPrompt(example);
                  handleAiSuggest(example);
                }}
              >
                <Text style={styles.aiPromptChipText}>{example}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView style={styles.chatResultScroll} showsVerticalScrollIndicator={false}>
            {aiLoading ? (
              <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: SPACING.sm }} />
            ) : aiSuggestions.length > 0 ? (
              <View style={styles.aiResultList}>
                {aiSummary?.hasPrompt && (
                  <Text style={styles.aiHintText}>{formatBudgetHint(aiPreference)}</Text>
                )}
                {aiSuggestions.map((item) => (
                  <TouchableOpacity
                    key={String(item.room.id)}
                    style={styles.aiResultItem}
                    onPress={() => router.push(`/room/${item.room.id}`)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.aiResultTextWrap}>
                      <Text style={styles.aiResultTitle} numberOfLines={1}>{item.room.title}</Text>
                      <Text style={styles.aiResultMeta} numberOfLines={1}>
                        {(Number(item.room.price) / 1000000).toFixed(1)} triệu • {item.room.area}m² • {item.room.address}
                      </Text>
                      <Text style={styles.aiResultReason} numberOfLines={1}>
                        {item.reasons.slice(0, 2).join(' • ') || 'Phù hợp với nhu cầu'}
                      </Text>
                    </View>
                    <View style={styles.aiScoreBadge}>
                      <Text style={styles.aiScoreText}>{item.score}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : aiSummary?.hasPrompt ? (
              <Text style={styles.aiEmptyText}>Chưa có gợi ý phù hợp, bạn thử mô tả rõ hơn.</Text>
            ) : (
              <Text style={styles.aiEmptyText}>Bấm prompt mẫu hoặc nhập nhu cầu để nhận gợi ý.</Text>
            )}
          </ScrollView>
        </View>
      )}

      <TouchableOpacity
        style={styles.chatFab}
        activeOpacity={0.85}
        onPress={() => setIsChatOpen((prev) => !prev)}
      >
        <Ionicons name="chatbubble-ellipses" size={22} color={COLORS.white} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff7f2' },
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
    borderRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xxl,
    backgroundColor: '#fde4cf',
    ...SHADOWS.medium,
  },
  heroTitle: { color: COLORS.text, fontSize: FONTS.sizes.xxl, fontWeight: '800' },
  heroHighlight: {
    color: COLORS.secondary,
    fontSize: FONTS.sizes.xxxl,
    fontWeight: '900',
    marginTop: SPACING.xs,
  },
  heroSubtitle: {
    color: COLORS.gray600,
    fontSize: FONTS.sizes.sm,
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  // Search
  searchContainer: {
    marginHorizontal: SPACING.lg,
    marginTop: -SPACING.xl,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.medium,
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
  quickFilterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  quickFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.gray50,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  quickFilterLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray700,
    fontWeight: '500',
  },
  searchBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.secondary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
  },
  searchBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md, marginLeft: SPACING.sm },
  chatFab: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: Platform.OS === 'ios' ? 106 : 86,
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 4,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7c3aed',
    ...SHADOWS.large,
  },
  chatPanel: {
    position: 'absolute',
    right: SPACING.lg,
    left: SPACING.lg,
    bottom: Platform.OS === 'ios' ? 174 : 154,
    maxHeight: 400,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#ddd6fe',
    padding: SPACING.md,
    ...SHADOWS.large,
  },
  chatPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  chatPanelTitleWrap: { flexDirection: 'row', alignItems: 'center' },
  chatPanelTitle: { marginLeft: 6, fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.gray800 },
  chatCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.gray100,
  },
  aiInputRow: { flexDirection: 'row', alignItems: 'center' },
  aiInput: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.text,
    fontSize: FONTS.sizes.sm,
  },
  aiSendBtn: {
    marginLeft: SPACING.sm,
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
  },
  aiPromptWrap: { paddingTop: SPACING.sm },
  chatResultScroll: { maxHeight: 255 },
  aiPromptChip: {
    borderWidth: 1,
    borderColor: '#bfdbfe',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.white,
  },
  aiPromptChipText: { fontSize: FONTS.sizes.xs, color: COLORS.gray700 },
  aiResultList: { marginTop: SPACING.sm },
  aiHintText: { fontSize: FONTS.sizes.xs, color: COLORS.gray600, marginBottom: SPACING.xs },
  aiResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  aiResultTextWrap: { flex: 1 },
  aiResultTitle: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.gray800 },
  aiResultMeta: { fontSize: FONTS.sizes.xs, color: COLORS.gray600, marginTop: 2 },
  aiResultReason: { fontSize: FONTS.sizes.xs, color: COLORS.primary, marginTop: 2 },
  aiScoreBadge: {
    minWidth: 38,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: '#e0f2fe',
  },
  aiScoreText: { fontSize: FONTS.sizes.sm, fontWeight: '800', color: COLORS.primaryDark },
  aiEmptyText: { marginTop: SPACING.sm, fontSize: FONTS.sizes.xs, color: COLORS.gray600 },
  // Promo
  partnerWrapper: {
    marginTop: SPACING.xl,
    marginBottom: SPACING.xxl,
    paddingBottom: SPACING.md,
  },
  partnerTitle: {
    paddingHorizontal: SPACING.lg,
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.gray700,
    marginBottom: SPACING.sm,
  },
  promoScroll: { },
  partnerCard: {
    width: width * 0.5,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginRight: SPACING.md,
    backgroundColor: COLORS.white,
    alignItems: 'flex-start',
    ...SHADOWS.small,
  },
  partnerLogo: {
    width: 100,
    height: 40,
    marginBottom: SPACING.sm,
  },
  partnerName: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.gray700,
  },
  // Section
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    marginTop: SPACING.xxl,
    marginBottom: SPACING.lg,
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
  // Footer
  footer: {
    marginTop: SPACING.xxl,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    paddingTop: SPACING.lg,
    backgroundColor: COLORS.white,
  },
  footerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  footerLogo: {
    width: 40,
    height: 40,
    borderRadius: 8,
  },
  footerSocialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  footerColumns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SPACING.sm,
  },
  footerCol: {
    width: '50%',
    marginBottom: SPACING.lg,
  },
  footerColTitle: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.gray800,
    marginBottom: SPACING.sm,
  },
  footerLink: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray600,
    marginBottom: 4,
  },
});
