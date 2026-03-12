import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING } from '../../constants/theme';

export default function SharedScreen() {
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ở Ghép</Text>
      </View>
      <View style={styles.content}>
        <Ionicons name="people-outline" size={64} color={COLORS.gray300} />
        <Text style={styles.title}>Tính năng đang phát triển</Text>
        <Text style={styles.subtitle}>
          Tìm bạn ở ghép sẽ sớm có mặt trên ứng dụng
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.white, paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  headerTitle: { fontSize: FONTS.sizes.xl, fontWeight: '700', color: COLORS.text },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: SPACING.xxl },
  title: { fontSize: FONTS.sizes.lg, fontWeight: '600', color: COLORS.gray600, marginTop: SPACING.lg },
  subtitle: { fontSize: FONTS.sizes.md, color: COLORS.gray400, marginTop: SPACING.sm, textAlign: 'center' },
});
