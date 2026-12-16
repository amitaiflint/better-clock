import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AlarmCard from './AlarmCard';
import AlarmFollowerRow, { GUTTER_WIDTH } from './AlarmFollowerRow';
import { t } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { Alarm, formatDuration } from '../../utils/alarmFormat';
import type { AlarmEntry } from '../../store/alarmStore';

interface AlarmChainItemProps {
  entry: AlarmEntry;
  expanded: boolean;
  selectedIds: string[];
  onToggleExpanded: () => void;
  onPressAlarm: (alarm: Alarm) => void;
  onLongPressAlarm: (alarm: Alarm) => void;
  onToggleAlarm: (alarm: Alarm) => void;
  onAddFollower: () => void;
}

const DIFF_HEIGHT = 28;
const ADD_HEIGHT = 44;

// שעון ברשימה: כרטיס השעון הראשון, ואם יש אחריו שעונים בשרשרת, אקורדיון שנפתח מתחתיו.
// בין שעון לשעון מופיע ההפרש ביניהם (+X דקות), והקו בצד מחבר את כולם
export default function AlarmChainItem({ entry, expanded, selectedIds, onToggleExpanded, onPressAlarm, onLongPressAlarm, onToggleAlarm, onAddFollower }: AlarmChainItemProps) {
  const { colors } = useAppTheme();
  const { alarm, followers } = entry;
  // שרשרת של חזרה לפי שעה לא נתמכת
  const canChain = !alarm.interval;

  return (
    <View style={styles.item}>
      <AlarmCard
        alarm={alarm}
        selected={selectedIds.includes(alarm.id)}
        onPress={() => onPressAlarm(alarm)}
        onLongPress={() => onLongPressAlarm(alarm)}
        onToggle={() => onToggleAlarm(alarm)}
        chainCount={followers.length}
        chainExpanded={expanded}
        onChainPress={onToggleExpanded}
        onChainAdd={canChain && followers.length === 0 ? onAddFollower : undefined}
      />

      {expanded && followers.length > 0 && (
        <View>
          {followers.map((f, i) => (
            <View key={f.id}>
              {/* ההפרש מהשעון הקודם */}
              <View style={styles.diffRow}>
                <View style={styles.gutter}>
                  <View style={[styles.line, { backgroundColor: colors.dividerStrong }]} />
                </View>
                <Text style={[styles.diffText, { color: colors.textSecondary }]}>+{formatDuration((f.chainOffset ?? 0) * 60)}</Text>
              </View>
              <AlarmFollowerRow
                alarm={f}
                position={i + 2}
                selected={selectedIds.includes(f.id)}
                onPress={() => onPressAlarm(f)}
                onLongPress={() => onLongPressAlarm(f)}
                onToggle={() => onToggleAlarm(f)}
              />
            </View>
          ))}
          {/* הוספת שעון נוסף בסוף השרשרת */}
          <View style={styles.addRow}>
            <View style={styles.gutter}>
              <View style={[styles.line, { backgroundColor: colors.dividerStrong, bottom: '50%' }]} />
              <Ionicons name="add-circle" size={18} color={colors.textSecondary} />
            </View>
            <Pressable onPress={onAddFollower} hitSlop={8} accessibilityRole="button" style={styles.addBtn}>
              <Text style={[styles.addText, { color: colors.textSecondary }]}>{t('chainAdd')}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { marginBottom: 10 },
  diffRow: { height: DIFF_HEIGHT, flexDirection: 'row', alignItems: 'center' },
  gutter: { width: GUTTER_WIDTH, height: '100%', alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 2, borderRadius: 1 },
  diffText: { fontSize: 12, fontWeight: '700' },
  addRow: { height: ADD_HEIGHT, flexDirection: 'row', alignItems: 'center' },
  addBtn: { flex: 1, justifyContent: 'center', height: '100%' },
  addText: { fontSize: 14, fontWeight: '600' },
});
