import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView, Platform, ScrollView,
    StyleSheet,
    Text,
    TextInput, TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import supabase from '../../config/supabaseClient';
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { signInGoogleNative } from '../../services/googleNativeAuth';

export default function RegisterScreen() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const navigateByRole = async (user) => {
    const roleMeta = String(user?.user_metadata?.role || '').trim().toLowerCase();
    if (roleMeta === 'admin') {
      router.replace('/admin');
      return;
    }

    try {
      let { data: prof } = await supabase
        .from('profiles').select('id, role').eq('id', user?.id).maybeSingle();
      if (!prof && user?.id) {
        await supabase.from('profiles').insert({
          id: user.id,
          name: user.user_metadata?.full_name || user.email || 'User',
          role: 'renter',
        });
        const reget = await supabase.from('profiles').select('id, role').eq('id', user.id).maybeSingle();
        prof = reget.data;
      }
      if (String(prof?.role || '').toLowerCase() === 'admin') {
        router.replace('/admin');
        return;
      }
    } catch (_) {}

    router.replace('/(tabs)');
  };

  const handleRegister = async () => {
    setError('');
    if (!fullName || !email || !password || !confirmPassword) {
      setError('Vui lòng điền đầy đủ thông tin'); return;
    }
    if (password !== confirmPassword) { setError('Mật khẩu xác nhận không khớp'); return; }
    if (password.length < 6) { setError('Mật khẩu phải có ít nhất 6 ký tự'); return; }

    setLoading(true);
    try {
      const { data, error: err } = await supabase.auth.signUp({
        email, password,
        options: { data: { full_name: fullName } },
      });
      if (err) { setError(err.message); return; }
      if (data.user?.email_confirmed_at) {
        Alert.alert('Thành công', 'Đăng ký thành công! Bạn có thể đăng nhập ngay.');
        router.replace('/(auth)/login');
      } else {
        Alert.alert('Thành công', 'Đăng ký thành công! Vui lòng kiểm tra email để xác thực.');
        router.push({ pathname: '/(auth)/email-confirmation', params: { email } });
      }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const handleGoogleRegister = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const user = await signInGoogleNative();
      if (!user) return;
      await navigateByRole(user);
    } catch (e) {
      const msg = e?.message || 'Đăng ký Google thất bại';
      setError(msg);
      Alert.alert('Google Sign-Up', msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.gray600} />
          </TouchableOpacity>

          <View style={styles.formContainer}>
            <Text style={styles.title}>Đăng ký</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Họ và tên" placeholderTextColor={COLORS.gray400}
                value={fullName} onChangeText={setFullName} />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Email" placeholderTextColor={COLORS.gray400}
                value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Mật khẩu" placeholderTextColor={COLORS.gray400}
                value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.gray400} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Xác nhận mật khẩu" placeholderTextColor={COLORS.gray400}
                value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry={!showPassword} />
            </View>

            <TouchableOpacity
              style={[styles.registerBtn, loading && { opacity: 0.7 }]}
              onPress={handleRegister} disabled={loading}
            >
              <Text style={styles.registerBtnText}>
                {loading ? 'Đang đăng ký...' : 'Đăng ký'}
              </Text>
            </TouchableOpacity>

            {/* Separator */}
            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>Hoặc</Text>
              <View style={styles.separatorLine} />
            </View>

            <TouchableOpacity
              style={[styles.googleBtn, googleLoading && { opacity: 0.7 }]}
              onPress={handleGoogleRegister}
              disabled={googleLoading || loading}
            >
              <Ionicons name="logo-google" size={20} color="#DB4437" />
              <Text style={styles.googleBtnText}>
                {googleLoading ? 'Đang mở Google...' : 'Đăng ký với Google'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.googleHint}>Google Sign-Up chỉ dùng trên app mobile.</Text>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>Đã có tài khoản? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                <Text style={styles.loginLink}>Đăng nhập ngay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  scrollContent: { flexGrow: 1, paddingHorizontal: SPACING.xxl },
  backBtn: { marginTop: SPACING.lg, marginBottom: SPACING.xl },
  formContainer: { flex: 1, justifyContent: 'center', paddingBottom: 60 },
  title: { fontSize: FONTS.sizes.xxxl, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.xxl },
  error: {
    color: COLORS.danger, fontSize: FONTS.sizes.sm,
    backgroundColor: '#fef2f2', padding: SPACING.md,
    borderRadius: RADIUS.md, marginBottom: SPACING.md,
  },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.gray50, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.md,
  },
  inputIcon: { marginRight: SPACING.sm },
  input: { flex: 1, fontSize: FONTS.sizes.md, color: COLORS.text },
  registerBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.lg, alignItems: 'center', marginTop: SPACING.md,
  },
  registerBtnText: { color: COLORS.white, fontSize: FONTS.sizes.lg, fontWeight: '700' },
  separator: { flexDirection: 'row', alignItems: 'center', marginVertical: SPACING.xl },
  separatorLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  separatorText: { marginHorizontal: SPACING.md, color: COLORS.gray400, fontSize: FONTS.sizes.sm },
  googleBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: RADIUS.md, paddingVertical: SPACING.md,
  },
  googleBtnText: { marginLeft: SPACING.sm, fontSize: FONTS.sizes.md, fontWeight: '600', color: COLORS.gray700 },
  googleHint: {
    marginTop: SPACING.sm,
    textAlign: 'center',
    fontSize: FONTS.sizes.xs,
    color: COLORS.gray500,
  },
  loginRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  loginText: { fontSize: FONTS.sizes.md, color: COLORS.gray500 },
  loginLink: { fontSize: FONTS.sizes.md, color: COLORS.primary, fontWeight: '600' },
});
