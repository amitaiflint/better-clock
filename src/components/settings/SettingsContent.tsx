import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../../constants/appTheme';
import ThemeModeSelector from './ThemeModeSelector';
import CustomSwitch from '../alarm/CustomSwitch';
import { LanguagePref, isRTL, t } from '../../constants/translations';
import { useSettings, setMissedAlarmNotification, setShowVibrateOnlyWarning, setShowSilentWarning } from '../../store/settingsStore';
import { setLanguagePref, useLanguagePref } from '../../store/languageStore';

export default function SettingsContent() {
  const { colors } = useAppTheme();
  const { missedAlarmNotification, showVibrateOnlyWarning, showSilentWarning } = useSettings();
  const { pref: languagePref } = useLanguagePref();

  // הגדרת פלטת צבעים דינמית
  const bgColor = colors.background;
  const cardColor = colors.surface;
  const textColor = colors.text;
  const subTextColor = colors.textSecondary;

  return (
    <ScrollView style={{ backgroundColor: bgColor, direction: isRTL ? 'rtl' : 'ltr' }} contentContainerStyle={styles.container}>
      <ThemeModeSelector/>

      {/* סקשן שפה */}
      <Text style={[styles.sectionTitle, { color: subTextColor }]}>{t('languageTitle')}</Text>
      <View style={styles.cardGroup}>
        {LANGUAGE_OPTIONS.map((o, i) => (
          <Pressable
            key={o.pref}
            accessibilityRole="radio"
            accessibilityState={{ selected: languagePref === o.pref }}
            onPress={() => setLanguagePref(o.pref)}
            style={[
              styles.optionRow,
              { backgroundColor: cardColor, borderBottomWidth: i < LANGUAGE_OPTIONS.length - 1 ? StyleSheet.hairlineWidth : 0, borderBottomColor: colors.divider },
            ]}
          >
            <Text style={[styles.optionText, { color: textColor }]}>{o.label ?? t('languageSystem')}</Text>
            {languagePref === o.pref && <Ionicons name="checkmark" size={22} color={colors.accent} />}
          </Pressable>
        ))}
      </View>

      {/* סקשן שעונים */}
      <Text style={[styles.sectionTitle, { color: subTextColor }]}>{t('alarmsSection')}</Text>
      <View style={styles.cardGroup}>
        <View style={[styles.optionRow, { backgroundColor: cardColor, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider }]}>
          <View style={[styles.optionLeft, { flex: 1 }]}>
            <Ionicons name="volume-mute-outline" size={22} color={textColor} style={styles.icon} />
            <Text style={[styles.optionText, { color: textColor, flexShrink: 1 }]}>{t('warnVibrateOnlySetting')}</Text>
          </View>
          <CustomSwitch value={showVibrateOnlyWarning} onValueChange={setShowVibrateOnlyWarning} />
        </View>
        <View style={[styles.optionRow, { backgroundColor: cardColor, borderBottomWidth: 0 }]}>
          <View style={[styles.optionLeft, { flex: 1 }]}>
            <Ionicons name="volume-mute-outline" size={22} color={textColor} style={styles.icon} />
            <Text style={[styles.optionText, { color: textColor, flexShrink: 1 }]}>{t('warnSilentSetting')}</Text>
          </View>
          <CustomSwitch value={showSilentWarning} onValueChange={setShowSilentWarning} />
        </View>
      </View>

      {/* סקשן התראות */}
      <Text style={[styles.sectionTitle, { color: subTextColor }]}>{t('notificationsSection')}</Text>
      <View style={styles.cardGroup}>
        <View style={[styles.optionRow, { backgroundColor: cardColor, borderBottomWidth: 0 }]}>
          <View style={[styles.optionLeft, { flex: 1 }]}>
            <Ionicons name="notifications-outline" size={22} color={textColor} style={styles.icon} />
            <Text style={[styles.optionText, { color: textColor, flexShrink: 1 }]}>{t('missedAlarmNotification')}</Text>
          </View>
          <CustomSwitch value={missedAlarmNotification} onValueChange={setMissedAlarmNotification} />
        </View>
      </View>

      {/* סקשן אודות */}
      <Text style={[styles.sectionTitle, { color: subTextColor }]}>ABOUT</Text>
      <View style={styles.cardGroup}>
        <View style={[styles.optionRow, { backgroundColor: cardColor, borderBottomWidth: 0 }]}>
          <View style={styles.optionLeft}>
            <Ionicons name="time-outline" size={22} color={textColor} style={styles.icon} />
            <Text style={[styles.optionText, { color: textColor }]}>Better Clock</Text>
          </View>
          <Text style={{ color: subTextColor, fontSize: 16 }}>v1.0.0</Text>
        </View>
      </View>
    </ScrollView>
  );
}

// null = "בהתאם לשפת המערכת" (הטקסט שלה מתורגם). שמות השפות נכתבים בשפה של עצמן
const LANGUAGE_OPTIONS: { pref: LanguagePref; label: string | null }[] = [
  { pref: 'system', label: null },
  { pref: 'en', label: 'English' },
  { pref: 'he', label: 'עברית' },
];

const styles = StyleSheet.create({
  container: {
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 8,
    marginStart: 12,
    letterSpacing: 0.5,
  },
  cardGroup: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginEnd: 14,
  },
  optionText: {
    fontSize: 17,
  },
});