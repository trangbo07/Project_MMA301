import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../../constants/theme';

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) { router.replace('/(auth)/login'); return; }
      setUser(u);
      // Check admin role
      let role = u.user_metadata?.role || '';
      if (!role) {
        const { data: prof } = await supabase.from('profiles').select('role').eq('id', u.id).maybeSingle();
        role = prof?.role || '';
      }
      if (role !== 'admin') { router.replace('/(tabs)'); return; }
      setLoading(false);
    })();
  }, []);

  const menuItems = [
    {
      icon: 'home-outline',
      title: 'Quản lý phòng',
      desc: 'Xem danh sách, trạng thái phòng',
      route: '/admin/rooms',
      enabled: true,
    },
    {
      icon: 'calendar-outline',
      title: 'Đơn đặt phòng',
      desc: 'Xem và cập nhật trạng thái đơn',
      route: '/admin/bookings',
      enabled: true,
    },
    {
      icon: 'notifications-outline',
      title: 'Thông báo',
      desc: 'Gửi thông báo tới người dùng',
      route: '/admin/notifications',
      enabled: true,
    },
    {
      icon: 'people-outline',
      title: 'Người dùng',
      desc: 'Quản lý vai trò, khóa/mở tài khoản',
      route: '/admin/users',
      enabled: true,
    },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => router.back()} style={styles.headerBackBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.white} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.headerHomeBtn}>
            <Ionicons name="home-outline" size={22} color={COLORS.white} />
          </TouchableOpacity>
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Bảng điều khiển Admin</Text>
          <Text style={styles.headerSubtitle}>Quản lý toàn bộ hệ thống phòng trọ</Text>
        </View>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(user?.email || 'A')[0].toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.greetingWrapper}>
        <Text style={styles.greetingLabel}>Xin chào,</Text>
        <Text style={styles.greetingValue}>{user?.email}</Text>
      </View>

      <View style={styles.statsRow}>
        <View style={[styles.statCard, styles.statPrimary]}>
          <View style={styles.statIconWrapper}>
            <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.white} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statLabel}>Quyền truy cập</Text>
            <Text style={styles.statValue}>Admin</Text>
          </View>
        </View>
        <View style={styles.statCard}>
          <View style={[styles.statIconWrapper, { backgroundColor: COLORS.gray100 }]}>
            <Ionicons name="time-outline" size={18} color={COLORS.primary} />
          </View>
          <View style={styles.statContent}>
            <Text style={styles.statLabel}>Trạng thái</Text>
            <Text style={styles.statValueMuted}>Đang hoạt động</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={menuItems}
        keyExtractor={(item) => item.title}
        contentContainerStyle={{ padding: SPACING.lg }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.card, !item.enabled && styles.cardDisabled]}
            disabled={!item.enabled}
            onPress={() => item.route && router.push(item.route)}
          >
            <View style={[styles.cardIconWrapper, !item.enabled && styles.cardIconWrapperDisabled]}>
              <Ionicons
                name={item.icon}
                size={22}
                color={item.enabled ? COLORS.primary : COLORS.gray400}
              />
            </View>
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, !item.enabled && styles.cardTitleDisabled]}>
                {item.title}
              </Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
            </View>
            {item.enabled && (
              <Ionicons name="chevron-forward" size={18} color={COLORS.gray400} />
            )}
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: RADIUS.xl,
    borderBottomRightRadius: RADIUS.xl,
    ...SHADOWS.small,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  headerBackBtn: {
    padding: SPACING.sm,
    marginRight: SPACING.xs,
  },
  headerHomeBtn: {
    padding: SPACING.sm,
    marginLeft: SPACING.xs,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '800',
    color: COLORS.white,
  },
  headerSubtitle: {
    marginTop: 2,
    fontSize: FONTS.sizes.xs,
    color: 'rgba(255,255,255,0.85)',
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.white,
  },
  greetingWrapper: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  greetingLabel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray500,
  },
  greetingValue: {
    marginTop: 2,
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    gap: SPACING.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  statPrimary: {
    backgroundColor: '#eef2ff',
  },
  statIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    marginRight: SPACING.sm,
  },
  statContent: {
    flex: 1,
  },
  statLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray600,
  },
  statValue: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 2,
  },
  statValueMuted: {
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
    color: COLORS.gray700,
    marginTop: 2,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.small,
  },
  cardDisabled: { opacity: 0.5 },
  cardIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconWrapperDisabled: {
    backgroundColor: COLORS.gray100,
  },
  cardContent: { flex: 1, marginLeft: SPACING.lg },
  cardTitle: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.text },
  cardTitleDisabled: { color: COLORS.gray400 },
  cardDesc: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, marginTop: 2 },
});
