import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Switch, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AddAlarmModal from '../../components/alarm/AddAlarmModal';
import { t, tArray, isRTL } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { Alarm, AlarmData, formatAlarmTime } from '../../utils/alarmFormat';

export type { Alarm };

// אותיות הימים לפי שפת האפליקציה
const DAYS = tArray('days');

export default function AlarmScreen() {
  const { colors } = useAppTheme();
  const bgColor = colors.background;
  const cardBg = colors.surface;
  const textColor = colors.text;
  const subTextColor = colors.textSecondary;
  const accentColor = colors.accent;

  const [alarms, setAlarms] = useState<Alarm[]>([]);
  // הקבוצות הראשוניות בשפת האפליקציה
  const [groups, setGroups] = useState<string[]>(() => tArray('defaultGroups'));
  const [isModalVisible, setIsModalVisible] = useState(false);

  const toggleAlarm = (id: string) => {
    setAlarms(prev => prev.map(a => a.id === id ? { ...a, isEnabled: !a.isEnabled } : a));
  };

  const deleteAlarm = (id: string) => {
    setAlarms(prev => prev.filter(a => a.id !== id));
  };

  const handleSaveAlarm = (alarmData: AlarmData) => {
    setAlarms(prev => [...prev, { id: Date.now().toString(), isEnabled: true, ...alarmData }]);

    const group = alarmData.group;
    if (group) {
      setGroups(prev => (prev.includes(group) ? prev : [...prev, group]));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: bgColor, direction: isRTL ? 'rtl' : 'ltr' }]}>
      <FlatList
        data={alarms}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View style={[styles.alarmCard, { backgroundColor: cardBg }]}>
            <View style={styles.alarmHeader}>
              <View style={styles.timeRow}>
                {/* הטקסט מתכווץ כדי שלא ידחוף את המתג מחוץ למסך במסכים צרים (למשל תאריך מלא או טווח של חזרה לפי שעה) */}
                <Text
                  style={[styles.timeText, { color: item.isEnabled ? textColor : subTextColor }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}
                >
                  {formatAlarmTime(item)}
                </Text>
                {item.group && (
                  <View style={styles.groupBadge}>
                    <Text style={styles.groupText} numberOfLines={1}>{item.group}</Text>
                  </View>
                )}
              </View>
              <Switch
                value={item.isEnabled}
                onValueChange={() => toggleAlarm(item.id)}
                trackColor={{ false: colors.switchOff, true: accentColor }}
              />
            </View>
            <View style={styles.alarmDetails}>
              <Text style={{ fontSize: 16, color: textColor }}>{item.label}</Text>
              <Text style={{ fontSize: 13, color: subTextColor, marginTop: 4 }}>
                {item.isOneTime ? t('deleteAfterRinging') : item.repeatDays.map(d => DAYS[d]).join(' \u2022 ')}
              </Text>
            </View>
            <Pressable onPress={() => deleteAlarm(item.id)} style={styles.deleteBtn} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('delete')}>
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>
        )}
      />

      <Pressable style={[styles.fab, { backgroundColor: accentColor }]} onPress={() => setIsModalVisible(true)} accessibilityRole="button" accessibilityLabel={t('addAlarm')}>
        <Ionicons name="add" size={32} color="#FFF" />
      </Pressable>

      <AddAlarmModal
        visible={isModalVisible}
        onClose={() => setIsModalVisible(false)}
        onSave={handleSaveAlarm}
        globalGroups={groups}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, paddingTop: 10 },
  alarmCard: { borderRadius: 16, padding: 16, marginBottom: 12, position: 'relative' },
  alarmHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeRow: { flex: 1, flexDirection: 'row', alignItems: 'center', marginEnd: 12 },
  timeText: { fontSize: 38, fontWeight: 'bold', flexShrink: 1 },
  groupBadge: { backgroundColor: '#007AFF22', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginStart: 10, maxWidth: 110, flexShrink: 0 },
  groupText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },
  alarmDetails: { marginTop: 8 },
  // מיקום לוגי (start / end): בעברית הכפתורים עוברים לצד השני
  deleteBtn: { position: 'absolute', bottom: 12, start: 16, padding: 4 },
  fab: { position: 'absolute', bottom: 24, end: 24, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },
});
