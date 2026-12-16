import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, BackHandler } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AddAlarmModal from './AddAlarmModal';
import AlarmChainItem from './AlarmChainItem';
import { t, isRTL } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { Alarm, AlarmData, ChainContext } from '../../utils/alarmFormat';
import { useAlarmStore, addAlarm, addChainAlarm, updateAlarm, toggleAlarm, deleteAlarms } from '../../store/alarmStore';
import type { AlarmEntry } from '../../store/alarmStore';

interface AlarmListScreenProps {
  entries: AlarmEntry[];           // כבר מסוננים וממוינים. כל פריט: שעון ראשי והשעונים שאחריו בשרשרת
  header?: React.ReactNode;        // למשל שורת הקבוצות
  defaultGroup?: string | null;    // קבוצה שנבחרת מראש בשעון חדש (במסך של קבוצה)
  emptyTitle?: string;             // טקסט כשהרשימה ריקה (אם לא מוגדר, לא מוצג כלום)
  emptyHint?: string;
  bottomInset?: number;            // מרווח תחתון, למסכים שאין בהם תפריט טאבים
  // נשמר שעון ששייך לקבוצה אחרת מזו שמוצגת: המסך שמעליו צריך לעבור לקבוצה הזו
  onGroupSaved?: (group: string) => void;
}

// הגוף המשותף של מסך השעונים הראשי ושל מסך הקבוצה: הרשימה, כפתור ה-+, מסך ההוספה/עריכה ומצב בחירה למחיקה.
// מחיקה: לחיצה ארוכה על שעון מכניסה למצב בחירה (אפשר לבחור עוד שעונים בלחיצה),
// ובתחתית המסך מופיע פח. אין הודעת אישור או ביטול.
export default function AlarmListScreen({ entries, header, defaultGroup = null, emptyTitle, emptyHint, bottomInset = 0, onGroupSaved }: AlarmListScreenProps) {
  const { colors } = useAppTheme();
  const { loaded, groups, alarms: allAlarms } = useAlarmStore();
  const [modalVisible, setModalVisible] = useState(false);
  // השעון שנערך כרגע (null = הוספה), וההקשר אם זה שעון בשרשרת. משתנים רק בפתיחה, כך שהכותרת לא מתחלפת תוך כדי סגירה
  const [editing, setEditing] = useState<Alarm | null>(null);
  const [chain, setChain] = useState<ChainContext | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  // השרשראות הפתוחות (לפי מזהה השעון הראשון)
  const [expanded, setExpanded] = useState<string[]>([]);

  // רק שעונים שעדיין קיימים (גם שעונים בתוך שרשרת סגורה)
  const selectedIds = selected.filter(id => allAlarms.some(a => a.id === id));
  const selecting = selectedIds.length > 0;

  // כפתור "חזרה" של אנדרואיד סוגר את מצב הבחירה
  useEffect(() => {
    if (!selecting) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { setSelected([]); return true; });
    return () => sub.remove();
  }, [selecting]);

  const openAdd = () => { setEditing(null); setChain(null); setModalVisible(true); };
  const openEdit = (alarm: Alarm) => { setEditing(alarm); setChain(null); setModalVisible(true); };

  // שעון חדש בסוף שרשרת. נפתח מסך עם בורר "כמה זמן אחרי השעון הקודם"
  const openAddFollower = (entry: AlarmEntry) => {
    const last = entry.followers.length > 0 ? entry.followers[entry.followers.length - 1] : entry.alarm;
    const cumulative = entry.followers.reduce((sum, f) => sum + (f.chainOffset ?? 0), 0);
    setEditing(null);
    setChain({ head: entry.alarm, previous: last, position: entry.followers.length + 2, previousCumulative: cumulative });
    setExpanded(prev => (prev.includes(entry.alarm.id) ? prev : [...prev, entry.alarm.id]));
    setModalVisible(true);
  };
  // עריכה של שעון בשרשרת (אחרי הראשון)
  const openEditFollower = (entry: AlarmEntry, alarm: Alarm) => {
    const i = entry.followers.findIndex(f => f.id === alarm.id);
    const previous = i <= 0 ? entry.alarm : entry.followers[i - 1];
    const cumulative = entry.followers.slice(0, Math.max(i, 0)).reduce((sum, f) => sum + (f.chainOffset ?? 0), 0);
    setEditing(alarm);
    setChain({ head: entry.alarm, previous, position: i + 2, previousCumulative: cumulative });
    setModalVisible(true);
  };
  const toggleExpanded = (id: string) => {
    setExpanded(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const toggleSelected = (id: string) => {
    setSelected(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const handleDelete = () => {
    deleteAlarms(selectedIds);
    setSelected([]);
  };

  const handleSave = (data: AlarmData, offsetMinutes?: number) => {
    // שעון בשרשרת: ההפרש מהשעון הקודם נשמר, והשעה עצמה נגזרת מהשעון הראשון
    if (chain) {
      if (editing) updateAlarm(editing.id, data, offsetMinutes);
      else addChainAlarm(chain.head.id, data, offsetMinutes ?? 5);
      return;
    }
    if (editing) updateAlarm(editing.id, data);
    else addAlarm(data);

    // שעון ששייך לקבוצה: עוברים ישר למסך של הקבוצה (אם לא כבר נמצאים בה)
    if (data.group && data.group !== defaultGroup) onGroupSaved?.(data.group);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background, direction: isRTL ? 'rtl' : 'ltr' }]}>
      {header}
      {loaded && (
        <FlatList
          data={entries}
          keyExtractor={item => item.alarm.id}
          contentContainerStyle={styles.listContent}
          extraData={[selectedIds, expanded]}
          renderItem={({ item }) => (
            <AlarmChainItem
              entry={item}
              expanded={expanded.includes(item.alarm.id)}
              selectedIds={selectedIds}
              onToggleExpanded={() => toggleExpanded(item.alarm.id)}
              onPressAlarm={alarm => {
                if (selecting) toggleSelected(alarm.id);
                else if (alarm.chainParentId) openEditFollower(item, alarm);
                else openEdit(alarm);
              }}
              onLongPressAlarm={alarm => toggleSelected(alarm.id)}
              onToggleAlarm={alarm => toggleAlarm(alarm.id)}
              onAddFollower={() => openAddFollower(item)}
            />
          )}
          ListEmptyComponent={emptyTitle ? (
            <View style={styles.empty}>
              <Ionicons name="alarm-outline" size={56} color={colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>{emptyTitle}</Text>
              {emptyHint ? <Text style={[styles.emptyHint, { color: colors.textSecondary }]}>{emptyHint}</Text> : null}
            </View>
          ) : undefined}
        />
      )}

      {selecting ? (
        <View style={[styles.selectionBar, { bottom: 20 + bottomInset, backgroundColor: colors.surface, borderColor: colors.dividerStrong }]}>
          <Pressable onPress={() => setSelected([])} hitSlop={8} style={styles.barBtn} accessibilityRole="button" accessibilityLabel={t('cancel')}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.barText, { color: colors.text }]}>{t('selectedCount').replace('{n}', String(selectedIds.length))}</Text>
          <Pressable onPress={handleDelete} hitSlop={8} style={styles.barBtn} accessibilityRole="button" accessibilityLabel={t('delete')}>
            <Ionicons name="trash-outline" size={24} color={colors.danger} />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.fabWrap, { bottom: 24 + bottomInset }]}>
          <Pressable style={[styles.fab, { backgroundColor: colors.accent }]} onPress={openAdd} accessibilityRole="button" accessibilityLabel={t('addAlarm')}>
            <Ionicons name="add" size={32} color="#FFF" />
          </Pressable>
        </View>
      )}

      <AddAlarmModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={handleSave}
        globalGroups={groups}
        initialAlarm={editing}
        chain={chain}
        defaultGroup={defaultGroup}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 110, flexGrow: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginTop: 12 },
  emptyHint: { fontSize: 14, marginTop: 4 },
  // מיקום לוגי (end): בעברית הכפתור עובר לצד השני
  fabWrap: { position: 'absolute', end: 24 },
  fab: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  selectionBar: {
    position: 'absolute',
    start: 16,
    end: 16,
    height: 56,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
  },
  barBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  barText: { fontSize: 16, fontWeight: '600' },
});
