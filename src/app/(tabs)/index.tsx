import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Switch, Pressable, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AddAlarmModal from '../../components/alarm/AddAlarmModal';
import { t } from '../../constants/translations';

const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

export interface Alarm {
  id: string;
  time: string;
  label: string;
  isEnabled: boolean;
  repeatDays: number[];
  group?: string;
  isOneTime: boolean;
  isVibrate: boolean;
  ringtone: string;
}

export default function AlarmScreen() {
  const isDark = useColorScheme() === 'dark';
  const bgColor = isDark ? '#000000' : '#F2F2F7';
  const cardBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const subTextColor = isDark ? '#8E8E93' : '#8E8E93';
  const accentColor = '#007AFF';

  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [groups, setGroups] = useState<string[]>(['בוקר', 'עבודה']);
  const [isModalVisible, setIsModalVisible] = useState(false);

  const toggleAlarm = (id: string) => {
    setAlarms(alarms.map(a => a.id === id ? { ...a, isEnabled: !a.isEnabled } : a));
  };

  const deleteAlarm = (id: string) => {
    setAlarms(alarms.filter(a => a.id !== id));
  };

  const handleSaveAlarm = (alarmData: any) => {
    setAlarms([...alarms, { id: Date.now().toString(), isEnabled: true, ...alarmData }]);
    
    if (alarmData.group && !groups.includes(alarmData.group)) {
      setGroups([...groups, alarmData.group]);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <FlatList
        data={alarms}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        renderItem={({ item }) => (
          <View style={[styles.alarmCard, { backgroundColor: cardBg }]}>
            <View style={styles.alarmHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={[styles.timeText, { color: item.isEnabled ? textColor : subTextColor }]}>
                  {item.time}
                </Text>
                {item.group && (
                  <View style={styles.groupBadge}>
                    <Text style={styles.groupText}>{item.group}</Text>
                  </View>
                )}
              </View>
              <Switch 
                value={item.isEnabled} 
                onValueChange={() => toggleAlarm(item.id)}
                trackColor={{ false: isDark ? '#39393D' : '#E5E5EA', true: '#007AFF' }}
              />
            </View>
            <View style={styles.alarmDetails}>
              <Text style={{ fontSize: 16, color: textColor }}>{item.label}</Text>
              <Text style={{ fontSize: 13, color: subTextColor, marginTop: 4 }}>
                {item.isOneTime ? t('deleteAfterRinging') : item.repeatDays.map(d => DAYS[d]).join(' • ')}
              </Text>
            </View>
            <Pressable onPress={() => deleteAlarm(item.id)} style={styles.deleteBtn}>
              <Ionicons name="trash-outline" size={18} color="#FF3B30" />
            </Pressable>
          </View>
        )}
      />

      <Pressable style={[styles.fab, { backgroundColor: accentColor }]} onPress={() => setIsModalVisible(true)}>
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
  timeText: { fontSize: 38, fontWeight: 'bold' },
  groupBadge: { backgroundColor: '#007AFF22', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, marginLeft: 10 },
  groupText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },
  alarmDetails: { marginTop: 8 },
  deleteBtn: { position: 'absolute', bottom: 12, left: 16, padding: 4 },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },
});