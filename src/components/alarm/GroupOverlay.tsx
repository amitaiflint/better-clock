import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AlarmListScreen from './AlarmListScreen';
import { t, isRTL } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { useAlarmStore, buildEntries, sortEntries, refreshExpired } from '../../store/alarmStore';

interface GroupOverlayProps {
  group: string | null;               // הקבוצה הפתוחה (null = סגור)
  onClose: () => void;
  onGroupSaved: (group: string) => void;
}

// מסך הקבוצה. הוא לא מסך נפרד בניווט אלא שכבה שמחליקה מעל המסך הראשי (בלי מעבר מסכים של המערכת),
// כך שהכניסה והחזרה חלקות והמסך הראשי נשאר במקומו כל הזמן, בלי הבהוב ובלי טעינה מחדש.
export default function GroupOverlay({ group, onClose, onGroupSaved }: GroupOverlayProps) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const { alarms } = useAlarmStore();
  // בעברית השכבה נכנסת מהצד השני
  const offX = isRTL ? -width : width;
  const slide = useRef(new Animated.Value(offX)).current;
  // הקבוצה שמוצגת בפועל. נשארת עד סוף אנימציית הסגירה
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (group !== null) {
      setShown(group);
      refreshExpired();
      Animated.timing(slide, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else {
      Animated.timing(slide, { toValue: offX, duration: 240, easing: Easing.in(Easing.cubic), useNativeDriver: true })
        .start(({ finished }) => { if (finished) setShown(null); });
    }
  }, [group, slide, offX]);

  const inGroup = useMemo(
    () => (shown === null ? [] : sortEntries(buildEntries(alarms).filter(e => e.alarm.group === shown))),
    [alarms, shown],
  );

  if (shown === null) return null;

  return (
    <Animated.View
      style={[styles.overlay, { backgroundColor: colors.background, transform: [{ translateX: slide }] }]}
      pointerEvents={group === null ? 'none' : 'auto'}
    >
      <View style={[styles.header, { backgroundColor: colors.chrome, borderBottomColor: colors.chromeBorder }]}>
        <Pressable onPress={onClose} hitSlop={12} style={styles.backBtn} accessibilityRole="button" accessibilityLabel={t('cancel')}>
          <Ionicons name={isRTL ? 'chevron-forward' : 'chevron-back'} size={26} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{shown}</Text>
      </View>
      <AlarmListScreen
        key={shown}
        entries={inGroup}
        defaultGroup={shown}
        emptyTitle={t('emptyGroup')}
        emptyHint={t('noAlarmsHint')}
        onGroupSaved={onGroupSaved}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 },
  header: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  title: { flex: 1, fontSize: 18, fontWeight: '600', marginStart: 4 },
});
