import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import AlarmListScreen from '../../components/alarm/AlarmListScreen';
import GroupChips from '../../components/alarm/GroupChips';
import GroupOverlay from '../../components/alarm/GroupOverlay';
import NextAlarmInfo from '../../components/alarm/NextAlarmInfo';
import { t, useLanguage } from '../../constants/translations';
import { Alarm } from '../../utils/alarmFormat';
import { useAlarmStore, buildEntries, sortEntries, refreshExpired, toggleGroup } from '../../store/alarmStore';

export type { Alarm };

// הטקסטים נבנים מחדש כשמחליפים שפה בהגדרות
export default function AlarmScreen() {
  const lang = useLanguage();
  return <AlarmScreenContent key={lang} />;
}

function AlarmScreenContent() {
  const { alarms, groups } = useAlarmStore();
  // הקבוצה הפתוחה (מסך הקבוצה הוא שכבה מעל המסך הזה)
  const [openGroup, setOpenGroup] = useState<string | null>(null);

  // תאריכים שעברו מתעדכנים בכל פעם שחוזרים למסך
  useFocusEffect(useCallback(() => { refreshExpired(); }, []));

  // כפתור החזרה של אנדרואיד סוגר קודם את מסך הקבוצה
  useEffect(() => {
    if (openGroup === null) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setOpenGroup(null); return true; });
    return () => sub.remove();
  }, [openGroup]);

  const { ungrouped, onCounts, offCounts, isOn, total } = useMemo(() => {
    const onCounts: Record<string, number> = {};
    const offCounts: Record<string, number> = {};
    for (const a of alarms) {
      if (!a.group) continue;
      const target = a.isEnabled ? onCounts : offCounts;
      target[a.group] = (target[a.group] ?? 0) + 1;
    }
    // קבוצה דולקת אם יש בה שעון דלוק; אם כל השעונים כבויים (גם ידנית) היא כבויה
    const isOn: Record<string, boolean> = {};
    for (const g of groups) isOn[g] = (onCounts[g] ?? 0) > 0;
    return { ungrouped: sortEntries(buildEntries(alarms).filter(e => !e.alarm.group)), onCounts, offCounts, isOn, total: alarms.length };
  }, [alarms, groups]);

  return (
    <View style={{ flex: 1 }}>
      <AlarmListScreen
        entries={ungrouped}
        onGroupSaved={setOpenGroup}
        header={
          <>
            <NextAlarmInfo />
            <GroupChips
              groups={groups}
              onCounts={onCounts}
              offCounts={offCounts}
              isOn={isOn}
              onToggleGroup={toggleGroup}
              onPressGroup={setOpenGroup}
            />
          </>
        }
        emptyTitle={total === 0 ? t('noAlarms') : undefined}
        emptyHint={total === 0 ? t('noAlarmsHint') : undefined}
      />
      <GroupOverlay group={openGroup} onClose={() => setOpenGroup(null)} onGroupSaved={setOpenGroup} />
    </View>
  );
}
