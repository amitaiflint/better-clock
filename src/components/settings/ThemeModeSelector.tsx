import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ThemeMode, setThemeMode, useAppTheme } from '../../constants/appTheme';
import { isRTL, t } from '../../constants/translations';

const OPTIONS: { mode: ThemeMode;labelKey: 'themeSystem' | 'themeLight' | 'themeDark';
                 icon: 'phone-portrait-outline' | 'sunny-outline' | 'moon-outline' }[] = [
  { mode: 'system', labelKey: 'themeSystem', icon: 'phone-portrait-outline'},
  { mode: 'light', labelKey: 'themeLight', icon: 'sunny-outline' },
  { mode: 'dark', labelKey: 'themeDark' , icon: 'moon-outline'},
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
            <View style={{flexDirection: 'row', alignItems: 'center'}}>
              <Ionicons name={o.icon} size={22} color={colors.text} style={{ marginRight: 14 }}/>
              <Text style={{ color: colors.text, fontSize: 17 }}>{t(o.labelKey)}</Text>
            </View>
            {mode === o.mode && <Ionicons name="checkmark" size={22} color={colors.accent} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 13, marginBottom: 8, marginHorizontal: 16 },
  card: { borderRadius: 14, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 15 },
});
