import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import CustomSwitch from './CustomSwitch';
import { t, tArray } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { Alarm, formatClock, formatClockParts, formatDuration, pad2 } from '../../utils/alarmFormat';

// גובה קבוע לכל הכרטיסים, בלי קשר לכמה מידע יש בשעון. כך הרשימה אחידה וקומפקטית.
export const ALARM_CARD_HEIGHT = 96;
// המרחק של השעה מקצה הכרטיס, והמרחק שלה מהקו המפריד
const EDGE = 16;
const BORDER = 2; // מסגרת שקופה, שנצבעת כשהכרטיס נבחר (כך שהגודל לא זז)

interface AlarmCardProps {
  alarm: Alarm;
  selected: boolean;          // מצב בחירה (למחיקה)
  onPress: () => void;
  onLongPress: () => void;
  onToggle: () => void;
  // שרשרת: כמה שעונים יש אחרי השעון הזה, והאם הם מוצגים. כשאין שעונים אחריו, "+" מוסיף את הראשון
  chainCount?: number;
  chainExpanded?: boolean;
  onChainPress?: () => void;
  onChainAdd?: () => void;
}

// כרטיס שעון:
//  למעלה: שעה | קו מפריד | שם (אם יש, עד שתי שורות, ממורכז אנכית)
//  למטה: שורת מידע אחת לפי סוג השעון (תאריך / חזרה לפי שעה / ימי השבוע / פעם אחת)
//  המתג ממורכז אנכית בכל גובה הכרטיס
export default function AlarmCard({ alarm, selected, onPress, onLongPress, onToggle, chainCount = 0, chainExpanded = false, onChainPress, onChainAdd }: AlarmCardProps) {
  const { colors } = useAppTheme();
  // אותיות הימים לפי שפת האפליקציה
  const DAY_LETTERS = tArray('days');
  const FULL_DAYS = tArray('fullDays');
  const { time, suffix } = formatClockParts(alarm.hour, alarm.minute);
  const name = alarm.label.trim();
  const hasName = name.length > 0;
  // שעון כבוי: התוכן מעומעם
  const dim = alarm.isEnabled ? 1 : 0.5;
  const sound = alarm.soundEnabled !== false;

  const metaRow = (icon: React.ReactNode, text: string, gap = 6) => (
    <View style={styles.metaRow}>
      {icon}
      <Text style={[styles.metaText, { color: colors.textSecondary, marginStart: gap }]} numberOfLines={1}>{text}</Text>
    </View>
  );
  const metaIcon = (icon: React.ComponentProps<typeof Ionicons>['name'], text: string) =>
    metaRow(<Ionicons name={icon} size={15} color={colors.textSecondary} />, text);

  let meta: React.ReactNode;
  if (alarm.date) {
    const d = new Date(alarm.date.year, alarm.date.month - 1, alarm.date.day);
    meta = metaIcon('calendar-outline', `${FULL_DAYS[d.getDay()]}, ${pad2(alarm.date.day)}/${pad2(alarm.date.month)}/${alarm.date.year}`);
  } else if (alarm.interval) {
    const text = t('intervalDesc')
      .replace('{interval}', formatDuration(alarm.interval.stepSeconds))
      .replace('{start}', formatClock(alarm.hour, alarm.minute))
      .replace('{end}', formatClock(alarm.interval.endHour, alarm.interval.endMinute));
    meta = metaIcon('repeat-outline', text);
  } else if (alarm.repeatDays.length === 7) {
    meta = metaIcon('repeat-outline', t('daily'));
  } else if (alarm.repeatDays.length > 0) {
    // כל ימי השבוע תמיד מוצגים: נבחר = מודגש (כחול כשהשעון דלוק, אפור עם קו תחתון כשכבוי), לא נבחר = אפור רגיל
    meta = (
      <View style={styles.daysRow}>
        {DAY_LETTERS.map((letter, i) => {
          const chosen = alarm.repeatDays.includes(i);
          return (
            <View key={i} style={styles.dayCell}>
              <Text
                style={{
                  fontSize: 15,
                  lineHeight: 18,
                  fontWeight: chosen ? '700' : '400',
                  color: chosen && alarm.isEnabled ? colors.accent : colors.textSecondary,
                }}
              >
                {letter}
              </Text>
              {/* שעון כבוי: קו קטן מתחת לימים שנבחרו, כדי שיהיה ברור איזה ימים אלה */}
              <View style={[styles.dayUnderline, { backgroundColor: chosen && !alarm.isEnabled ? colors.textSecondary : 'transparent' }]} />
            </View>
          );
        })}
      </View>
    );
  } else {
    meta = metaRow(<MaterialCommunityIcons name="numeric-1-circle-outline" size={16} color={colors.textSecondary} />, t('oneTime'), 3);
  }

  return (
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
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={[styles.timeBlock, { opacity: dim }]}>
            <Text style={[styles.time, { color: colors.text }]} numberOfLines={1}>{time}</Text>
            {suffix !== '' && <Text style={[styles.suffix, { color: colors.text }]}>{suffix}</Text>}
          </View>

          {hasName && (
            <>
              <View style={[styles.divider, { backgroundColor: colors.dividerStrong, opacity: dim }]} />
              <View style={[styles.nameBlock, { opacity: dim }]}>
                <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>{name}</Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.bottomRow}>
          <View style={[styles.metaBlock, { opacity: dim }]}>{meta}</View>
          {chainCount > 0 ? (
            <Pressable
              onPress={onChainPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityState={{ expanded: chainExpanded }}
              style={[styles.chainPill, { backgroundColor: colors.textSecondary + '22' }]}
            >
              <Ionicons name="link-outline" size={14} color={colors.textSecondary} />
              <Text style={[styles.chainCount, { color: colors.textSecondary }]}>{chainCount}</Text>
              <Ionicons name={chainExpanded ? 'chevron-up' : 'chevron-down'} size={14} color={colors.textSecondary} />
            </Pressable>
          ) : onChainAdd ? (
            <Pressable onPress={onChainAdd} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('chainAddShort')} style={styles.chainAdd}>
              <Ionicons name="add-circle-outline" size={22} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* המתג ממורכז אנכית בכרטיס, והחיווי על ההשתקה תלוי מתחתיו (בלי להזיז את המתג) */}
      <View style={styles.switchWrap}>
        <CustomSwitch value={alarm.isEnabled} onValueChange={onToggle} />
        <View style={[styles.soundStatus, { opacity: dim }]} accessible accessibilityLabel={sound ? (alarm.isVibrate ? 'sound and vibration' : 'sound only') : (alarm.isVibrate ? 'vibration only' : 'muted')}>
          {alarm.isVibrate && !sound && <MaterialCommunityIcons name="vibrate" size={15} color={colors.textSecondary} />} 
          {!sound && !alarm.isVibrate && <MaterialCommunityIcons name="volume-off" size={15} color={colors.textSecondary} />}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    height: ALARM_CARD_HEIGHT,
    borderRadius: 20,
    borderWidth: BORDER,
    paddingHorizontal: EDGE - BORDER,
    flexDirection: 'row',
    alignItems: 'center',
  },
  content: { flex: 1, marginEnd: 12, justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', height: 56 },
  timeBlock: { flexDirection: 'row', alignItems: 'baseline' },
  time: { fontSize: 28, fontWeight: '600', letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  suffix: { fontSize: 13, fontWeight: '600', marginStart: 4 },
  divider: { width: 1, height: 30, marginHorizontal: EDGE },
  nameBlock: { flex: 1, justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '500', lineHeight: 20 },
  bottomRow: { flexDirection: 'row', alignItems: 'center', height: 24 },
  metaBlock: { flex: 1, marginEnd: 8, justifyContent: 'center' },
  metaRow: { flexDirection: 'row', alignItems: 'center' },
  metaText: { fontSize: 14, marginStart: 6, flexShrink: 1 },
  daysRow: { flexDirection: 'row' },
  dayCell: { width: 22, alignItems: 'center' },
  chainPill: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: 12, paddingHorizontal: 8, height: 24 },
  chainCount: { fontSize: 13, fontWeight: '700' },
  chainAdd: { height: 24, justifyContent: 'center' },
  dayUnderline: { width: 10, height: 1.5, borderRadius: 1, marginTop: 1 },
  switchWrap: { width: 51, height: 27 },
  soundStatus: { position: 'absolute', top: 31, start: 0, end: 0, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 3 },
});
