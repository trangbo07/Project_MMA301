import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, FONTS, SPACING, RADIUS, SHADOWS } from '../../constants/theme';
import supabase from '../../config/supabaseClient';

const roleConfig = {
  admin: { label: 'Admin', bg: '#dbeafe', color: '#1d4ed8' },
  renter: { label: 'Người thuê', bg: '#dcfce7', color: '#15803d' },
  owner: { label: 'Chủ nhà', bg: '#fee2e2', color: '#b91c1c' },
};

export default function AdminUsersScreen() {
  const router = useRouter();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('renter');

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      // Giả định bảng "profiles" chứa thông tin người dùng
      const { data, error } = await supabase
        .from('profiles')
        .select('id, name, role, created_at')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setUsers(data || []);
    } catch (e) {
      Alert.alert('Lỗi', e.message || 'Không tải được danh sách người dùng');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const totalPages = Math.max(1, Math.ceil(users.length / pageSize));
  const pagedUsers = users.slice((page - 1) * pageSize, page * pageSize);

  const openCreateForm = () => {
    setEditingUser(null);
    setName('');
    setRole('renter');
    setShowForm(true);
  };

  const openEditForm = (user) => {
    setEditingUser(user);
    setName(user.name || '');
    setRole(String(user.role || 'renter').toLowerCase());
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tên người dùng.');
      return;
    }
    try {
      setSaving(true);
      const payload = {
        name: name.trim(),
        role,
      };
      if (editingUser?.id) {
        const { error } = await supabase
          .from('profiles')
          .update(payload)
          .eq('id', editingUser.id);
        if (error) throw error;
      } else {
        // Tạo profile độc lập (không gắn auth user) nếu cần thêm bản ghi
        const { error } = await supabase.from('profiles').insert(payload);
        if (error) throw error;
      }
      setShowForm(false);
      await fetchUsers();
    } catch (e) {
      Alert.alert('Lỗi', e.message || 'Không thể lưu người dùng');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (user) => {
    Alert.alert(
      'Xóa người dùng',
      'Bạn có chắc muốn xóa hồ sơ người dùng này? (Không xóa tài khoản đăng nhập Supabase)',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              setUpdatingId(user.id);
              const { error } = await supabase.from('profiles').delete().eq('id', user.id);
              if (error) throw error;
              await fetchUsers();
            } catch (e) {
              Alert.alert('Lỗi', e.message || 'Không thể xóa người dùng');
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ],
    );
  };

  const toggleAdmin = (user) => {
    const isAdmin = String(user.role || '').toLowerCase() === 'admin';
    const nextRole = isAdmin ? 'renter' : 'admin';
    const title = isAdmin ? 'Hủy quyền admin' : 'Cấp quyền admin';

    Alert.alert(
      title,
      `Bạn chắc chắn muốn đặt vai trò của người dùng này thành "${roleConfig[nextRole]?.label || nextRole}"?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xác nhận',
          style: 'default',
          onPress: async () => {
            try {
              setUpdatingId(user.id);
              const { error } = await supabase
                .from('profiles')
                .update({ role: nextRole })
                .eq('id', user.id);
              if (error) throw error;
              await fetchUsers();
            } catch (e) {
              Alert.alert('Lỗi', e.message || 'Không thể cập nhật vai trò');
            } finally {
              setUpdatingId(null);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const roleKey = String(item.role || 'renter').toLowerCase();
    const cfg = roleConfig[roleKey] || roleConfig.renter;
    const isBusy = updatingId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {item.name || 'Người dùng'}
            </Text>
            <Text style={styles.cardSubtitle} numberOfLines={1}>
              ID: {item.id}
            </Text>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: cfg.bg }]}>
            <Text style={[styles.roleBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={14} color={COLORS.gray500} />
          <Text style={styles.infoText}>Tạo lúc: {item.created_at?.slice(0, 10) || '-'}</Text>
        </View>

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.iconBtn]}
            onPress={() => openEditForm(item)}
            disabled={isBusy}
          >
            <Ionicons name="create-outline" size={18} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn]}
            onPress={() => handleDelete(item)}
            disabled={isBusy}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionPrimaryBtn]}
            onPress={() => toggleAdmin(item)}
            disabled={isBusy}
          >
            <Text style={styles.actionPrimaryText}>
              {isBusy
                ? 'Đang cập nhật...'
                : roleKey === 'admin'
                ? 'Hủy quyền admin'
                : 'Cấp quyền admin'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          Quản lý người dùng ({users.length}) • Trang {page}/{totalPages}
        </Text>
        <TouchableOpacity style={styles.headerAddBtn} onPress={openCreateForm}>
          <Ionicons name="person-add-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={pagedUsers}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.lg }}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyTitle}>Chưa có người dùng nào</Text>
              <Text style={styles.emptySubtitle}>
                Khi người dùng đăng ký/đăng nhập, danh sách sẽ hiển thị tại đây.
              </Text>
            </View>
          }
          ListFooterComponent={
            users.length > 0 ? (
              <View style={styles.pagination}>
                <TouchableOpacity
                  style={[styles.pageBtn, page <= 1 && styles.pageBtnDisabled]}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <Text style={styles.pageBtnText}>← Trước</Text>
                </TouchableOpacity>
                <Text style={styles.pageInfo}>
                  {page}/{totalPages}
                </Text>
                <TouchableOpacity
                  style={[styles.pageBtn, page >= totalPages && styles.pageBtnDisabled]}
                  disabled={page >= totalPages}
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  <Text style={styles.pageBtnText}>Sau →</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}

      <Modal
        visible={showForm}
        transparent
        animationType="slide"
        onRequestClose={() => !saving && setShowForm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: SPACING.lg }}
            >
              <Text style={styles.modalTitle}>
                {editingUser ? 'Sửa người dùng' : 'Thêm người dùng'}
              </Text>

              <Text style={styles.label}>Tên hiển thị *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ví dụ: Nguyễn Văn A"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>Vai trò</Text>
              <View style={styles.roleRowForm}>
                {['renter', 'owner', 'admin'].map((r) => (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.roleChip,
                      role === r && styles.roleChipActive,
                    ]}
                    onPress={() => setRole(r)}
                  >
                    <Text
                      style={[
                        styles.roleChipText,
                        role === r && styles.roleChipTextActive,
                      ]}
                    >
                      {roleConfig[r]?.label || r}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalCancelBtn]}
                  onPress={() => !saving && setShowForm(false)}
                  disabled={saving}
                >
                  <Text style={styles.modalCancelText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.modalSaveBtn]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.modalSaveText}>
                    {saving ? 'Đang lưu...' : 'Lưu'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  headerAddBtn: {
    marginLeft: 'auto',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.small,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  cardTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: '700',
    color: COLORS.text,
  },
  cardSubtitle: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray500,
    marginTop: 2,
  },
  roleBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  roleBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: '600',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  infoText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray600,
    marginLeft: SPACING.sm,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: SPACING.md,
  },
  iconBtn: {
    marginRight: SPACING.sm,
  },
  actionBtn: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.xs,
  },
  actionPrimaryBtn: {
    backgroundColor: COLORS.primary,
  },
  actionPrimaryText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyTitle: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.gray600, marginTop: SPACING.lg },
  emptySubtitle: {
    fontSize: FONTS.sizes.md,
    color: COLORS.gray400,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  pageBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
  },
  pageBtnDisabled: {
    backgroundColor: COLORS.gray300,
  },
  pageBtnText: {
    color: COLORS.white,
    fontSize: FONTS.sizes.sm,
    fontWeight: '600',
  },
  pageInfo: {
    marginHorizontal: SPACING.lg,
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray600,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
  },
  modalTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray700,
    marginBottom: 4,
    marginTop: SPACING.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
  },
  roleRowForm: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
  },
  roleChip: {
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  roleChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray700,
  },
  roleChipTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: SPACING.lg,
  },
  modalBtn: {
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    marginLeft: SPACING.sm,
  },
  modalCancelBtn: {
    backgroundColor: COLORS.gray100,
  },
  modalSaveBtn: {
    backgroundColor: COLORS.primary,
  },
  modalCancelText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray700,
  },
  modalSaveText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
    fontWeight: '600',
  },
});

