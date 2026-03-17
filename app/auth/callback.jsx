import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import supabase from '../../config/supabaseClient';
import { COLORS } from '../../constants/theme';

export default function AuthCallback() {
  const router = useRouter();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        // Sau khi Supabase redirect về đây (native hoặc web),
        // nếu exchangeCodeForSession đã chạy xong ở SDK, chỉ cần đọc user hiện tại.
        const { data, error: getError } = await supabase.auth.getUser();
        if (getError) throw getError;

        const user = data?.user;
        if (!user) {
          throw new Error('Thiếu phiên đăng nhập, vui lòng đăng nhập lại.');
        }

        const roleMeta = String(user?.user_metadata?.role || '').trim().toLowerCase();
        if (roleMeta === 'admin') {
          router.replace('/admin');
          return;
        }

        try {
          let { data: prof } = await supabase
            .from('profiles')
            .select('id, role')
            .eq('id', user?.id)
            .maybeSingle();
          if (!prof && user?.id) {
            await supabase.from('profiles').insert({
              id: user.id,
              name: user.user_metadata?.full_name || user.email || 'User',
              role: 'renter',
            });
            const reget = await supabase
              .from('profiles')
              .select('id, role')
              .eq('id', user.id)
              .maybeSingle();
            prof = reget.data;
          }
          if (String(prof?.role || '').toLowerCase() === 'admin') {
            router.replace('/admin');
            return;
          }
        } catch (_) {}

        router.replace('/(tabs)');
      } catch (e) {
        if (cancelled) return;
        setError(e?.message || 'Đăng nhập thất bại');
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      {error ? (
        <Text style={{ color: COLORS.danger, textAlign: 'center' }}>{error}</Text>
      ) : (
        <>
          <ActivityIndicator />
          <Text style={{ marginTop: 12, color: COLORS.gray600 }}>Đang đăng nhập...</Text>
        </>
      )}
    </View>
  );
}


