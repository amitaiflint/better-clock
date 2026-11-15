import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import ThemeModeSelector from '../components/settings/ThemeModeSelector'

export default function SettingsScreen() {
  // זיהוי מצב המערכת הנוכחי כדי לצבוע את מסך ההגדרות עצמו
  const systemColorScheme = useColorScheme();
  const isDark = systemColorScheme === 'dark';

  // סטייט זמני שמחזיק את הבחירה של המשתמש במסך (בהמשך נחבר את זה לניהול סטייט גלובלי)
  const [selectedTheme, setSelectedTheme] = useState('system');

  // הגדרת פלטת צבעים דינמית
  const bgColor = isDark ? '#000000' : '#F2F2F7';
  const cardColor = isDark ? '#1C1C1E' : '#FFFFFF';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const subTextColor = isDark ? '#8E8E93' : '#8E8E93';

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      
      <ThemeModeSelector/>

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

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 20,
    marginBottom: 8,
    marginLeft: 12,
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
    marginRight: 14,
  },
  optionText: {
    fontSize: 17,
  },
});