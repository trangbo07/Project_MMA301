import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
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

export default function ManageRoomsScreen() {
  const router = useRouter();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [showForm, setShowForm] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [price, setPrice] = useState('');
  const [area, setArea] = useState('');
  const [banner, setBanner] = useState('');
  const [status, setStatus] = useState('available');
  const [extraImagesText, setExtraImagesText] = useState('');

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('rooms')
        .select('id, title, address, price, status, area, banner')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRooms(data || []);
    } catch (_) {}
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  const totalPages = Math.max(1, Math.ceil(rooms.length / pageSize));
  const pagedRooms = rooms.slice((page - 1) * pageSize, page * pageSize);

  const openCreateForm = () => {
    setEditingRoom(null);
    setTitle('');
    setAddress('');
    setPrice('');
    setArea('');
    setBanner('');
    setStatus('available');
    setExtraImagesText('');
    setShowForm(true);
  };

  const openEditForm = async (room) => {
    setEditingRoom(room);
    setTitle(room.title || '');
    setAddress(room.address || '');
    setPrice(String(room.price || ''));
    setArea(String(room.area || ''));
    setBanner(room.banner || '');
    setStatus(room.status || 'available');

    // Lấy các ảnh phụ từ bảng room_images (nếu có)
    try {
      const { data } = await supabase
        .from('room_images')
        .select('image_url')
        .eq('room_id', room.id);
      const urls = (data || [])
        .map((x) => x.image_url)
        .filter(Boolean);
      setExtraImagesText(urls.join('\n'));
    } catch (_) {
      setExtraImagesText('');
    }

    setShowForm(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !address.trim() || !price.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập ít nhất tiêu đề, địa chỉ và giá.');
      return;
    }
    const numericPrice = Number(price);
    const numericArea = area ? Number(area) : null;
    if (Number.isNaN(numericPrice)) {
      Alert.alert('Giá không hợp lệ', 'Giá phải là một số.');
      return;
    }
    if (area && Number.isNaN(numericArea)) {
      Alert.alert('Diện tích không hợp lệ', 'Diện tích phải là một số.');
      return;
    }

    try {
      setSaving(true);
      const payload = {
        title: title.trim(),
        address: address.trim(),
        price: numericPrice,
        status: status || 'available',
      };
      if (numericArea != null) payload.area = numericArea;
      if (banner.trim()) payload.banner = banner.trim();

      let roomId = editingRoom?.id;

      if (editingRoom?.id) {
        const { error } = await supabase
          .from('rooms')
          .update(payload)
          .eq('id', editingRoom.id);
        if (error) throw error;
      } else {
        const { data: inserted, error } = await supabase
          .from('rooms')
          .insert(payload)
          .select('id')
          .single();
        if (error) throw error;
        roomId = inserted?.id;
      }

      // Cập nhật bảng room_images theo danh sách URL người dùng nhập
      if (roomId) {
        const urls = extraImagesText
          .split(/\s+/)
          .map((u) => u.trim())
          .filter((u) => u && /^https?:\/\//i.test(u));

        try {
          await supabase.from('room_images').delete().eq('room_id', roomId);
          if (urls.length) {
            await supabase.from('room_images').insert(
              urls.map((u) => ({ room_id: roomId, image_url: u })),
            );
          }
        } catch (_) {
          // bỏ qua lỗi ảnh, không chặn lưu phòng
        }
      }

      setShowForm(false);
      await fetchRooms();
    } catch (e) {
      Alert.alert('Lỗi', e.message || 'Không thể lưu phòng, vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (roomId) => {
    Alert.alert('Xóa phòng', 'Bạn có chắc muốn xóa phòng này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa', style: 'destructive',
        onPress: async () => {
          await supabase.from('rooms').delete().eq('id', roomId);
          fetchRooms();
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <Image source={{ uri: item.banner || 'https://via.placeholder.com/100' }} style={styles.cardImage} />
      <View style={styles.cardContent}>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.cardPrice}>
          {(Number(item.price) / 1000000).toFixed(1)} triệu/tháng
        </Text>
        <Text style={styles.cardAddress} numberOfLines={1}>{item.address}</Text>
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={[styles.statusTag, item.status === 'available' ? styles.statusAvailable : styles.statusRented]}
          >
            <Text style={styles.statusText}>
              {item.status === 'available' ? 'Còn trống' : 'Đã thuê'}
            </Text>
          </TouchableOpacity>
          <View style={styles.cardActionsRight}>
            <TouchableOpacity onPress={() => openEditForm(item)} style={{ marginRight: SPACING.sm }}>
              <Ionicons name="create-outline" size={18} color={COLORS.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item.id)}>
              <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Quản lý phòng</Text>
        <Text style={styles.totalText}>
          {rooms.length} phòng • Trang {page}/{totalPages}
        </Text>
        <TouchableOpacity style={styles.addBtn} onPress={openCreateForm}>
          <Ionicons name="add-circle-outline" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={pagedRooms}
          renderItem={renderItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={{ padding: SPACING.lg }}
          ItemSeparatorComponent={() => <View style={{ height: SPACING.md }} />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="home-outline" size={48} color={COLORS.gray300} />
              <Text style={styles.emptyText}>Chưa có phòng nào</Text>
            </View>
          }
          ListFooterComponent={
            rooms.length > 0 ? (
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
                {editingRoom ? 'Sửa phòng' : 'Thêm phòng mới'}
              </Text>

              <Text style={styles.label}>Tiêu đề phòng *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ví dụ: Phòng trọ tiện nghi Quận 1"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.label}>Địa chỉ *</Text>
              <TextInput
                style={styles.input}
                placeholder="Địa chỉ chi tiết"
                value={address}
                onChangeText={setAddress}
              />

              <Text style={styles.label}>Giá (VNĐ/tháng) *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ví dụ: 2500000"
                keyboardType="numeric"
                value={price}
                onChangeText={setPrice}
              />

              <Text style={styles.label}>Diện tích (m²)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ví dụ: 20"
                keyboardType="numeric"
                value={area}
                onChangeText={setArea}
              />

              <Text style={styles.label}>Ảnh đại diện (URL)</Text>
              <TextInput
                style={styles.input}
                placeholder="https://..."
                value={banner}
                onChangeText={setBanner}
                autoCapitalize="none"
              />

              <Text style={styles.label}>Ảnh phụ (mỗi dòng 1 URL)</Text>
              <TextInput
                style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                placeholder="https://... (một dòng một link)"
                multiline
                value={extraImagesText}
                onChangeText={setExtraImagesText}
                autoCapitalize="none"
              />

              {/* Gợi ý chọn ảnh đại diện từ danh sách URL đã nhập */}
              {(() => {
                const urls = extraImagesText
                  .split(/\s+/)
                  .map((u) => u.trim())
                  .filter((u) => u && /^https?:\/\//i.test(u));
                const candidates = [banner, ...urls].filter(Boolean);
                if (!candidates.length) return null;
                return (
                  <View style={{ marginTop: SPACING.md }}>
                    <Text style={styles.label}>Chọn nhanh ảnh làm đại diện</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {candidates.map((url, idx) => (
                        <TouchableOpacity
                          key={url + idx}
                          onPress={() => setBanner(url)}
                          style={[
                            styles.thumbWrapper,
                            banner === url && styles.thumbWrapperActive,
                          ]}
                        >
                          <Image source={{ uri: url }} style={styles.thumbImage} />
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </View>
                );
              })()}

              <Text style={styles.label}>Trạng thái</Text>
              <View style={styles.statusRowForm}>
                <TouchableOpacity
                  style={[
                    styles.statusChip,
                    status === 'available' && styles.statusChipActive,
                  ]}
                  onPress={() => setStatus('available')}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      status === 'available' && styles.statusChipTextActive,
                    ]}
                  >
                    Còn trống
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.statusChip,
                    status === 'rented' && styles.statusChipActive,
                  ]}
                  onPress={() => setStatus('rented')}
                >
                  <Text
                    style={[
                      styles.statusChipText,
                      status === 'rented' && styles.statusChipTextActive,
                    ]}
                  >
                    Đã thuê
                  </Text>
                </TouchableOpacity>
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
    flex: 1,
    fontSize: FONTS.sizes.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: SPACING.md,
  },
  totalText: { fontSize: FONTS.sizes.sm, color: COLORS.gray500 },
  addBtn: { marginLeft: SPACING.md },
  card: {
    flexDirection: 'row', backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg, ...SHADOWS.small, overflow: 'hidden',
  },
  cardImage: { width: 90, height: 90, backgroundColor: COLORS.gray200 },
  cardContent: { flex: 1, padding: SPACING.md },
  cardTitle: { fontSize: FONTS.sizes.sm, fontWeight: '600', color: COLORS.text },
  cardPrice: { fontSize: FONTS.sizes.sm, fontWeight: '700', color: COLORS.secondary, marginTop: 2 },
  cardAddress: { fontSize: FONTS.sizes.xs, color: COLORS.gray500, marginTop: 2 },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  cardActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusTag: { borderRadius: RADIUS.full, paddingHorizontal: 8, paddingVertical: 2 },
  statusAvailable: { backgroundColor: '#dcfce7' },
  statusRented: { backgroundColor: COLORS.gray200 },
  statusText: { fontSize: FONTS.sizes.xs, fontWeight: '600' },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: FONTS.sizes.md, color: COLORS.gray400, marginTop: SPACING.md },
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
  statusRowForm: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
  },
  statusChip: {
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  statusChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray700,
  },
  statusChipTextActive: {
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
  thumbWrapper: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    marginRight: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: COLORS.gray100,
  },
  thumbWrapperActive: {
    borderColor: COLORS.primary,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
});
