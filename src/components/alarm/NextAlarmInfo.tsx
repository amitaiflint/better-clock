import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAppTheme } from '../../constants/appTheme';
import { useAlarmStore } from '../../store/alarmStore';
import { describeNextAlarm } from '../../utils/nextAlarm';

// בראש המסך הראשי, בגדול: "השעון הבא הוא בשעה X" ומתחתיו "בעוד X שעות ו-Y דקות"
export default function NextAlarmInfo() {
  const { colors } = useAppTheme();
  const { alarms } = useAlarmStore();
  const [now, setNow] = useState(() => new Date());

  // מתעדכן כל כמה שניות, כך שהספירה לאחור נשארת מדויקת
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const info = useMemo(() => describeNextAlarm(alarms, now), [alarms, now]);

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.title, { color: info.subtitle ? colors.text : colors.textSecondary }]} numberOfLines={1} adjustsFontSizeToFit>{info.title}</Text>
      {info.subtitle ? <Text style={[styles.subtitle, { color: colors.accent }]} numberOfLines={1} adjustsFontSizeToFit>{info.subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 4, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 21, fontWeight: '600', marginTop: 6, textAlign: 'center' },
});
