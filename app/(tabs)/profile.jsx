import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabaseClient from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '../../constants/theme';

function formatJoinDate(raw) {
  if (!raw) return 'Chưa xác định';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return 'Chưa xác định';
  return d.toLocaleDateString('vi-VN', { month: '2-digit', year: 'numeric' });
}

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', dateOfBirth: '' });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user: u } } = await supabaseClient.auth.getUser();
      if (!u) {
        setLoading(false);
        return;
      }
      setUser(u);

      const { data: prof } = await supabaseClient
        .from('profiles')
        .select('id, name, phone, role, "DoB"')
        .eq('id', u.id)
        .maybeSingle();

      if (prof) setProfile(prof);

      const meta = u.user_metadata || {};
      setForm({
        fullName: prof?.name || meta.full_name || meta.name || '',
        phone: String(prof?.phone || u.phone || meta.phone || ''),
        dateOfBirth: prof?.DoB || meta.date_of_birth || '',
      });
    } catch (_) {
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user: u } } = await supabaseClient.auth.getUser();
      if (!u) throw new Error('Chưa đăng nhập');

      const { data, error } = await supabaseClient
        .from('profiles')
        .upsert({ id: u.id, name: form.fullName, phone: form.phone, DoB: form.dateOfBirth })
        .select()
        .maybeSingle();

      if (error) throw error;
      setProfile(data);

      await supabaseClient.auth.updateUser({
        data: { full_name: form.fullName, phone: form.phone, date_of_birth: form.dateOfBirth },
      });

      Alert.alert('Thành công', 'Cập nhật thông tin thành công!');
      setIsEditing(false);
    } catch (e) {
      Alert.alert('Lỗi', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          await supabaseClient.auth.signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;
  const displayName =
    profile?.name || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'User';

  const stats = useMemo(() => {
    const profileScore = [form.fullName, form.phone, form.dateOfBirth].filter(Boolean).length;
    const completion = Math.round((profileScore / 3) * 100);
    return [
      { label: 'Mức hoàn thiện', value: `${completion}%`, icon: 'sparkles' },
      { label: 'Thành viên từ', value: formatJoinDate(user?.created_at), icon: 'calendar-outline' },
      { label: 'Vai trò', value: String(profile?.role || 'renter').toUpperCase(), icon: 'shield-checkmark-outline' },
    ];
  }, [form.fullName, form.phone, form.dateOfBirth, user?.created_at, profile?.role]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.notLoggedInWrap}>
          <View style={styles.notLoggedInIconCircle}>
            <Ionicons name="person-outline" size={44} color={COLORS.primary} />
          </View>
          <Text style={styles.notLoggedInTitle}>Bạn chưa đăng nhập</Text>
          <Text style={styles.notLoggedInSubtitle}>Đăng nhập để lưu thông tin, theo dõi đặt phòng và nhận ưu đãi riêng.</Text>
          <TouchableOpacity style={styles.primaryAuthBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.primaryAuthBtnText}>Đăng nhập ngay</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryAuthBtn} onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.secondaryAuthBtnText}>Tạo tài khoản mới</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.heroWrap}>
          <View style={styles.heroBackground} />
          <View style={styles.heroBlobA} />
          <View style={styles.heroBlobB} />

          <View style={styles.profileIdentityRow}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <Ionicons name="person" size={34} color={COLORS.gray500} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.displayName}>{displayName}</Text>
              <Text style={styles.email}>{user?.email}</Text>
              <Text style={styles.userId}>Mã tài khoản: #{user?.id?.slice(0, 8)}</Text>
            </View>
          </View>

          <View style={styles.quickStatsRow}>
            {stats.map((s) => (
              <View key={s.label} style={styles.statCard}>
                <Ionicons name={s.icon} size={16} color={COLORS.primary} />
                <Text style={styles.statValue}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Thông tin cá nhân</Text>
            <TouchableOpacity style={styles.editChip} onPress={() => setIsEditing((p) => !p)}>
              <Ionicons name={isEditing ? 'close-outline' : 'create-outline'} size={15} color={COLORS.primary} />
              <Text style={styles.editChipText}>{isEditing ? 'Hủy' : 'Chỉnh sửa'}</Text>
            </TouchableOpacity>
          </View>

          <ProfileField
            label="Họ tên"
            icon="person-outline"
            value={form.fullName}
            editable={isEditing}
            onChangeText={(v) => setForm((p) => ({ ...p, fullName: v }))}
            placeholder="Nhập họ tên"
          />
          <ProfileField
            label="Số điện thoại"
            icon="call-outline"
            value={form.phone}
            editable={isEditing}
            onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))}
            placeholder="Nhập số điện thoại"
            keyboardType="phone-pad"
          />
          <ProfileField
            label="Ngày sinh"
            icon="gift-outline"
            value={form.dateOfBirth}
            editable={isEditing}
            onChangeText={(v) => setForm((p) => ({ ...p, dateOfBirth: v }))}
            placeholder="VD: 2001-09-20"
          />
          <ProfileField
            label="Email"
            icon="mail-outline"
            value={user?.email}
            editable={false}
          />

          {isEditing && (
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.white} />
              <Text style={styles.saveBtnText}>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Tiện ích tài khoản</Text>
          <MenuItem icon="calendar-outline" label="Đặt phòng của tôi" onPress={() => router.push('/my-bookings')} />
          <MenuItem icon="heart-outline" label="Phòng yêu thích" onPress={() => router.push('/(tabs)/favorites')} />
          <MenuItem icon="chatbubble-ellipses-outline" label="Hỗ trợ và phản hồi" />
          <MenuItem
            icon="notifications-outline"
            label="Thông báo"
            onPress={() => router.push('/notifications')}
          />
          <MenuItem
            icon="settings-outline"
            label="Admin Dashboard"
            onPress={() => router.push('/admin')}
            show={profile?.role === 'admin' || user?.user_metadata?.role === 'admin'}
          />
          <MenuItem icon="log-out-outline" label="Đăng xuất" onPress={handleLogout} danger />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ProfileField({
  label,
  icon,
  value,
  editable,
  onChangeText,
  placeholder,
  keyboardType,
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.fieldInputWrap, !editable && styles.fieldInputReadonly]}>
        <Ionicons name={icon} size={16} color={COLORS.gray500} />
        {editable ? (
          <TextInput
            style={styles.fieldInput}
            value={String(value || '')}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={COLORS.gray400}
            keyboardType={keyboardType}
          />
        ) : (
          <Text style={styles.fieldText}>{value || 'Chưa cập nhật'}</Text>
        )}
      </View>
    </View>
  );
}

function MenuItem({ icon, label, onPress, danger, show = true }) {
  if (!show) return null;
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.75}>
      <View style={[styles.menuIconWrap, danger && { backgroundColor: '#fee2e2' }]}>
        <Ionicons name={icon} size={18} color={danger ? COLORS.danger : COLORS.primary} />
      </View>
      <Text style={[styles.menuLabel, danger && { color: COLORS.danger }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={COLORS.gray400} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef3fb' },
  notLoggedInWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xxl,
  },
  notLoggedInIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notLoggedInTitle: {
    marginTop: SPACING.lg,
    fontSize: FONTS.sizes.xxl,
    fontWeight: '800',
    color: COLORS.gray800,
  },
  notLoggedInSubtitle: {
    marginTop: SPACING.sm,
    textAlign: 'center',
    fontSize: FONTS.sizes.md,
    color: COLORS.gray500,
    lineHeight: 20,
  },
  primaryAuthBtn: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xxxl,
    paddingVertical: SPACING.md,
  },
  primaryAuthBtnText: { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
  secondaryAuthBtn: {
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xxxl,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
  },
  secondaryAuthBtnText: { color: COLORS.primary, fontSize: FONTS.sizes.md, fontWeight: '700' },
  heroWrap: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: COLORS.primary,
    padding: SPACING.lg,
    ...SHADOWS.large,
  },
  heroBackground: {
    position: 'absolute',
    inset: 0,
    backgroundColor: COLORS.primary,
  },
  heroBlobA: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.11)',
    top: -70,
    right: -50,
  },
  heroBlobB: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255,255,255,0.09)',
    bottom: -62,
    left: -44,
  },
  profileIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    marginRight: SPACING.md,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
    backgroundColor: COLORS.gray100,
  },
  avatarPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  displayName: { color: COLORS.white, fontSize: FONTS.sizes.xl, fontWeight: '800' },
  email: { color: 'rgba(255,255,255,0.9)', fontSize: FONTS.sizes.sm, marginTop: 2 },
  userId: { color: 'rgba(255,255,255,0.75)', fontSize: FONTS.sizes.xs, marginTop: 2 },
  quickStatsRow: {
    zIndex: 2,
    marginTop: SPACING.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    marginRight: SPACING.sm,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  statValue: {
    marginTop: 4,
    color: COLORS.gray800,
    fontWeight: '800',
    fontSize: FONTS.sizes.sm,
  },
  statLabel: { marginTop: 2, color: COLORS.gray500, fontSize: 10, textAlign: 'center' },
  sectionCard: {
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.md,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.small,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  sectionTitle: { color: COLORS.gray800, fontSize: FONTS.sizes.md, fontWeight: '800' },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    backgroundColor: '#eff6ff',
    borderRadius: RADIUS.full,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  editChipText: {
    marginLeft: 4,
    color: COLORS.primary,
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
  },
  fieldWrap: { marginBottom: SPACING.md },
  fieldLabel: { marginBottom: 6, color: COLORS.gray500, fontSize: FONTS.sizes.sm },
  fieldInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
  },
  fieldInputReadonly: { backgroundColor: COLORS.gray50 },
  fieldInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray800,
  },
  fieldText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.md,
    color: COLORS.gray800,
  },
  saveBtn: {
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  saveBtnText: {
    color: COLORS.white,
    marginLeft: 6,
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray100,
  },
  menuIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#dbeafe',
  },
  menuLabel: {
    flex: 1,
    marginLeft: SPACING.md,
    color: COLORS.gray800,
    fontSize: FONTS.sizes.md,
    fontWeight: '600',
  },
});
