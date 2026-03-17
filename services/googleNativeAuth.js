import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import supabaseClient from '../config/supabaseClient';

let googleConfigured = false;

function getGoogleWebClientId() {
  const fromEnv = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  if (fromEnv) return fromEnv;

  const fromExtra = Constants.expoConfig?.extra?.googleWebClientId;
  if (fromExtra) return fromExtra;

  return null;
}

function getGoogleIosClientId() {
  const fromEnv = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (fromEnv) return fromEnv;

  const fromExtra = Constants.expoConfig?.extra?.googleIosClientId;
  if (fromExtra) return fromExtra;

  return null;
}

function getGoogleAndroidClientId() {
  const fromEnv = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
  if (fromEnv) return fromEnv;

  const fromExtra = Constants.expoConfig?.extra?.googleAndroidClientId;
  if (fromExtra) return fromExtra;

  return null;
}

function ensureConfigured() {
  if (googleConfigured) return;

  const webClientId = getGoogleWebClientId();
  if (!webClientId) {
    throw new Error(
      'Thiếu Google Client ID. Thêm EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (và nếu cần ANDROID/IOS client id) rồi restart Expo.'
    );
  }

  GoogleSignin.configure({
    webClientId,
    scopes: ['profile', 'email'],
  });

  googleConfigured = true;
}

function extractIdToken(signInResult) {
  if (!signInResult) return null;
  if (signInResult.idToken) return signInResult.idToken;
  if (signInResult.data?.idToken) return signInResult.data.idToken;
  return null;
}

export async function signInGoogleNative() {
  if (Platform.OS === 'web') {
    throw new Error('Google native chỉ hỗ trợ trên app mobile.');
  }

  ensureConfigured();

  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const signInResult = await GoogleSignin.signIn();
    const idToken = extractIdToken(signInResult);

    if (!idToken) {
      throw new Error('Không lấy được Google ID token.');
    }

    const { data, error } = await supabaseClient.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });

    if (error) throw error;
    return data?.user || null;
  } catch (err) {
    // Common case when running in Expo Go / missing native module
    if (
      typeof err?.message === 'string' &&
      (err.message.includes('Native module') ||
        err.message.includes('RNGoogleSignin') ||
        err.message.includes('not installed'))
    ) {
      throw new Error(
        'Google Sign-In native chưa sẵn sàng. Bạn cần chạy bằng Dev Client/EAS build (không phải Expo Go) để dùng @react-native-google-signin/google-signin.'
      );
    }

    if (err?.code === statusCodes.SIGN_IN_CANCELLED) {
      return null;
    }

    if (err?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      throw new Error('Thiết bị chưa có Google Play Services hợp lệ.');
    }

    if (err?.code === statusCodes.IN_PROGRESS) {
      throw new Error('Đang có phiên đăng nhập Google khác, vui lòng thử lại.');
    }

    throw err;
  }
}
