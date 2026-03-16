import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';

export default function EmailConfirmationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [email, setEmail] = useState(params.email || '');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let timer;
    if (countdown > 0) timer = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleConfirm = () => {
    if (code.length !== 6) { Alert.alert('Lỗi', 'Mã xác nhận phải có 6 số'); return; }
    Alert.alert('Thành công', 'Email đã được xác nhận!');
    setTimeout(() => router.replace('/(auth)/login'), 500);
  };

  const handleResend = () => {
    setCountdown(60);
    Alert.alert('Đã gửi', 'Mã xác nhận mới đã được gửi đến email của bạn');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.content}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.gray600} />
        </TouchableOpacity>

        <View style={styles.iconContainer}>
          <Ionicons name="mail-open-outline" size={60} color={COLORS.primary} />
        </View>
        <Text style={styles.title}>Xác nhận Email</Text>
        <Text style={styles.subtitle}>Chúng tôi đã gửi mã xác nhận 6 số đến email của bạn</Text>

        <View style={styles.inputContainer}>
          <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail}
            keyboardType="email-address" autoCapitalize="none" placeholderTextColor={COLORS.gray400} />
        </View>

        <View style={styles.inputContainer}>
          <TextInput style={[styles.input, styles.codeInput]} placeholder="Nhập mã 6 số" value={code}
            onChangeText={t => setCode(t.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad" maxLength={6} placeholderTextColor={COLORS.gray400} />
        </View>

        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} disabled={loading || code.length !== 6}>
          <Text style={styles.confirmBtnText}>{loading ? 'Đang xác nhận...' : 'Xác nhận Email'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.resendBtn} onPress={handleResend} disabled={countdown > 0}>
          <Text style={styles.resendBtnText}>
            {countdown > 0 ? `Gửi lại sau ${countdown}s` : 'Gửi lại mã xác nhận'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
          <Text style={styles.backToLogin}>← Quay lại đăng nhập</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  content: { flex: 1, paddingHorizontal: SPACING.xxl, justifyContent: 'center' },
  backBtn: { position: 'absolute', top: SPACING.lg, left: 0 },
  iconContainer: { alignItems: 'center', marginBottom: SPACING.xl },
  title: { fontSize: FONTS.sizes.xxl, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  subtitle: { fontSize: FONTS.sizes.sm, color: COLORS.gray500, textAlign: 'center', marginTop: SPACING.sm, marginBottom: SPACING.xxl },
  inputContainer: {
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.md,
  },
  input: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, fontSize: FONTS.sizes.md, color: COLORS.text },
  codeInput: { textAlign: 'center', letterSpacing: 8, fontSize: FONTS.sizes.xxl },
  confirmBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.lg, alignItems: 'center', marginTop: SPACING.md,
  },
  confirmBtnText: { color: COLORS.white, fontSize: FONTS.sizes.md, fontWeight: '700' },
  resendBtn: {
    borderWidth: 1, borderColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.md, alignItems: 'center', marginTop: SPACING.md,
  },
  resendBtnText: { color: COLORS.primary, fontSize: FONTS.sizes.md, fontWeight: '600' },
  backToLogin: { textAlign: 'center', color: COLORS.primary, fontSize: FONTS.sizes.sm, marginTop: SPACING.xl },
});
