import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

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
  const primaryColor = '#007AFF'; // כחול נייטרלי ובולט

  // רכיב פנימי ליצירת שורת הגדרה
  const ThemeOption = ({ id, label, icon }: { id: string, label: string, icon: any }) => (
    <Pressable
      style={[styles.optionRow, { backgroundColor: cardColor, borderBottomColor: isDark ? '#38383A' : '#C6C6C8' }]}
      onPress={() => setSelectedTheme(id)}
    >
      <View style={styles.optionLeft}>
        <Ionicons name={icon} size={22} color={textColor} style={styles.icon} />
        <Text style={[styles.optionText, { color: textColor }]}>{label}</Text>
      </View>
      {selectedTheme === id && (
        <Ionicons name="checkmark" size={22} color={primaryColor} />
      )}
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      
      {/* סקשן תצוגה */}
      <Text style={[styles.sectionTitle, { color: subTextColor }]}>APPEARANCE</Text>
      <View style={styles.cardGroup}>
        <ThemeOption id="system" label="System Default" icon="phone-portrait-outline" />
        <ThemeOption id="light" label="Light Mode" icon="sunny-outline" />
        <ThemeOption id="dark" label="Dark Mode" icon="moon-outline" />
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