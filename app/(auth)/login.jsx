import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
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
import { COLORS, FONTS, RADIUS, SPACING } from '../../constants/theme';
import { signInGoogleNative } from '../../services/googleNativeAuth';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  const handleLogin = async () => {
    if (!email || !password) { setError('Vui lòng nhập email và mật khẩu'); return; }
    setError('');
    setLoading(true);
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) { setError(err.message); return; }

      const { data: got } = await supabase.auth.getUser();
      const u = got?.user || data?.user;
      await navigateByRole(u);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    try {
      const user = await signInGoogleNative();
      if (!user) return;
      await navigateByRole(user);
    } catch (e) {
      const msg = e?.message || 'Đăng nhập Google thất bại';
      setError(msg);
      Alert.alert('Google Sign-In', msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {/* Back Button */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={COLORS.gray600} />
          </TouchableOpacity>

          {/* Form */}
          <View style={styles.formContainer}>
            <Text style={styles.title}>Đăng nhập</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor={COLORS.gray400}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={18} color={COLORS.gray400} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mật khẩu"
                placeholderTextColor={COLORS.gray400}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.gray400} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.forgotBtn}>
              <Text style={styles.forgotText}>Quên mật khẩu?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.loginBtnText}>
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </Text>
            </TouchableOpacity>

            {/* Separator */}
            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>Hoặc</Text>
              <View style={styles.separatorLine} />
            </View>

            {/* Google Login */}
            <TouchableOpacity
              style={[
                styles.googleBtn,
                googleLoading && styles.loginBtnDisabled,
              ]}
              onPress={handleGoogleLogin}
              disabled={googleLoading || loading}
            >
              <Ionicons name="logo-google" size={20} color="#DB4437" />
              <Text style={styles.googleBtnText}>
                {googleLoading ? 'Đang mở Google...' : 'Đăng nhập với Google'}
              </Text>
            </TouchableOpacity>
            <Text style={styles.googleHint}>
              Đăng nhập Google sử dụng trình duyệt an toàn, hỗ trợ cả web và mobile.
            </Text>

            {/* Register Link */}
            <View style={styles.registerRow}>
              <Text style={styles.registerText}>Chưa có tài khoản? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                <Text style={styles.registerLink}>Đăng ký ngay</Text>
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
  forgotBtn: { alignSelf: 'flex-end', marginBottom: SPACING.xl },
  forgotText: { fontSize: FONTS.sizes.sm, color: COLORS.primary },
  loginBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.md,
    paddingVertical: SPACING.lg, alignItems: 'center',
  },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnText: { color: COLORS.white, fontSize: FONTS.sizes.lg, fontWeight: '700' },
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
  registerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  registerText: { fontSize: FONTS.sizes.md, color: COLORS.gray500 },
  registerLink: { fontSize: FONTS.sizes.md, color: COLORS.primary, fontWeight: '600' },
});
