import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { t, isRTL } from '../../constants/translations';
import { ThemeMode, setThemeMode, useAppTheme } from '../../constants/appTheme';

const OPTIONS: { mode: ThemeMode; labelKey: 'themeSystem' | 'themeLight' | 'themeDark' }[] = [
  { mode: 'system', labelKey: 'themeSystem' },
  { mode: 'light', labelKey: 'themeLight' },
  { mode: 'dark', labelKey: 'themeDark' },
];

// בורר מצב מראה (לפי המכשיר / בהיר / כהה). אפשר להוסיף אותו למסך ההגדרות: <ThemeModeSelector />
export default function ThemeModeSelector() {
  const { colors, mode } = useAppTheme();

  return (
    <View style={{ direction: isRTL ? 'rtl' : 'ltr' }}>
      <Text style={[styles.title, { color: colors.textSecondary }]}>{t('appearance')}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        {OPTIONS.map((o, i) => (
          <Pressable
            key={o.mode}
            accessibilityRole="radio"
            accessibilityState={{ selected: mode === o.mode }}
            onPress={() => setThemeMode(o.mode)}
            style={[
              styles.row,
              i < OPTIONS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
            ]}
          >
            <Text style={{ color: colors.text, fontSize: 16 }}>{t(o.labelKey)}</Text>
            {mode === o.mode && <Ionicons name="checkmark" size={22} color={colors.accent} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 13, marginBottom: 8, marginHorizontal: 16 },
  card: { borderRadius: 14, overflow: 'hidden', marginHorizontal: 16 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 15 },
});
