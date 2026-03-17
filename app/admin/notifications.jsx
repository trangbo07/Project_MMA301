import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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

const TYPES = [
  { key: 'info', label: 'Thông tin' },
  { key: 'warning', label: 'Cảnh báo' },
  { key: 'success', label: 'Thành công' },
  { key: 'error', label: 'Lỗi' },
];

const AUDIENCES = [
  { key: 'all', label: 'Tất cả' },
  { key: 'renters', label: 'Người thuê' },
  { key: 'owners', label: 'Chủ nhà' },
  { key: 'admins', label: 'Quản trị viên' },
];

const PRESET_TEMPLATES = [
  {
    id: 'maintenance',
    label: 'Thông báo bảo trì hệ thống',
    title: 'Bảo trì hệ thống',
    content:
      'Hệ thống Trohoalac.com sẽ bảo trì trong thời gian sắp tới. Một số tính năng có thể bị gián đoạn tạm thời. Rất mong bạn thông cảm.',
    type: 'warning',
    audience: 'all',
  },
  {
    id: 'booking-reminder',
    label: 'Nhắc nhở đơn đặt phòng',
    title: 'Nhắc nhở đơn đặt phòng của bạn',
    content:
      'Bạn có đơn đặt phòng sắp đến ngày nhận phòng. Vui lòng kiểm tra lại thông tin và liên hệ chủ trọ nếu cần thay đổi.',
    type: 'info',
    audience: 'renters',
  },
  {
    id: 'owner-news',
    label: 'Tin mới cho chủ nhà',
    title: 'Cập nhật tính năng dành cho chủ nhà',
    content:
      'Trohoalac.com vừa cập nhật một số tính năng giúp quản lý phòng và đơn đặt dễ dàng hơn. Bạn hãy đăng nhập để trải nghiệm.',
    type: 'success',
    audience: 'owners',
  },
  {
    id: 'system-error',
    label: 'Sự cố hệ thống',
    title: 'Xin lỗi, hệ thống gặp sự cố',
    content:
      'Trong thời gian gần đây hệ thống đã gặp một số sự cố kỹ thuật. Đội ngũ đang khắc phục và sẽ sớm ổn định trở lại. Cảm ơn bạn đã đồng hành.',
    type: 'error',
    audience: 'all',
  },
];

export default function AdminNotificationsScreen() {
  const router = useRouter();
  const [adminId, setAdminId] = useState(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [type, setType] = useState('info');
  const [audience, setAudience] = useState('all');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setAdminId(data?.user?.id || null);
    })();
  }, []);

  const handleSend = async () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập tiêu đề và nội dung thông báo.');
      return;
    }
    try {
      setSending(true);

      const payload = {
        title: title.trim(),
        content: body.trim(),
        type,
        target_audience: audience,
        is_active: true,
        created_by: adminId || null,
      };

      const { error } = await supabase.from('notifications').insert(payload);
      if (error) throw error;

      // Gọi Edge Function (nếu bạn tạo) để gửi push
      try {
        await supabase.functions.invoke('send-notification', {
          body: payload,
        });
      } catch {
        // Không bắt buộc, chỉ là best-effort
      }

      Alert.alert('Thành công', 'Thông báo đã được gửi.');
      setTitle('');
      setBody('');
    } catch (e) {
      Alert.alert('Lỗi', e.message || 'Không thể gửi thông báo');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gửi thông báo</Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: SPACING.lg }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Tiêu đề *</Text>
        <TextInput
          style={styles.input}
          placeholder="Ví dụ: Đơn đặt phòng của bạn"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Nội dung *</Text>
        <TextInput
          style={[styles.input, styles.inputMultiline]}
          multiline
          placeholder="Nội dung thông báo gửi tới người dùng"
          value={body}
          onChangeText={setBody}
        />

        <Text style={styles.label}>Loại thông báo</Text>
        <View style={styles.chipRow}>
          {TYPES.map((t) => (
            <TouchableOpacity
              key={t.key}
              style={[styles.chip, type === t.key && styles.chipActive]}
              onPress={() => setType(t.key)}
            >
              <Text
                style={[styles.chipText, type === t.key && styles.chipTextActive]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Gửi tới</Text>
        <View style={styles.chipRow}>
          {AUDIENCES.map((a) => (
            <TouchableOpacity
              key={a.key}
              style={[styles.chip, audience === a.key && styles.chipActive]}
              onPress={() => setAudience(a.key)}
            >
              <Text
                style={[styles.chipText, audience === a.key && styles.chipTextActive]}
              >
                {a.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Mẫu nhanh</Text>
        <View style={styles.presetRow}>
          {PRESET_TEMPLATES.map((tpl) => (
            <TouchableOpacity
              key={tpl.id}
              style={styles.presetChip}
              onPress={() => {
                setTitle(tpl.title);
                setBody(tpl.content);
                setType(tpl.type);
                setAudience(tpl.audience);
              }}
            >
              <Text style={styles.presetChipText} numberOfLines={1}>
                {tpl.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color={COLORS.white} />
          ) : (
            <>
              <Ionicons name="send" size={16} color={COLORS.white} />
              <Text style={styles.sendBtnText}>Gửi thông báo</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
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
  label: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.gray700,
    marginBottom: 4,
    marginTop: SPACING.md,
  },
  helperText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray500,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  inputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SPACING.sm,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.white,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray700,
  },
  chipTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SPACING.sm,
  },
  presetChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.gray50,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  presetChipText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray700,
  },
  sendBtn: {
    marginTop: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    ...SHADOWS.small,
  },
  sendBtnDisabled: {
    opacity: 0.7,
  },
  sendBtnText: {
    marginLeft: SPACING.sm,
    fontSize: FONTS.sizes.sm,
    fontWeight: '700',
    color: COLORS.white,
  },
});

