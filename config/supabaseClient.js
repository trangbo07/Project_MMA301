import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const supabaseUrl = 'https://vlqkecqwfvkymszkqooo.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZscWtlY3F3ZnZreW1zemtxb29vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczNDIyNTgsImV4cCI6MjA3MjkxODI1OH0.wYXBVr3nBFVtCk1lezMKYRgprsiRJdGGEgdqXTQ5I1E';

// Use AsyncStorage for native, localStorage wrapper for web
const storage = Platform.OS === 'web'
  ? {
      getItem: (key) => {
        try { return Promise.resolve(typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null); }
        catch { return Promise.resolve(null); }
      },
      setItem: (key, value) => {
        try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, value); return Promise.resolve(); }
        catch { return Promise.resolve(); }
      },
      removeItem: (key) => {
        try { if (typeof localStorage !== 'undefined') localStorage.removeItem(key); return Promise.resolve(); }
        catch { return Promise.resolve(); }
      },
    }
  : AsyncStorage;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export default supabase;
