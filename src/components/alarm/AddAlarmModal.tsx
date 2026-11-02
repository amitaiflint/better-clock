import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  useColorScheme,
  View,
} from 'react-native';
import { currentLang, t, tArray } from '../../constants/translations';
import CustomSwitch from './CustomSwitch';
import WheelPicker from './WheelPicker';

const SCREEN_WIDTH = Dimensions.get('window').width;

interface AddAlarmModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (alarmData: any) => void;
  globalGroups: string[];
}

export default function AddAlarmModal({ visible, onClose, onSave, globalGroups }: AddAlarmModalProps) {
  const isDark = useColorScheme() === 'dark';
  const isRTL = currentLang === 'he';
  
  const cardBg = isDark ? '#121212' : '#F2F2F7';
  const sectionBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const disabledBg = isDark ? '#151517' : '#E8E8ED';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const subTextColor = isDark ? '#8E8E93' : '#8E8E93';
  const accentColor = '#007AFF';

  const daysArray = tArray('days');
  const defaultRingtones = [t('defaultRingtone'), t('wavesRingtone'), t('classicRingtone'), t('spotifyRingtone')];

  const [localGroups, setLocalGroups] = useState<string[]>([]);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [newGroupModalVisible, setNewGroupModalVisible] = useState(false);
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  
  // תאריך ספציפי
  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [isDateActive, setIsDateActive] = useState(false);
  const [selDay, setSelDay] = useState(1);
  const [selMonth, setSelMonth] = useState(1);
  const [selYear, setSelYear] = useState(2026);

  const [is12Hour, setIs12Hour] = useState(false);
  const [hour, setHour] = useState(8);
  const [minute, setMinute] = useState(0);
  const [minuteStep, setMinuteStep] = useState<5 | 1>(5);
  const [isAm, setIsAm] = useState(true);
  const prevAbsoluteHourIndex = useRef<number | undefined>(undefined);

  // חזרה לפי שעה
  const [intervalModalVisible, setIntervalModalVisible] = useState(false);
  const [isIntervalActive, setIsIntervalActive] = useState(false);
  const [intStartH, setIntStartH] = useState(8);
  const [intStartM, setIntStartM] = useState(0);
  const [intStartMStep, setIntStartMStep] = useState<5 | 1>(5);
  const [intEndH, setIntEndH] = useState(20);
  const [intEndM, setIntEndM] = useState(0);
  const [intEndMStep, setIntEndMStep] = useState<5 | 1>(5);
  const [intStepH, setIntStepH] = useState(1);
  const [intStepM, setIntStepM] = useState(30);
  const [intStepMStep, setIntStepMStep] = useState<5 | 1>(5);
  const [intStepS, setIntStepS] = useState(0);
  const [intStepSStep, setIntStepSStep] = useState<5 | 1>(5);

  const [label, setLabel] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [isOneTime, setIsOneTime] = useState(false);
  const [isVibrate, setIsVibrate] = useState(true);
  const [ringtone, setRingtone] = useState(defaultRingtones[0]);
  const [repeatDays, setRepeatDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [newGroupName, setNewGroupName] = useState('');

  const panY = useRef(new Animated.Value(0)).current;
  const repeatDaysRef = useRef(repeatDays);
  const swipeModeRef = useRef<'select' | 'deselect' | null>(null);
  const lastIndexRef = useRef<number | null>(null);

  useEffect(() => { setIs12Hour(!!new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12); }, []);
  useEffect(() => { if (visible) { panY.setValue(0); setLocalGroups(globalGroups); } }, [visible, globalGroups]);
  useEffect(() => { repeatDaysRef.current = repeatDays; }, [repeatDays]);

  const hoursData = is12Hour ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i);
  const hours24Data = Array.from({ length: 24 }, (_, i) => i);
  const mins1Data = Array.from({ length: 60 }, (_, i) => i);
  const mins5Data = Array.from({ length: 12 }, (_, i) => i * 5);
  const daysNumData = Array.from({ length: 31 }, (_, i) => i + 1);
  const monthsNumData = Array.from({ length: 12 }, (_, i) => i + 1);
  const yearsNumData = [2026, 2027, 2028, 2029, 2030];
  
  const toggleStep = (currentValue: number, currentStep: 5 | 1, setStep: (v: 5 | 1) => void, setValue: (v: number) => void) => {
    if (currentStep === 5) {
      setStep(1);
    } else {
      let rounded = Math.round(currentValue / 5) * 5;
      if (rounded === 60) rounded = 0;
      setValue(rounded);
      setStep(5);
    }
  };

  // לוגיקה חכמה לשינוי AM/PM במעבר 12-01
  const handleHourChange = (newHour: number, absoluteIndex?: number) => {
    if (is12Hour && absoluteIndex !== undefined && prevAbsoluteHourIndex.current !== undefined) {
      const prevBlock = Math.floor(prevAbsoluteHourIndex.current / 12);
      const newBlock = Math.floor(absoluteIndex / 12);
      if (Math.abs(newBlock - prevBlock) % 2 !== 0) {
        setIsAm(prev => !prev);
      }
    }
    setHour(newHour);
    prevAbsoluteHourIndex.current = absoluteIndex;
  };

  const modalPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gestureState) => gestureState.dy > 10 && Math.abs(gestureState.dx) < 20,
      onPanResponderMove: (_, gestureState) => { if (gestureState.dy > 0) panY.setValue(gestureState.dy); },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 120) Animated.timing(panY, { toValue: 800, duration: 250, useNativeDriver: true }).start(() => resetAndClose());
        else Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
      },
    })
  ).current;

  const daysPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderGrant: (e) => {
        const dayIdx = getDayIndexFromX(e.nativeEvent.pageX);
        if (dayIdx !== null) {
          swipeModeRef.current = repeatDaysRef.current.includes(dayIdx) ? 'deselect' : 'select';
          lastIndexRef.current = dayIdx;
          applyDayChange(dayIdx, swipeModeRef.current);
        }
      },
      onPanResponderMove: (e) => {
        const currIdx = getDayIndexFromX(e.nativeEvent.pageX);
        if (currIdx !== null && lastIndexRef.current !== null && swipeModeRef.current !== null) {
          const start = lastIndexRef.current;
          if (start !== currIdx) {
            const step = currIdx > start ? 1 : -1;
            let currentDays = [...repeatDaysRef.current];
            let changed = false;
            for (let i = start; i !== currIdx + step; i += step) {
              if (swipeModeRef.current === 'select' && !currentDays.includes(i)) {
                currentDays.push(i); changed = true;
              } else if (swipeModeRef.current === 'deselect' && currentDays.includes(i)) {
                currentDays = currentDays.filter(d => d !== i); changed = true;
              }
            }
            if (changed) {
              currentDays.sort();
              setRepeatDays(currentDays);
            }
            lastIndexRef.current = currIdx;
          }
        }
      },
      onPanResponderRelease: () => {
        swipeModeRef.current = null;
        lastIndexRef.current = null;
      },
    })
  ).current;

  const getDayIndexFromX = (pageX: number): number | null => {
    const padding = 20;
    const dayWidth = (SCREEN_WIDTH - padding * 2) / 7;
    const relativeX = pageX - padding;
    if (relativeX < 0 || relativeX > SCREEN_WIDTH - padding * 2) return null;
    let indexFromLeft = Math.floor(relativeX / dayWidth);
    indexFromLeft = Math.max(0, Math.min(6, indexFromLeft));
    return 6 - indexFromLeft;
  };

  const applyDayChange = (dayIdx: number, mode: 'select' | 'deselect') => {
    setRepeatDays(prev => {
      if (mode === 'select' && !prev.includes(dayIdx)) return [...prev, dayIdx].sort();
      if (mode === 'deselect' && prev.includes(dayIdx)) return prev.filter(d => d !== dayIdx);
      return prev;
    });
  };

  const resetAndClose = () => {
    setHour(8); setMinute(0); setMinuteStep(5); setLabel(''); setSelectedGroup(null);
    setIsOneTime(false); setIsVibrate(true); setRingtone(defaultRingtones[0]);
    setRepeatDays([0, 1, 2, 3, 4]); setNewGroupName('');
    setIsIntervalActive(false); setIsDateActive(false);
    prevAbsoluteHourIndex.current = undefined;
    onClose();
  };

  const handleSave = () => {
    let timeStr = "";
    if (isDateActive) {
      timeStr = `${selDay}/${selMonth}/${selYear} ${hour.toString().padStart(2,'0')}:${minute.toString().padStart(2,'0')}`;
    } else if (isIntervalActive) {
      timeStr = `${intStartH.toString().padStart(2,'0')}:${intStartM.toString().padStart(2,'0')} - ${intEndH.toString().padStart(2,'0')}:${intEndM.toString().padStart(2,'0')} (${intStepH}h ${intStepM}m)`;
    } else {
      let finalHour = hour;
      if (is12Hour) {
        if (isAm && finalHour === 12) finalHour = 0;
        if (!isAm && finalHour < 12) finalHour += 12;
      }
      timeStr = `${finalHour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
    }
    
    onSave({
      time: timeStr,
      label: label.trim() || t('alarm'),
      repeatDays: isDateActive ? [] : repeatDays,
      group: selectedGroup || undefined,
      isOneTime: (repeatDays.length === 0 && !isIntervalActive && !isDateActive) ? isOneTime : false,
      isVibrate,
      ringtone
    });
    resetAndClose();
  };

  // השבתה של המחיקה רלוונטית רק אם יש ימי חזרה וזה לא שעון למועד מוגדר
  const isRecurring = repeatDays.length > 0 && !isIntervalActive && !isDateActive;
  const isTomorrow = intEndH < intStartH || (intEndH === intStartH && intEndM < intStartM);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={resetAndClose} transparent={true}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
          <Animated.View style={[styles.modalContainer, { backgroundColor: cardBg, transform: [{ translateY: panY }] }]}>
            
            <View {...modalPanResponder.panHandlers} style={styles.dragHandleAreaWrapper}>
              <View style={styles.dragHandleArea}>
                <View style={styles.dragIndicator} />
              </View>
              <View style={styles.header}>
                <Pressable onPress={resetAndClose} hitSlop={15}><Text style={{ color: accentColor, fontSize: 18 }}>{t('cancel')}</Text></Pressable>
                <Text style={[styles.headerTitle, { color: textColor }]}>{t('addAlarm')}</Text>
                <Pressable onPress={handleSave} hitSlop={15}><Text style={{ color: accentColor, fontSize: 18, fontWeight: 'bold' }}>{t('save')}</Text></Pressable>
              </View>
            </View>

            {/* אזור הגלגלות וה-AM/PM */}
            <View style={styles.pickerRow}>
              <View style={styles.wheelsCenter}>
                <WheelPicker data={hoursData} selectedValue={hour} onValueChange={handleHourChange} textColor={textColor} />
                <Text style={[styles.colon, { color: textColor }]}>:</Text>
                <WheelPicker key={`min-wheel-${minuteStep}`} data={minuteStep === 5 ? mins5Data : mins1Data} selectedValue={minute} onValueChange={setMinute} textColor={textColor} onPressCenter={() => toggleStep(minute, minuteStep, setMinuteStep, setMinute)} />
              </View>

              {is12Hour && (
                <View style={[styles.amPmContainer, isRTL ? { left: 20 } : { right: 20 }]}>
                  <Pressable onPress={() => setIsAm(true)} style={[styles.amPmBtn, isAm ? styles.amPmBtnActive : styles.amPmBtnInactive]}><Text style={[styles.amPmText, isAm ? styles.amPmTextActive : styles.amPmTextInactive]}>AM</Text></Pressable>
                  <Pressable onPress={() => setIsAm(false)} style={[styles.amPmBtn, !isAm ? styles.amPmBtnActive : styles.amPmBtnInactive]}><Text style={[styles.amPmText, !isAm ? styles.amPmTextActive : styles.amPmTextInactive]}>PM</Text></Pressable>
                </View>
              )}
            </View>

            {/* אייקונים ושליטה מעל הימים */}
            <View style={styles.daysControlRow}>
              <Pressable style={styles.iconBtn} onPress={() => setDateModalVisible(true)}>
                <Ionicons name="calendar-outline" size={24} color={isDateActive ? accentColor : subTextColor} />
              </Pressable>
              
              <Pressable style={styles.actionBtnDaily} onPress={() => { setRepeatDays(repeatDays.length === daysArray.length ? [] : [0, 1, 2, 3, 4, 5, 6]); setIsDateActive(false); }}>
                <Text style={styles.actionBtnText}>{repeatDays.length === daysArray.length ? t('oneTime') : t('daily')}</Text>
              </Pressable>
            </View>

            <View {...daysPanResponder.panHandlers} style={styles.daysRow}>
              {daysArray.map((day, index) => {
                const isActive = repeatDays.includes(index) && !isDateActive;
                return (
                  <View key={index} style={[styles.dayCircle, { backgroundColor: isActive ? accentColor : sectionBg }]}>
                    <Text style={{ color: isActive ? '#FFF' : textColor, fontSize: 14, fontWeight: 'bold' }}>{day}</Text>
                  </View>
                );
              })}
            </View>

            <View style={[styles.hourlyContainer, isRTL ? { alignItems: 'flex-start' } : { alignItems: 'flex-end' }]}>
              <Pressable style={[styles.actionBtnSmall, isIntervalActive && styles.actionBtnActive]} onPress={() => setIntervalModalVisible(true)}>
                <Text style={[styles.actionBtnSmallText, isIntervalActive && { color: '#FFF' }]}>{isIntervalActive ? t('hourlyActive') : t('hourlyRepeat')}</Text>
              </Pressable>
            </View>

            <View style={[styles.settingsBlock, { backgroundColor: sectionBg }]}>
              <View style={[styles.optionRow, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]}>
                <Text style={{ color: textColor, fontSize: 16 }}>{t('name')}</Text>
                <TextInput style={[styles.inlineInput, { color: subTextColor }]} placeholder={t('enterName')} placeholderTextColor={subTextColor} value={label} onChangeText={setLabel} textAlign="right" />
              </View>

              <Pressable style={[styles.optionRow, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => setRingtoneModalVisible(true)}>
                <Text style={{ color: textColor, fontSize: 16 }}>{t('ringtone')}</Text>
                <View style={styles.optionRight}><Text style={{ color: subTextColor }}>{ringtone}</Text><Ionicons name="chevron-forward" size={20} color={subTextColor} /></View>
              </Pressable>
              
              <View style={[styles.optionRow, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]}>
                <Text style={{ color: textColor, fontSize: 16 }}>{t('vibrate')}</Text>
                <CustomSwitch value={isVibrate} onValueChange={setIsVibrate} />
              </View>
              
              <View style={[styles.optionRow, { borderBottomColor: 'transparent', backgroundColor: isRecurring ? disabledBg : 'transparent' }]}>
                <Text style={{ color: textColor, fontSize: 16, opacity: isRecurring ? 0.4 : 1 }}>{t('deleteAfterRinging')}</Text>
                <CustomSwitch disabled={isRecurring} value={isRecurring ? false : isOneTime} onValueChange={setIsOneTime} />
              </View>
            </View>

            <Pressable style={[styles.groupBtn, { backgroundColor: sectionBg }]} onPress={() => setGroupModalVisible(true)}>
              <Ionicons name="folder-outline" size={20} color={accentColor} />
              <Text style={{ color: accentColor, fontSize: 16, fontWeight: '600', marginLeft: 8 }}>
                {selectedGroup ? `${t('groupPrefix')}${selectedGroup}` : t('addGroup')}
              </Text>
            </Pressable>

            {/* --- פופאפ תזכורת חזרתית --- */}
            <Modal visible={intervalModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setIntervalModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg, paddingBottom: 25 }]} onPress={(e) => e.stopPropagation()}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => { setIsIntervalActive(false); setIntervalModalVisible(false); }}><Text style={{ color: '#FF3B30', fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('hourlyRepeat')}</Text>
                    <Pressable style={{flex: 1, alignItems: 'flex-end'}} onPress={() => { setIsIntervalActive(true); setIntervalModalVisible(false); setIsDateActive(false); }}><Text style={{ color: accentColor, fontSize: 16, fontWeight: 'bold' }}>{t('confirm')}</Text></Pressable>
                  </View>
                  
                  <View style={styles.intervalTable}>
                    <View style={styles.intervalTimesRow}>
                      <View style={styles.intervalCol}>
                        <Text style={[styles.intervalPopupLabel, { color: textColor }]}>{t('startTime')}</Text>
                        <View style={styles.intervalPopupWheels}>
                          <WheelPicker itemHeight={38} fontSize={22} data={hours24Data} selectedValue={intStartH} onValueChange={setIntStartH} textColor={textColor} />
                          <Text style={[styles.colonSmall, { color: textColor }]}>:</Text>
                          <WheelPicker key={`start-m-${intStartMStep}`} itemHeight={38} fontSize={22} data={intStartMStep === 5 ? mins5Data : mins1Data} selectedValue={intStartM} onValueChange={setIntStartM} textColor={textColor} onPressCenter={() => toggleStep(intStartM, intStartMStep, setIntStartMStep, setIntStartM)} />
                        </View>
                      </View>
                      <View style={styles.intervalCol}>
                        <Text style={[styles.intervalPopupLabel, { color: textColor }]}>
                          {t('endTime')}
                          {isTomorrow && <Text style={{ color: accentColor, fontSize: 12 }}> {t('tomorrow')}</Text>}
                        </Text>
                        <View style={styles.intervalPopupWheels}>
                          <WheelPicker itemHeight={38} fontSize={22} data={hours24Data} selectedValue={intEndH} onValueChange={setIntEndH} textColor={textColor} />
                          <Text style={[styles.colonSmall, { color: textColor }]}>:</Text>
                          <WheelPicker key={`end-m-${intEndMStep}`} itemHeight={38} fontSize={22} data={intEndMStep === 5 ? mins5Data : mins1Data} selectedValue={intEndM} onValueChange={setIntEndM} textColor={textColor} onPressCenter={() => toggleStep(intEndM, intEndMStep, setIntEndMStep, setIntEndM)} />
                        </View>
                      </View>
                    </View>
                    
                    <View style={styles.intervalRowBottom}>
                      <Text style={[styles.intervalPopupLabel, { color: textColor, marginBottom: 5 }]}>{t('interval')}</Text>
                      <View style={styles.intervalPopupWheels}>
                        <WheelPicker itemHeight={38} fontSize={22} data={hours24Data} selectedValue={intStepH} onValueChange={setIntStepH} textColor={textColor} />
                        <Text style={[styles.colonSmall, { color: textColor }]}>:</Text>
                        <WheelPicker key={`step-m-${intStepMStep}`} itemHeight={38} fontSize={22} data={intStepMStep === 5 ? mins5Data : mins1Data} selectedValue={intStepM} onValueChange={setIntStepM} textColor={textColor} onPressCenter={() => toggleStep(intStepM, intStepMStep, setIntStepMStep, setIntStepM)} />
                        <Text style={[styles.colonSmall, { color: textColor }]}>:</Text>
                        <WheelPicker key={`step-s-${intStepSStep}`} itemHeight={38} fontSize={22} data={intStepSStep === 5 ? mins5Data : mins1Data} selectedValue={intStepS} onValueChange={setIntStepS} textColor={textColor} onPressCenter={() => toggleStep(intStepS, intStepSStep, setIntStepSStep, setIntStepS)} />
                      </View>
                    </View>
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            {/* --- פופאפ תאריך ספציפי --- */}
            <Modal visible={dateModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setDateModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={(e) => e.stopPropagation()}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => { setIsDateActive(false); setDateModalVisible(false); }}><Text style={{ color: '#FF3B30', fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('specificDate')}</Text>
                    <Pressable style={{flex: 1, alignItems: 'flex-end'}} onPress={() => { setIsDateActive(true); setDateModalVisible(false); setRepeatDays([]); setIsIntervalActive(false); }}><Text style={{ color: accentColor, fontSize: 16, fontWeight: 'bold' }}>{t('confirm')}</Text></Pressable>
                  </View>
                  
                  <View style={[styles.intervalPopupWheels, { justifyContent: 'center' }]}>
                     <WheelPicker itemHeight={45} fontSize={24} data={daysNumData} selectedValue={selDay} onValueChange={setSelDay} textColor={textColor} />
                     <Text style={[styles.colonSmall, { color: textColor, marginHorizontal: 5 }]}>/</Text>
                     <WheelPicker itemHeight={45} fontSize={24} data={monthsNumData} selectedValue={selMonth} onValueChange={setSelMonth} textColor={textColor} />
                     <Text style={[styles.colonSmall, { color: textColor, marginHorizontal: 5 }]}>/</Text>
                     <WheelPicker itemHeight={45} fontSize={24} data={yearsNumData} selectedValue={selYear} onValueChange={setSelYear} textColor={textColor} />
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            {/* --- פופאפים נוספים --- */}
            <Modal visible={groupModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setGroupModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={(e) => e.stopPropagation()}>
                  <Text style={[styles.popupTitle, { color: textColor }]}>{t('selectGroup')}</Text>
                  <ScrollView style={{ maxHeight: 200 }}>
                    <Pressable style={[styles.popupOption, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => { setSelectedGroup(null); setGroupModalVisible(false); }}>
                      <Text style={{ color: textColor, fontSize: 16 }}>{t('noGroup')}</Text>
                      {selectedGroup === null && <Ionicons name="checkmark" size={24} color={accentColor} />}
                    </Pressable>
                    {localGroups.map((g, idx) => (
                      <Pressable key={g} style={[styles.popupOption, idx === localGroups.length - 1 && { borderBottomWidth: 0 }, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => { setSelectedGroup(g); setGroupModalVisible(false); }}>
                        <Text style={{ color: textColor, fontSize: 16 }}>{g}</Text>
                        {selectedGroup === g && <Ionicons name="checkmark" size={24} color={accentColor} />}
                      </Pressable>
                    ))}
                  </ScrollView>
                  <View style={{ borderTopWidth: 1, borderTopColor: isDark ? '#333' : '#E5E5EA', paddingTop: 15, marginTop: 5 }}>
                    <Pressable style={styles.newGroupActionBtn} onPress={() => { setGroupModalVisible(false); setNewGroupModalVisible(true); }}>
                      <Text style={{ color: accentColor, fontSize: 16, fontWeight: 'bold' }}>+ {t('newGroup')}</Text>
                    </Pressable>
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={newGroupModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setNewGroupModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={(e) => e.stopPropagation()}>
                  <Text style={[styles.popupTitle, { color: textColor }]}>{t('newGroup')}</Text>
                  <TextInput style={[styles.newGroupInput, { color: textColor, borderColor: accentColor }]} autoFocus placeholder={t('newGroupPlaceholder')} placeholderTextColor={subTextColor} value={newGroupName} onChangeText={setNewGroupName} textAlign="right" />
                  <Pressable style={[styles.saveBtn, { backgroundColor: accentColor }]} onPress={() => {
                    const trimmed = newGroupName.trim();
                    if (trimmed && !localGroups.includes(trimmed)) setLocalGroups([...localGroups, trimmed]);
                    setSelectedGroup(trimmed);
                    setNewGroupModalVisible(false);
                  }}>
                    <Text style={{ color: '#FFF', fontSize: 16, fontWeight: 'bold' }}>{t('confirm')}</Text>
                  </Pressable>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={ringtoneModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setRingtoneModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={(e) => e.stopPropagation()}>
                  <Text style={[styles.popupTitle, { color: textColor }]}>{t('selectRingtone')}</Text>
                  <ScrollView style={{ maxHeight: 250 }}>
                    {defaultRingtones.map((r, idx) => (
                      <Pressable key={r} style={[styles.popupOption, idx === defaultRingtones.length - 1 && { borderBottomWidth: 0 }, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => { setRingtone(r); setRingtoneModalVisible(false); }}>
                        <Text style={{ color: r === ringtone ? accentColor : textColor, fontSize: 16, fontWeight: r === ringtone ? 'bold' : 'normal' }}>{r}</Text>
                        {ringtone === r && <Ionicons name="checkmark" size={24} color={accentColor} />}
                      </Pressable>
                    ))}
                  </ScrollView>
                </Pressable>
              </Pressable>
            </Modal>

          </Animated.View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: { flex: 1, paddingTop: Platform.OS === 'ios' ? 40 : 10, marginTop: Platform.OS === 'ios' ? 0 : 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  dragHandleAreaWrapper: { backgroundColor: 'transparent', zIndex: 10 },
  dragHandleArea: { width: '100%', paddingTop: 10, paddingBottom: 15, alignItems: 'center' },
  dragIndicator: { width: 45, height: 6, backgroundColor: '#8E8E93', borderRadius: 3, opacity: 0.4 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  
  pickerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: 10, width: '100%', position: 'relative' },
  wheelsCenter: { flexDirection: 'row', alignItems: 'center' },
  colon: { fontSize: 40, marginHorizontal: 0, fontWeight: 'bold', marginBottom: 4 },
  colonSmall: { fontSize: 24, marginHorizontal: 2, fontWeight: 'bold', marginBottom: 0 },

  amPmContainer: { position: 'absolute', gap: 8 },
  amPmBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center', backgroundColor: 'transparent' },
  amPmBtnActive: { backgroundColor: '#007AFF22', borderColor: '#007AFF55' },
  amPmBtnInactive: { borderColor: '#8E8E9355' },
  amPmText: { fontSize: 15, fontWeight: 'bold' },
  amPmTextActive: { color: '#007AFF' },
  amPmTextInactive: { color: '#8E8E93' },

  daysControlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: 5 },
  iconBtn: { padding: 4 },
  actionBtnDaily: { paddingVertical: 5, paddingHorizontal: 12, backgroundColor: '#007AFF15', borderColor: '#007AFF40', borderWidth: 1, borderRadius: 16 },
  actionBtnText: { color: '#007AFF', fontSize: 13, fontWeight: 'bold' },

  daysRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 5, direction: 'rtl' },
  dayCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  
  hourlyContainer: { paddingHorizontal: 20, marginTop: 4, marginBottom: 25 },
  actionBtnSmall: { paddingVertical: 4, paddingHorizontal: 10, backgroundColor: '#007AFF08', borderColor: '#007AFF25', borderWidth: 1, borderRadius: 12 },
  actionBtnActive: { backgroundColor: '#007AFF' },
  actionBtnSmallText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },

  settingsBlock: { marginHorizontal: 16, borderRadius: 14, overflow: 'hidden', marginBottom: 25 },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, height: 56, borderBottomWidth: 0.5 },
  optionRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  inlineInput: { flex: 1, fontSize: 16, marginLeft: 20, height: '100%' },
  
  groupBtn: { marginHorizontal: 16, borderRadius: 14, padding: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  newGroupActionBtn: { paddingVertical: 12, backgroundColor: '#007AFF15', borderRadius: 10, alignItems: 'center' },

  popupOverlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  popupContentCenter: { width: '100%', borderRadius: 16, padding: 20, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  
  intervalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center', width: '100%' },
  intervalTable: { width: '100%', alignItems: 'center' },
  intervalTimesRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%', borderBottomWidth: 0.5, borderBottomColor: '#333', paddingBottom: 15, marginBottom: 15 },
  intervalRowBottom: { alignItems: 'center' },
  intervalCol: { alignItems: 'center' },
  intervalPopupLabel: { fontSize: 15, fontWeight: '600', marginBottom: 5 },
  intervalPopupWheels: { flexDirection: 'row', alignItems: 'center' },
  
  popupTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  popupOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 0.5 },
  newGroupInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 20 },
  saveBtn: { paddingVertical: 12, borderRadius: 10, alignItems: 'center' }
});