import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import CustomSwitch from './CustomSwitch';
import { t } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { Alarm, formatClockParts } from '../../utils/alarmFormat';

export const FOLLOWER_ROW_HEIGHT = 64;
export const GUTTER_WIDTH = 44;

interface AlarmFollowerRowProps {
  alarm: Alarm;
  position: number;        // המקום בשרשרת (הראשון = 1, ולכן כאן מ-2)
  selected: boolean;
  onPress: () => void;
  onLongPress: () => void;
  onToggle: () => void;
}

// שורה של שעון בשרשרת (אחרי הראשון): שעה, שם, ומתג. משמאל (או מימין, בעברית) הקו שמחבר בין השעונים
export default function AlarmFollowerRow({ alarm, position, selected, onPress, onLongPress, onToggle }: AlarmFollowerRowProps) {
  const { colors } = useAppTheme();
  const { time, suffix } = formatClockParts(alarm.hour, alarm.minute);
  const name = alarm.label.trim();
  const dim = alarm.isEnabled ? 1 : 0.5;

  return (
    <View style={styles.row}>
      <View style={styles.gutter}>
        <View style={[styles.line, { backgroundColor: colors.dividerStrong }]} />
        <View style={[styles.dot, { backgroundColor: alarm.isEnabled ? colors.accent : colors.textSecondary }]} />
      </View>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={350}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={`${time} ${suffix} ${name}`}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: selected ? colors.selectedBg : colors.surface,
            borderColor: selected ? colors.selectedBorder : 'transparent',
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <View style={[styles.timeBlock, { opacity: dim }]}>
          <Text style={[styles.time, { color: colors.text }]} numberOfLines={1}>{time}</Text>
          {suffix !== '' && <Text style={[styles.suffix, { color: colors.text }]}>{suffix}</Text>}
        </View>
        <View style={[styles.texts, { opacity: dim }]}>
          <Text style={[styles.name, { color: name ? colors.text : colors.textSecondary }]} numberOfLines={1}>{name || t('alarm')}</Text>
          <Text style={[styles.position, { color: colors.textSecondary }]} numberOfLines={1}>{t('chainPosition').replace('{n}', String(position))}</Text>
        </View>
        <CustomSwitch value={alarm.isEnabled} onValueChange={onToggle} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: FOLLOWER_ROW_HEIGHT, flexDirection: 'row', alignItems: 'center' },
  gutter: { width: GUTTER_WIDTH, height: '100%', alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', top: 0, bottom: 0, width: 2, borderRadius: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  card: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeBlock: { flexDirection: 'row', alignItems: 'baseline', marginEnd: 14 },
  time: { fontSize: 24, fontWeight: '600', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  suffix: { fontSize: 12, fontWeight: '600', marginStart: 3 },
  texts: { flex: 1, marginEnd: 10 },
  name: { fontSize: 15, fontWeight: '500' },
  position: { fontSize: 12, marginTop: 1 },
});
