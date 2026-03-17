import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import supabase from '../config/supabaseClient';

WebBrowser.maybeCompleteAuthSession();

function getRedirectTo() {
  // Works for native (scheme) and web (origin)
  return Linking.createURL('auth/callback');
}

function extractCode(url) {
  if (!url) return null;
  try {
    const parsed = Linking.parse(url);
    return parsed?.queryParams?.code ? String(parsed.queryParams.code) : null;
  } catch (_) {
    return null;
  }
}

export async function signInWithGoogleOAuth() {
  const redirectTo = getRedirectTo();

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo },
    });
    if (error) throw error;
    return null; // will redirect browser
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data?.url) throw new Error('Không tạo được Google OAuth URL.');

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return null;

  const code = extractCode(result.url);
  if (!code) {
    throw new Error('Không lấy được OAuth code từ Google redirect.');
  }

  const exchanged = await supabase.auth.exchangeCodeForSession(code);
  if (exchanged.error) throw exchanged.error;

  return exchanged.data?.user || null;
}

