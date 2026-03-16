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
    { icon: 'home-outline', title: 'Quản lý phòng', desc: 'Thêm/sửa/xóa phòng', route: '/admin/rooms', enabled: true },
    { icon: 'calendar-outline', title: 'Đơn đặt phòng', desc: 'Đang phát triển', enabled: false },
    { icon: 'people-outline', title: 'Người dùng', desc: 'Đang phát triển', enabled: false },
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bảng điều khiển Admin</Text>
      </View>
      <Text style={styles.welcome}>Xin chào, {user?.email}</Text>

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
            <Ionicons name={item.icon} size={28} color={item.enabled ? COLORS.primary : COLORS.gray400} />
            <View style={styles.cardContent}>
              <Text style={[styles.cardTitle, !item.enabled && styles.cardTitleDisabled]}>{item.title}</Text>
              <Text style={styles.cardDesc}>{item.desc}</Text>
            </View>
            {item.enabled && <Ionicons name="chevron-forward" size={20} color={COLORS.gray400} />}
          </TouchableOpacity>
        )}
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
  welcome: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, paddingHorizontal: SPACING.lg, paddingTop: SPACING.md },
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    padding: SPACING.lg, marginBottom: SPACING.md, ...SHADOWS.small,
  },
  cardDisabled: { opacity: 0.5 },
  cardContent: { flex: 1, marginLeft: SPACING.lg },
  cardTitle: { fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.text },
  cardTitleDisabled: { color: COLORS.gray400 },
  cardDesc: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, marginTop: 2 },
});
