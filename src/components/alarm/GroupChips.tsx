import React from 'react';
import { ScrollView, Pressable, Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../constants/appTheme';

interface GroupChipsProps {
  groups: string[];
  // כמה שעונים דלוקים וכמה כבויים בכל קבוצה
  onCounts: Record<string, number>;
  offCounts: Record<string, number>;
  // קבוצה דולקת = יש בה לפחות שעון אחד דלוק
  isOn: Record<string, boolean>;
  onPressGroup: (group: string) => void;
  // לחיצה על האייקון: מכבה/מדליקה את שעוני הקבוצה
  onToggleGroup: (group: string) => void;
}

// שם ארוך נחתך אחרי 10 תווים ומסתיים ב-...
const MAX_NAME_CHARS = 10;
function shortName(name: string) {
  const chars = Array.from(name);
  return chars.length > MAX_NAME_CHARS ? chars.slice(0, MAX_NAME_CHARS).join('') + '...' : name;
}

// שורת הקבוצות בראש המסך (גוללת לצדדים כשיש הרבה קבוצות).
// בכל כרטיסייה: שם הקבוצה, ומתחתיו כמה שעונים דלוקים (פעמון) וכמה כבויים (פעמון מחוק)
export default function GroupChips({ groups, onCounts, offCounts, isOn, onPressGroup, onToggleGroup }: GroupChipsProps) {
  const { colors } = useAppTheme();
  if (groups.length === 0) return null;

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {groups.map(group => {
          const on = !!isOn[group];
          const onCount = onCounts[group] ?? 0;
          const offCount = offCounts[group] ?? 0;
          return (
            <Pressable
              key={group}
              onPress={() => onPressGroup(group)}
              accessibilityRole="button"
              accessibilityLabel={group}
              style={({ pressed }) => [styles.chip, { backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 }]}
            >
              <Pressable
                onPress={() => onToggleGroup(group)}
                hitSlop={10}
                accessibilityRole="switch"
                accessibilityState={{ checked: on }}
                accessibilityLabel={group}
              >
                <Ionicons name={on ? 'alarm' : 'alarm-outline'} size={24} color={on ? colors.accent : colors.textSecondary} />
              </Pressable>
              <View style={styles.texts}>
                <Text style={[styles.name, { color: on ? colors.text : colors.textSecondary }]} numberOfLines={1}>{shortName(group)}</Text>
                <View style={styles.countsRow}>
                  <View style={styles.countItem}>
                    <Ionicons name="notifications" size={13} color={colors.textSecondary} />
                    <Text style={[styles.countText, { color: colors.textSecondary }]}>{onCount}</Text>
                  </View>
                  <View style={styles.countItem}>
                    <Ionicons name="notifications-off-outline" size={13} color={colors.textSecondary} />
                    <Text style={[styles.countText, { color: colors.textSecondary }]}>{offCount}</Text>
                  </View>
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingTop: 16, paddingBottom: 10 },
  content: { paddingHorizontal: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', borderRadius: 22, paddingVertical: 10, paddingHorizontal: 16, marginEnd: 10 },
  texts: { marginStart: 10 },
  name: { fontSize: 16, fontWeight: '600' },
  countsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  countItem: { flexDirection: 'row', alignItems: 'center', marginEnd: 12 },
  countText: { fontSize: 13, fontWeight: '600', marginStart: 4 },
});
