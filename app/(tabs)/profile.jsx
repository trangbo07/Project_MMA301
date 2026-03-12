import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import supabase from '../../config/supabaseClient';

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({ fullName: '', phone: '', dateOfBirth: '' });

  useEffect(() => { loadProfile(); }, []);

  const loadProfile = async () => {
    try {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) { setLoading(false); return; }
      setUser(u);
      const { data: prof } = await supabase
        .from('profiles')
        .select('id, name, phone, "DoB"')
        .eq('id', u.id)
        .maybeSingle();
      if (prof) setProfile(prof);
      const meta = u.user_metadata || {};
      setForm({
        fullName: prof?.name || meta.full_name || meta.name || '',
        phone: String(prof?.phone || u.phone || meta.phone || ''),
        dateOfBirth: prof?.DoB || meta.date_of_birth || '',
      });
    } catch (_) {}
    finally { setLoading(false); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { data: { user: u } } = await supabase.auth.getUser();
      if (!u) throw new Error('Chưa đăng nhập');
      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: u.id, name: form.fullName, phone: form.phone, DoB: form.dateOfBirth })
        .select()
        .maybeSingle();
      if (error) throw error;
      setProfile(data);
      await supabase.auth.updateUser({
        data: { full_name: form.fullName, phone: form.phone, date_of_birth: form.dateOfBirth },
      });
      Alert.alert('Thành công', 'Cập nhật thông tin thành công!');
      setIsEditing(false);
    } catch (e) { Alert.alert('Lỗi', e.message); }
    finally { setSaving(false); }
  };

  const handleLogout = async () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc muốn đăng xuất?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Đăng xuất', style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;
  const displayName = profile?.name || user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email || 'User';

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
        <View style={styles.notLoggedIn}>
          <Ionicons name="person-circle-outline" size={80} color={COLORS.gray300} />
          <Text style={styles.notLoggedInTitle}>Chưa đăng nhập</Text>
          <Text style={styles.notLoggedInSubtitle}>Đăng nhập để quản lý tài khoản của bạn</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/(auth)/login')}>
            <Text style={styles.loginBtnText}>Đăng nhập</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.registerBtn} onPress={() => router.push('/(auth)/register')}>
            <Text style={styles.registerBtnText}>Đăng ký</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarPlaceholder]}>
              <Ionicons name="person" size={36} color={COLORS.gray400} />
            </View>
          )}
          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <Text style={styles.userId}>ID: #{user?.id?.slice(0, 8)}</Text>
        </View>

        {/* Personal Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>THÔNG TIN CÁ NHÂN</Text>
            <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
              <Text style={styles.editBtn}>{isEditing ? 'Hủy' : 'Chỉnh sửa'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Họ tên</Text>
            {isEditing ? (
              <TextInput style={styles.input} value={form.fullName}
                onChangeText={v => setForm(p => ({ ...p, fullName: v }))} placeholder="Nhập họ tên" />
            ) : (
              <Text style={styles.infoValue}>{form.fullName || 'Chưa cập nhật'}</Text>
            )}
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Số điện thoại</Text>
            {isEditing ? (
              <TextInput style={styles.input} value={form.phone}
                onChangeText={v => setForm(p => ({ ...p, phone: v }))} placeholder="Nhập SĐT" keyboardType="phone-pad" />
            ) : (
              <Text style={styles.infoValue}>{form.phone || 'Chưa cập nhật'}</Text>
            )}
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email}</Text>
          </View>

          {isEditing && (
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
              <Text style={styles.saveBtnText}>{saving ? 'Đang lưu...' : 'Cập nhật'}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Menu Items */}
        <View style={styles.section}>
          <MenuItem icon="calendar-outline" label="Đặt phòng của tôi" onPress={() => router.push('/my-bookings')} />
          <MenuItem icon="heart-outline" label="Phòng yêu thích" />
          <MenuItem icon="star-outline" label="Quản lý đánh giá" />
          <MenuItem icon="notifications-outline" label="Thông báo" />
          <MenuItem icon="settings-outline" label="Admin Dashboard"
            onPress={() => router.push('/admin')} show={profile?.role === 'admin' || user?.user_metadata?.role === 'admin'} />
          <MenuItem icon="log-out-outline" label="Đăng xuất" onPress={handleLogout} danger />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function MenuItem({ icon, label, onPress, danger, show = true }) {
  if (!show) return null;
  return (
    <TouchableOpacity style={miStyles.item} onPress={onPress} activeOpacity={0.7}>
      <Ionicons name={icon} size={20} color={danger ? COLORS.danger : COLORS.gray600} />
      <Text style={[miStyles.label, danger && { color: COLORS.danger }]}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={COLORS.gray400} />
    </TouchableOpacity>
  );
}

const miStyles = StyleSheet.create({
  item: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.gray100,
  },
  label: { flex: 1, marginLeft: SPACING.md, fontSize: FONTS.sizes.md, color: COLORS.text },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  // Not logged in
  notLoggedIn: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xxl },
  notLoggedInTitle: { fontSize: FONTS.sizes.xxl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg },
  notLoggedInSubtitle: { fontSize: FONTS.sizes.md, color: COLORS.gray500, marginTop: SPACING.sm, textAlign: 'center' },
  loginBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xxxl, paddingVertical: SPACING.md, marginTop: SPACING.xl,
  },
  loginBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md },
  registerBtn: {
    borderWidth: 1, borderColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.xxxl, paddingVertical: SPACING.md, marginTop: SPACING.md,
  },
  registerBtnText: { color: COLORS.primary, fontWeight: '600', fontSize: FONTS.sizes.md },
  // Profile Header
  profileHeader: {
    backgroundColor: COLORS.white, alignItems: 'center',
    paddingVertical: SPACING.xxl, ...SHADOWS.small,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: COLORS.gray100 },
  avatarPlaceholder: { justifyContent: 'center', alignItems: 'center' },
  displayName: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.text, marginTop: SPACING.md },
  email: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, marginTop: 2 },
  userId: { fontSize: FONTS.sizes.xs, color: COLORS.gray400, marginTop: 2 },
  // Section
  section: {
    backgroundColor: COLORS.white, marginTop: SPACING.md,
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.lg,
    ...SHADOWS.small,
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  sectionTitle: { fontSize: FONTS.sizes.md, fontWeight: '700', color: COLORS.text },
  editBtn: { fontSize: FONTS.sizes.sm, color: COLORS.primary, fontWeight: '600' },
  // Info Row
  infoRow: { marginBottom: SPACING.md },
  infoLabel: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, marginBottom: 4 },
  infoValue: { fontSize: FONTS.sizes.md, color: COLORS.text },
  input: {
    borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    fontSize: FONTS.sizes.md, color: COLORS.text,
  },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md, alignItems: 'center', marginTop: SPACING.md,
  },
  saveBtnText: { color: COLORS.white, fontWeight: '700', fontSize: FONTS.sizes.md },
});
