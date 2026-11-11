import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Keyboard,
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
import { currentLang, t, tArray, uses24HourClock } from '../../constants/translations';
import CustomSwitch from './CustomSwitch';
import WheelPicker from './WheelPicker';

const SCREEN_WIDTH = Dimensions.get('window').width;
const SCREEN_HEIGHT = Dimensions.get('window').height;

interface AddAlarmModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (alarmData: any) => void;
  globalGroups: string[];
}

// מנהל את מצב ה-AM/PM של גלגל שעות במצב 12 שעות.
// הערך נשמר גם ב-ref כדי שמטפלי הגלילה תמיד יקראו את הערך העדכני ביותר.
function useAmPm(initial: boolean) {
  const [isAm, setIsAmState] = useState(initial);
  const isAmRef = useRef(initial);

  const set = (value: boolean) => {
    isAmRef.current = value;
    setIsAmState(value);
  };

  // נקרא תוך כדי גלילה כשהגלגל חוצה את הגבול בין 11 ל-12 (כל חציה מחליפה AM <-> PM)
  const flipOnCross = (delta: number) => {
    if (Math.abs(delta) % 2 === 1) set(!isAmRef.current);
  };

  return { isAm, isAmRef, set, flipOnCross };
}

// 5400 -> "1h 30m"
const formatDuration = (totalSec: number) => {
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  return `${h ? h + 'h ' : ''}${m ? m + 'm ' : ''}${sec ? sec + 's' : ''}`.trim();
};

interface CalendarDayProps {
  dayNum: number;
  isSel: boolean;
  isToday: boolean;
  accentColor: string;
  textColor: string;
  gapColor: string;
  onPress: () => void;
}

// יום בודד בלוח השנה. היום הנוכחי = טבעת, תאריך נבחר = עיגול מלא (ושניהם יחד = עיגול מלא בתוך טבעת).
// הכל בנוי מעיגולים מלאים בגודל קבוע (בלי borderWidth) ועם collapsable={false},
// והקומפוננטה מקבלת key שמשתנה עם המצב - כך אין עדכון של View קיים והעיגולים תמיד נשארים עגולים.
function CalendarDay({ dayNum, isSel, isToday, accentColor, textColor, gapColor, onPress }: CalendarDayProps) {
  const disc = (
    <View collapsable={false} style={[styles.calDayDisc, isSel && { backgroundColor: accentColor }]}>
      <Text style={{ color: isSel ? '#FFF' : isToday ? accentColor : textColor, fontWeight: isSel || isToday ? 'bold' : 'normal', fontSize: 16 }}>
        {dayNum}
      </Text>
    </View>
  );

  return (
    <Pressable style={styles.calCell} onPress={onPress}>
      {isToday ? (
        <View collapsable={false} style={[styles.calTodayOuter, { backgroundColor: accentColor }]}>
          <View collapsable={false} style={[styles.calTodayInner, { backgroundColor: gapColor }]}>
            {disc}
          </View>
        </View>
      ) : disc}
    </Pressable>
  );
}

export default function AddAlarmModal({ visible, onClose, onSave, globalGroups }: AddAlarmModalProps) {
  const isDark = useColorScheme() === 'dark';
  const isRTL = currentLang === 'he';
  const is24Hour = uses24HourClock;
  
  const cardBg = isDark ? '#121212' : '#F2F2F7';
  const sectionBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const disabledBg = isDark ? '#151517' : '#E8E8ED';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const subTextColor = isDark ? '#8E8E93' : '#8E8E93';
  const accentColor = '#007AFF';
  const dividerColor = isDark ? '#333' : '#E5E5EA';
  // גוון עדין להודעות שגיאה (במקום אדום חזק)
  const softErrorColor = isDark ? '#E8928A' : '#C4605A';

  const daysArray = tArray('days');
  const fullDaysArray = tArray('fullDays');
  const defaultRingtones = [t('defaultRingtone'), t('wavesRingtone'), t('classicRingtone'), t('spotifyRingtone')];

  const [hour, setHour] = useState(new Date().getHours());
  const [minute, setMinute] = useState(0);
  const [minuteStep, setMinuteStep] = useState<5 | 1>(5);
  const mainAm = useAmPm(hour < 12);
  const isAm = mainAm.isAm;

  // בכל פתיחה של המודאל הבורר הראשי מתחיל מהשעה הנוכחית, מעוגלת כלפי מעלה לכפולה של 5 דקות.
  // כלפי מעלה (ולא לקרוב ביותר) כדי שהשעה לא תהיה קודם לעכשיו, אחרת היא הייתה מסומנת "מחר" בחזרה לפי שעה.
  // העדכון נעשה תוך כדי רינדור (ולא ב-useEffect) כדי שהגלגלים ייבנו מההתחלה עם הערכים הנכונים, בלי הבהוב.
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      const n = new Date();
      let h = n.getHours();
      let m = Math.ceil(n.getMinutes() / 5) * 5;
      if (m === 60) { m = 0; h = (h + 1) % 24; }
      setHour(h);
      setMinute(m);
      setMinuteStep(5);
      mainAm.set(h < 12);
    }
  }

  const [dateModalVisible, setDateModalVisible] = useState(false);
  const [fullDateModalVisible, setFullDateModalVisible] = useState(false);
  const [isDateActive, setIsDateActive] = useState(false);
  const [calMonth, setCalMonth] = useState(new Date().getMonth());
  const [calYear, setCalYear] = useState(new Date().getFullYear());
  const [selDate, setSelDate] = useState<Date>(new Date());

  const [pickerDay, setPickerDay] = useState(new Date().getDate());
  const [pickerMonth, setPickerMonth] = useState(new Date().getMonth() + 1);
  const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

  const [intervalModalVisible, setIntervalModalVisible] = useState(false);
  const [isIntervalActive, setIsIntervalActive] = useState(false);
  // הרגע שבו נפתח הפופאפ (בדקות מחצות). "מחר" נקבע ביחס אליו, כדי ששעת ההתחלה לא תהפוך למחר אחרי דקה
  const [intervalRefMinutes, setIntervalRefMinutes] = useState<number | null>(null);
  
  const [intStartH, setIntStartH] = useState(8);
  const [intStartM, setIntStartM] = useState(0);
  const startAm = useAmPm(true);
  const intStartIsAm = startAm.isAm;
  const [intStartMStep, setIntStartMStep] = useState<5 | 1>(5);
  
  const [intEndH, setIntEndH] = useState(20);
  const [intEndM, setIntEndM] = useState(0);
  const endAm = useAmPm(false);
  const intEndIsAm = endAm.isAm;
  const [intEndMStep, setIntEndMStep] = useState<5 | 1>(5);
  
  const [intStepH, setIntStepH] = useState(0);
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
  const [localGroups, setLocalGroups] = useState<string[]>([]);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [newGroupModalVisible, setNewGroupModalVisible] = useState(false);
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // הגובה המלא של המודאל (נמדד כשהמקלדת סגורה) - כדי שהמקלדת לא תכווץ את המסך באנדרואיד
  const [modalRootHeight, setModalRootHeight] = useState(0);

  const panY = useRef(new Animated.Value(0)).current;
  const repeatDaysRef = useRef(repeatDays);
  const swipeModeRef = useRef<'select' | 'deselect' | null>(null);
  const lastIndexRef = useRef<number | null>(null);

  const hours24Data = Array.from({ length: 24 }, (_, i) => i);
  const hours12Data = Array.from({ length: 12 }, (_, i) => i === 0 ? 12 : i);
  const displayHoursData = is24Hour ? hours24Data : hours12Data;
  const mins1Data = Array.from({ length: 60 }, (_, i) => i);
  const mins5Data = Array.from({ length: 12 }, (_, i) => i * 5);
  
  const daysInPickerMonth = new Date(pickerYear, pickerMonth, 0).getDate();
  const pickerDaysData = Array.from({ length: daysInPickerMonth }, (_, i) => i + 1);
  const pickerMonthsData = Array.from({ length: 12 }, (_, i) => i + 1);
  const pickerYearsData = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i);

  useEffect(() => { repeatDaysRef.current = repeatDays; }, [repeatDays]);
  
  // איפוס לוח השנה לתאריך של היום בפתיחה ראשונית בלבד
  useEffect(() => { 
    if (visible) { 
      panY.setValue(0); 
      setLocalGroups(globalGroups); 
      
      const today = new Date();
      setSelDate(today);
      setCalMonth(today.getMonth());
      setCalYear(today.getFullYear());
    } else {
      setModalRootHeight(0);
    }
  }, [visible, globalGroups]);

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

  const handleHourChange = (newDisplayVal: number) => {
    if (is24Hour) {
      setHour(newDisplayVal);
    } else {
      // ה-AM/PM כבר התעדכן תוך כדי הגלילה, אז כאן פשוט קוראים את המצב העדכני
      let mappedHour = newDisplayVal === 12 ? 0 : newDisplayVal;
      if (!mainAm.isAmRef.current) mappedHour += 12;
      setHour(mappedHour);
    }
  };

  const handleAmPmToggle = (toAm: boolean) => {
    if (mainAm.isAmRef.current === toAm) return;
    mainAm.set(toAm);
    if (toAm && hour >= 12) setHour(hour - 12);
    else if (!toAm && hour < 12) setHour(hour + 12);
  };

  const getDisplayHour = (h24: number) => {
    if (is24Hour) return h24;
    return h24 % 12 === 0 ? 12 : h24 % 12;
  };

  const openIntervalModal = () => {
    const n = new Date();
    // ההתחלה תמיד לפי הבורר הראשי
    const sH = hour;
    const sM = minute;
    // חזרה חדשה: הסיום שעה אחרי ההתחלה. עריכה של חזרה קיימת: ממשיכים מהסיום שנבחר
    const eH = isIntervalActive ? intEndH : (sH + 1) % 24;
    const eM = isIntervalActive ? intEndM : sM;
    setIntervalRefMinutes(n.getHours() * 60 + n.getMinutes());
    setIntStartH(sH); setIntStartM(sM);
    setIntEndH(eH); setIntEndM(eM);
    // גלגל של קפיצות 5 דקות לא יכול להציג דקה כמו 17, אז עוברים לקפיצות של דקה
    if (sM % 5 !== 0) setIntStartMStep(1);
    if (eM % 5 !== 0) setIntEndMStep(1);
    startAm.set(sH < 12);
    endAm.set(eH < 12);
    setIntervalModalVisible(true);
  };

  const handleIntStartHourChange = (val: number) => {
    if (is24Hour) setIntStartH(val);
    else {
      let h = val === 12 ? 0 : val;
      if (!startAm.isAmRef.current) h += 12;
      setIntStartH(h);
    }
  };

  const handleIntEndHourChange = (val: number) => {
    if (is24Hour) setIntEndH(val);
    else {
      let h = val === 12 ? 0 : val;
      if (!endAm.isAmRef.current) h += 12;
      setIntEndH(h);
    }
  };

  const toggleIntStartAmPm = (toAm: boolean) => {
    if (startAm.isAmRef.current === toAm) return;
    startAm.set(toAm);
    if (toAm && intStartH >= 12) setIntStartH(intStartH - 12);
    else if (!toAm && intStartH < 12) setIntStartH(intStartH + 12);
  };

  const toggleIntEndAmPm = (toAm: boolean) => {
    if (endAm.isAmRef.current === toAm) return;
    endAm.set(toAm);
    if (toAm && intEndH >= 12) setIntEndH(intEndH - 12);
    else if (!toAm && intEndH < 12) setIntEndH(intEndH + 12);
  };

  const confirmIntervalModal = () => {
    if (isIntervalInvalid) return;
    setHour(intStartH); setMinute(intStartM);
    if (intStartM % 5 !== 0) setMinuteStep(1);
    if (!is24Hour) mainAm.set(intStartH < 12);
    setIsIntervalActive(true);
    setIsDateActive(false);
    setRepeatDays([]);
    setIntervalModalVisible(false);
  };

  const resetAndClose = () => {
    setHour(8); setMinute(0); setMinuteStep(5); setLabel(''); setSelectedGroup(null);
    setIsOneTime(false); setIsVibrate(true); setRingtone(defaultRingtones[0]);
    setRepeatDays([0, 1, 2, 3, 4]); 
    setIsIntervalActive(false); setIsDateActive(false);
    mainAm.set(true);
    onClose();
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

  const hasDeadline = isDateActive || isIntervalActive;
  // ה-PanResponder נוצר פעם אחת, אז הוא חייב לקרוא את הערך העדכני דרך ref
  const hasDeadlineRef = useRef(hasDeadline);
  hasDeadlineRef.current = hasDeadline;
  const daysPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !hasDeadlineRef.current,
      onStartShouldSetPanResponderCapture: () => !hasDeadlineRef.current,
      onMoveShouldSetPanResponder: () => !hasDeadlineRef.current,
      onMoveShouldSetPanResponderCapture: () => !hasDeadlineRef.current,
      onPanResponderGrant: (e) => {
        if (hasDeadlineRef.current) return;
        const dayIdx = getDayIndexFromX(e.nativeEvent.pageX);
        if (dayIdx !== null) {
          swipeModeRef.current = repeatDaysRef.current.includes(dayIdx) ? 'deselect' : 'select';
          lastIndexRef.current = dayIdx;
          applyDayChange(dayIdx, swipeModeRef.current);
        }
      },
      onPanResponderMove: (e) => {
        if (hasDeadlineRef.current) return;
        const currIdx = getDayIndexFromX(e.nativeEvent.pageX);
        if (currIdx !== null && lastIndexRef.current !== null && swipeModeRef.current !== null) {
          const start = lastIndexRef.current;
          if (start !== currIdx) {
            const step = currIdx > start ? 1 : -1;
            let currentDays = [...repeatDaysRef.current];
            let changed = false;
            for (let i = start; i !== currIdx + step; i += step) {
              if (swipeModeRef.current === 'select' && !currentDays.includes(i)) { currentDays.push(i); changed = true; } 
              else if (swipeModeRef.current === 'deselect' && currentDays.includes(i)) { currentDays = currentDays.filter(d => d !== i); changed = true; }
            }
            if (changed) { currentDays.sort(); setRepeatDays(currentDays); }
            lastIndexRef.current = currIdx;
          }
        }
      },
      onPanResponderRelease: () => { swipeModeRef.current = null; lastIndexRef.current = null; },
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

  const pad = (num: number) => num.toString().padStart(2, '0');

  const handleSave = () => {
    let timeStr = "";
    if (isDateActive) {
      timeStr = `${pad(selDate.getDate())}/${pad(selDate.getMonth()+1)}/${selDate.getFullYear()} ${hour.toString().padStart(2,'0')}:${minute.toString().padStart(2,'0')}`;
    } else if (isIntervalActive) {
      timeStr = `${intStartH.toString().padStart(2,'0')}:${intStartM.toString().padStart(2,'0')} - ${intEndH.toString().padStart(2,'0')}:${intEndM.toString().padStart(2,'0')} (${intStepH}h ${intStepM}m)`;
    } else {
      timeStr = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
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
  
  // שעה לפי הגדרת השעון בטלפון: 24 שעות (08:00) או 12 שעות עם AM/PM (8:00 AM)
  const formatClock = (h: number, m: number) => {
    if (is24Hour) return `${pad(h)}:${pad(m)}`;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
  };

  const buildIntervalText = () => {
    const intStr = formatDuration(intStepH * 3600 + intStepM * 60 + intStepS);
    return t('intervalDesc')
      .replace('{interval}', intStr)
      .replace('{start}', formatClock(intStartH, intStartM))
      .replace('{end}', formatClock(intEndH, intEndM));
  };

  let statusText = '';
  if (isDateActive) {
    const dayName = fullDaysArray[selDate.getDay()];
    statusText = `${dayName}, ${pad(selDate.getDate())}/${pad(selDate.getMonth()+1)}/${selDate.getFullYear()}`;
  } else if (isIntervalActive) {
    statusText = buildIntervalText();
  }

  const isInfiniteRecurring = repeatDays.length > 0 && !hasDeadline;
  
  const now = new Date();
  const currH = now.getHours();
  const currM = now.getMinutes();
  // המדידה היא מרגע פתיחת הפופאפ ועד 23:59 קדימה: שעה שכבר עברה היום מתייחסת למחר
  const nowMinutes = intervalRefMinutes ?? (currH * 60 + currM);
  const isStartTomorrow = intStartH * 60 + intStartM < nowMinutes;
  const isEndTomorrow = intEndH * 60 + intEndM < nowMinutes;

  // בדיקת תקינות לחזרה לפי שעה
  const intervalSec = intStepH * 3600 + intStepM * 60 + intStepS;
  const startSec = intStartH * 3600 + intStartM * 60 + (isStartTomorrow ? 86400 : 0);
  const endSec = intEndH * 3600 + intEndM * 60 + (isEndTomorrow ? 86400 : 0);
  const rangeSec = endSec - startSec;
  let intervalError: string | null = null;
  if (intervalSec === 0) intervalError = t('intervalZeroError');
  else if (rangeSec <= 0) intervalError = t('intervalEndBeforeStartError');
  else if (intervalSec > rangeSec) intervalError = t('intervalTooLongError').replace('{range}', formatDuration(rangeSec));
  const isIntervalInvalid = intervalError !== null;

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayIndex = new Date(calYear, calMonth, 1).getDay();
  const calendarGrid = Array.from({ length: 42 }, (_, i) => {
    const dayNum = i - firstDayIndex + 1;
    return dayNum > 0 && dayNum <= daysInMonth ? dayNum : null;
  });

  // בורר AM/PM קומפקטי (מתחת לגלגלים) עם אזור לחיצה גדול יותר
  const renderAmPmSegment = (isAmValue: boolean, onChange: (toAm: boolean) => void) => (
    <View style={[styles.amPmSegment, { borderColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
      <Pressable onPress={() => onChange(true)} hitSlop={{ top: 6, bottom: 6 }} style={[styles.amPmSegmentBtn, isAmValue && styles.amPmSegmentBtnActive]}>
        <Text style={[styles.amPmSegmentText, isAmValue && styles.amPmSegmentTextActive]}>AM</Text>
      </Pressable>
      <Pressable onPress={() => onChange(false)} hitSlop={{ top: 6, bottom: 6 }} style={[styles.amPmSegmentBtn, !isAmValue && styles.amPmSegmentBtnActive]}>
        <Text style={[styles.amPmSegmentText, !isAmValue && styles.amPmSegmentTextActive]}>PM</Text>
      </Pressable>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={resetAndClose} transparent={true}>
      {/* המקלדת תפתח מעל המסך (Overlay) בלי לשנות את הפריסה:
          באנדרואיד החלון של ה-Modal מצטמצם כשהמקלדת נפתחת, אז אנחנו מקבעים את הגובה המלא שנמדד כשהמקלדת סגורה */}
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          setModalRootHeight(prev => Math.max(prev, h));
        }}
      >
        <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
          <Animated.View
            style={[
              styles.modalContainer,
              { backgroundColor: cardBg, transform: [{ translateY: panY }] },
              modalRootHeight > 0 && { flex: 0, height: modalRootHeight - (Platform.OS === 'ios' ? 0 : 20) },
            ]}
          >
            
            <View {...modalPanResponder.panHandlers} style={styles.dragHandleAreaWrapper}>
              <View style={styles.dragHandleArea}><View style={styles.dragIndicator} /></View>
              <View style={styles.header}>
                <Pressable onPress={resetAndClose} hitSlop={15}><Text style={{ color: accentColor, fontSize: 18 }}>{t('cancel')}</Text></Pressable>
                <Text style={[styles.headerTitle, { color: textColor }]}>{t('addAlarm')}</Text>
                <Pressable onPress={handleSave} hitSlop={15}><Text style={{ color: accentColor, fontSize: 18, fontWeight: 'bold' }}>{t('save')}</Text></Pressable>
              </View>
            </View>

            <View style={styles.topSection}>
              <View style={[styles.pickerRow, isRTL ? { flexDirection: 'row-reverse' } : { flexDirection: 'row' }]}>
                <View style={styles.sideSpacer} />
                <View style={styles.wheelsCenter}>
                  <WheelPicker data={displayHoursData} selectedValue={getDisplayHour(hour)} onValueChange={handleHourChange} textColor={textColor} onCycleCross={is24Hour ? undefined : mainAm.flipOnCross} />
                  <Text style={[styles.colon, { color: textColor }]}>:</Text>
                  <WheelPicker key={`min-wheel-${minuteStep}`} data={minuteStep === 5 ? mins5Data : mins1Data} selectedValue={minute} onValueChange={setMinute} textColor={textColor} onPressCenter={() => toggleStep(minute, minuteStep, setMinuteStep, setMinute)} />
                </View>
                <View style={styles.sideSpacer}>
                  {!is24Hour && (
                    <View style={[styles.amPmContainer, isRTL ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' }]}>
                      <Pressable onPress={() => handleAmPmToggle(true)} style={[styles.amPmBtn, isAm ? styles.amPmBtnActive : styles.amPmBtnInactive]}><Text style={[styles.amPmText, isAm ? styles.amPmTextActive : styles.amPmTextInactive]}>AM</Text></Pressable>
                      <Pressable onPress={() => handleAmPmToggle(false)} style={[styles.amPmBtn, !isAm ? styles.amPmBtnActive : styles.amPmBtnInactive]}><Text style={[styles.amPmText, !isAm ? styles.amPmTextActive : styles.amPmTextInactive]}>PM</Text></Pressable>
                    </View>
                  )}
                </View>
              </View>

              <View style={[styles.daysControlRow, isRTL ? { flexDirection: 'row-reverse' } : { flexDirection: 'row' }]}>
                <Pressable style={styles.iconBtn} onPress={() => setDateModalVisible(true)}>
                  <Ionicons name="calendar-outline" size={24} color={isDateActive ? accentColor : subTextColor} />
                </Pressable>
                <Pressable style={styles.actionBtnDaily} onPress={() => { setRepeatDays(repeatDays.length === daysArray.length ? [] : [0, 1, 2, 3, 4, 5, 6]); setIsDateActive(false); setIsIntervalActive(false); }}>
                  <Text style={styles.actionBtnText}>{repeatDays.length === daysArray.length ? t('oneTime') : t('daily')}</Text>
                </Pressable>
              </View>
            </View>

            <View {...daysPanResponder.panHandlers} style={[styles.daysRow, hasDeadline && { opacity: 0.3 }]}>
              {daysArray.map((day, index) => {
                const isActive = repeatDays.includes(index) && !hasDeadline;
                return (
                  <View key={index} style={[styles.dayCircle, { backgroundColor: isActive ? accentColor : sectionBg }]}>
                    <Text style={{ color: isActive ? '#FFF' : textColor, fontSize: 14, fontWeight: 'bold' }}>{day}</Text>
                  </View>
                );
              })}
            </View>

            <View style={[styles.middleFlexContainer, isRTL ? { flexDirection: 'row-reverse' } : { flexDirection: 'row' }]}>
               <View style={[styles.statusTextWrapper, isRTL ? { flexDirection: 'row-reverse', paddingLeft: 10 } : { flexDirection: 'row', paddingRight: 10 }]}>
                 {hasDeadline && (
                   <>
                     <Text style={[styles.statusTextInfo, { color: textColor }]} numberOfLines={1} adjustsFontSizeToFit>
                       {statusText}
                     </Text>
                     <Pressable style={styles.trashBtnSmall} onPress={() => { setIsIntervalActive(false); setIsDateActive(false); setRepeatDays([]); }}>
                       <Ionicons name="trash-outline" size={18} color="#FF3B30" />
                     </Pressable>
                   </>
                 )}
               </View>
               <Pressable style={[styles.actionBtnSmall, isIntervalActive && styles.actionBtnActive]} onPress={openIntervalModal}>
                 <Text style={[styles.actionBtnSmallText, isIntervalActive && { color: '#FFF' }]}>{isIntervalActive ? t('hourlyActive') : t('hourlyRepeat')}</Text>
               </Pressable>
            </View>

            <View style={styles.bottomSection}>
              <View style={[styles.settingsBlock, { backgroundColor: sectionBg }]}>
                <View style={[styles.optionRow, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]}>
                  <Text style={{ color: textColor, fontSize: 16 }}>{t('name')}</Text>
                  <TextInput style={[styles.inlineInput, { color: textColor }]} placeholder={t('enterName')} placeholderTextColor={subTextColor} value={label} onChangeText={setLabel} textAlign={isRTL ? 'left' : 'right'} />
                </View>

                <Pressable style={[styles.optionRow, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => setRingtoneModalVisible(true)}>
                  <Text style={{ color: textColor, fontSize: 16 }}>{t('ringtone')}</Text>
                  <View style={styles.optionRight}><Text style={{ color: textColor, fontSize: 16 }}>{ringtone}</Text><Ionicons name="chevron-forward" size={20} color={subTextColor} /></View>
                </Pressable>
                
                <View style={[styles.optionRow, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]}>
                  <Text style={{ color: textColor, fontSize: 16 }}>{t('vibrate')}</Text>
                  <CustomSwitch value={isVibrate} onValueChange={setIsVibrate} />
                </View>
                
                <View style={[styles.optionRow, { borderBottomWidth: 0, backgroundColor: isInfiniteRecurring ? disabledBg : 'transparent' }]}>
                  <Text style={{ color: textColor, fontSize: 16, opacity: isInfiniteRecurring ? 0.4 : 1 }}>{t('deleteAfterRinging')}</Text>
                  <CustomSwitch disabled={isInfiniteRecurring} value={isInfiniteRecurring ? false : isOneTime} onValueChange={setIsOneTime} />
                </View>
              </View>

              <Pressable style={[styles.groupBtn, { backgroundColor: sectionBg }]} onPress={() => setGroupModalVisible(true)}>
                <Ionicons name="folder-outline" size={20} color={accentColor} />
                <Text style={{ color: accentColor, fontSize: 16, fontWeight: '600', marginLeft: 8 }}>
                  {selectedGroup ? `${t('groupPrefix')}${selectedGroup}` : t('addGroup')}
                </Text>
              </Pressable>
            </View>

            <Modal visible={intervalModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setIntervalModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg, paddingBottom: 25 }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => setIntervalModalVisible(false)}><Text style={{ color: '#FF3B30', fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('hourlyRepeat')}</Text>
                    <View style={{flex: 1, alignItems: 'flex-end'}}>
                      <Pressable
                        style={[styles.primaryActionBtn, isIntervalInvalid && { opacity: 0.4 }]}
                        disabled={isIntervalInvalid}
                        onPress={confirmIntervalModal}
                      >
                        <Text style={styles.primaryActionBtnText}>{t('confirm')}</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.intervalTable}>
                    <View style={[styles.intervalTimesRow, { borderBottomColor: dividerColor }, isRTL && { flexDirection: 'row-reverse' }]}>
                      <View style={styles.intervalCol}>
                        <View style={styles.intervalHeaderBox}>
                          <Text style={[styles.intervalPopupLabel, { color: textColor }]}>{t('startTime')}</Text>
                          <View style={styles.tomorrowSlot}>{isStartTomorrow && <Text style={styles.tomorrowText}>{t('tomorrow')}</Text>}</View>
                        </View>
                        <View style={styles.intervalPopupWheels}>
                          <WheelPicker containerWidth={45} itemHeight={38} fontSize={22} data={displayHoursData} selectedValue={getDisplayHour(intStartH)} onValueChange={handleIntStartHourChange} textColor={textColor} onCycleCross={is24Hour ? undefined : startAm.flipOnCross} />
                          <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor }]}>:</Text></View>
                          <WheelPicker key={`start-m-${intStartMStep}`} containerWidth={45} itemHeight={38} fontSize={22} data={intStartMStep === 5 ? mins5Data : mins1Data} selectedValue={intStartM} onValueChange={setIntStartM} textColor={textColor} onPressCenter={() => toggleStep(intStartM, intStartMStep, setIntStartMStep, setIntStartM)} />
                        </View>
                        {!is24Hour && renderAmPmSegment(intStartIsAm, toggleIntStartAmPm)}
                      </View>

                      <View style={styles.intervalCol}>
                        <View style={styles.intervalHeaderBox}>
                          <Text style={[styles.intervalPopupLabel, { color: textColor }]}>{t('endTime')}</Text>
                          <View style={styles.tomorrowSlot}>{isEndTomorrow && <Text style={styles.tomorrowText}>{t('tomorrow')}</Text>}</View>
                        </View>
                        <View style={styles.intervalPopupWheels}>
                          <WheelPicker containerWidth={45} itemHeight={38} fontSize={22} data={displayHoursData} selectedValue={getDisplayHour(intEndH)} onValueChange={handleIntEndHourChange} textColor={textColor} onCycleCross={is24Hour ? undefined : endAm.flipOnCross} />
                          <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor }]}>:</Text></View>
                          <WheelPicker key={`end-m-${intEndMStep}`} containerWidth={45} itemHeight={38} fontSize={22} data={intEndMStep === 5 ? mins5Data : mins1Data} selectedValue={intEndM} onValueChange={setIntEndM} textColor={textColor} onPressCenter={() => toggleStep(intEndM, intEndMStep, setIntEndMStep, setIntEndM)} />
                        </View>
                        {!is24Hour && renderAmPmSegment(intEndIsAm, toggleIntEndAmPm)}
                      </View>
                    </View>

                    <View style={styles.intervalRowBottom}>
                      {/* כותרת מרווח ממורכזת */}
                      <View style={{ width: '100%', alignItems: 'center', marginBottom: 10 }}>
                        <Text style={[styles.intervalPopupLabel, { color: textColor }]}>{t('interval')}</Text>
                      </View>

                      {/* סימטריה מלאה בשורת השעות/דקות/שניות */}
                      <View style={styles.intervalPopupWheelsRelative}>
                        <View style={styles.wheelWithLabel}>
                          <Text style={styles.absLabel}>{t('hoursTitle')}</Text>
                          <WheelPicker containerWidth={55} itemHeight={38} fontSize={22} data={hours24Data} selectedValue={intStepH} onValueChange={setIntStepH} textColor={textColor} />
                        </View>
                        <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor, marginTop: 15 }]}>:</Text></View>
                        <View style={styles.wheelWithLabel}>
                          <Text style={styles.absLabel}>{t('minutesTitle')}</Text>
                          <WheelPicker key={`step-m-${intStepMStep}`} containerWidth={55} itemHeight={38} fontSize={22} data={intStepMStep === 5 ? mins5Data : mins1Data} selectedValue={intStepM} onValueChange={setIntStepM} textColor={textColor} onPressCenter={() => toggleStep(intStepM, intStepMStep, setIntStepMStep, setIntStepM)} />
                        </View>
                        <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor, marginTop: 15 }]}>:</Text></View>
                        <View style={styles.wheelWithLabel}>
                          <Text style={styles.absLabel}>{t('secondsTitle')}</Text>
                          <WheelPicker key={`step-s-${intStepSStep}`} containerWidth={55} itemHeight={38} fontSize={22} data={intStepSStep === 5 ? mins5Data : mins1Data} selectedValue={intStepS} onValueChange={setIntStepS} textColor={textColor} onPressCenter={() => toggleStep(intStepS, intStepSStep, setIntStepSStep, setIntStepS)} />
                        </View>
                      </View>
                    </View>

                    {/* סיכום חי של מה שנבחר, או הודעת שגיאה אם המרווח הוא אפס */}
                    <Text style={[styles.intervalSummary, { color: isIntervalInvalid ? softErrorColor : subTextColor }]} numberOfLines={2}>
                      {intervalError ?? buildIntervalText()}
                    </Text>
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={dateModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setDateModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg, paddingBottom: 20 }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => {
                        setIsDateActive(false); 
                        setDateModalVisible(false);
                    }}>
                      <Text style={{ color: '#FF3B30', fontSize: 16 }}>{t('cancel')}</Text>
                    </Pressable>
                    <Text style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('specificDate')}</Text>
                    <View style={{flex: 1, alignItems: 'flex-end'}}>
                      <Pressable style={styles.primaryActionBtn} onPress={() => { setIsDateActive(true); setIsIntervalActive(false); setRepeatDays([]); setDateModalVisible(false); }}>
                        <Text style={styles.primaryActionBtnText}>{t('confirm')}</Text>
                      </Pressable>
                    </View>
                  </View>
                  
                  <View style={styles.calendarControls}>
                    <Pressable onPress={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(y=>y-1); } else setCalMonth(m=>m-1); }}><Ionicons name="chevron-back" size={24} color={accentColor} /></Pressable>
                    
                    <Pressable onPress={() => {
                        setPickerDay(selDate.getDate());
                        setPickerMonth(calMonth + 1);
                        setPickerYear(calYear);
                        setFullDateModalVisible(true);
                    }}>
                      <Text style={{ fontSize: 18, color: textColor, fontWeight: 'bold' }}>{pad(calMonth+1)} / {calYear}</Text>
                    </Pressable>
                    
                    <Pressable onPress={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(y=>y+1); } else setCalMonth(m=>m+1); }}><Ionicons name="chevron-forward" size={24} color={accentColor} /></Pressable>
                  </View>

                  <View style={styles.calendarGrid}>
                    {daysArray.map((d, i) => <Text key={`h-${i}`} style={[styles.calDayHeader, { color: subTextColor }]}>{d}</Text>)}
                    {calendarGrid.map((dayNum, i) => {
                      if (!dayNum) return <View key={`d-${i}`} style={styles.calCell} />;
                      const isSel = dayNum === selDate.getDate() && calMonth === selDate.getMonth() && calYear === selDate.getFullYear();
                      const isToday = dayNum === now.getDate() && calMonth === now.getMonth() && calYear === now.getFullYear();
                      return (
                        <CalendarDay
                          // ה-key כולל את המצב, כך שבכל שינוי בחירה היום נבנה מחדש מאפס (עיגול תקין)
                          key={`d-${i}-${isSel ? 's' : 'n'}${isToday ? 't' : ''}`}
                          dayNum={dayNum}
                          isSel={isSel}
                          isToday={isToday}
                          accentColor={accentColor}
                          textColor={textColor}
                          gapColor={sectionBg}
                          onPress={() => setSelDate(new Date(calYear, calMonth, dayNum))}
                        />
                      );
                    })}
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={fullDateModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setFullDateModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => setFullDateModalVisible(false)}><Text style={{ color: '#FF3B30', fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('exactDate')}</Text>
                    <View style={{flex: 1, alignItems: 'flex-end'}}>
                      <Pressable style={styles.primaryActionBtn} onPress={() => {
                        setCalYear(pickerYear);
                        setCalMonth(pickerMonth - 1);
                        setSelDate(new Date(pickerYear, pickerMonth - 1, pickerDay));
                        setFullDateModalVisible(false);
                      }}><Text style={styles.primaryActionBtnText}>{t('confirm')}</Text></Pressable>
                    </View>
                  </View>
                  
                  <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 10 }}>
                     <WheelPicker itemHeight={40} fontSize={22} data={pickerDaysData} selectedValue={pickerDay} onValueChange={setPickerDay} textColor={textColor} />
                     <Text style={{ fontSize: 24, marginHorizontal: 10, color: textColor }}>/</Text>
                     <WheelPicker itemHeight={40} fontSize={22} data={pickerMonthsData} selectedValue={pickerMonth} onValueChange={setPickerMonth} textColor={textColor} />
                     <Text style={{ fontSize: 24, marginHorizontal: 10, color: textColor }}>/</Text>
                     <WheelPicker itemHeight={40} fontSize={22} data={pickerYearsData} selectedValue={pickerYear} onValueChange={setPickerYear} textColor={textColor} />
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={groupModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setGroupModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={[styles.popupTitleCenter, { color: textColor }]}>{t('selectGroup')}</Text>
                  <ScrollView style={{ maxHeight: 200 }}>
                    <Pressable style={[styles.popupOption, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => { setSelectedGroup(null); setGroupModalVisible(false); }}>
                      <Text style={{ color: textColor, fontSize: 16 }}>{t('noGroup')}</Text>
                      {selectedGroup === null && <Ionicons name="checkmark" size={24} color={accentColor} />}
                    </Pressable>
                    {localGroups.map((g, idx) => (
                      <Pressable key={g} style={[styles.popupOption, idx === localGroups.length - 1 ? { borderBottomWidth: 0 } : {}, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => { setSelectedGroup(g); setGroupModalVisible(false); }}>
                        <Text style={{ color: textColor, fontSize: 16 }}>{g}</Text>
                        {selectedGroup === g && <Ionicons name="checkmark" size={24} color={accentColor} />}
                      </Pressable>
                    ))}
                  </ScrollView>
                  <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: isDark ? '#444444' : '#C6C6C8', paddingTop: 15, marginTop: 5 }}>
                    <Pressable style={styles.newGroupActionBtn} onPress={() => { setGroupModalVisible(false); setNewGroupModalVisible(true); }}>
                      <Text style={{ color: accentColor, fontSize: 16, fontWeight: 'bold' }}>+ {t('newGroup')}</Text>
                    </Pressable>
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={newGroupModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setNewGroupModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={[styles.popupTitleCenter, { color: textColor }]}>{t('newGroup')}</Text>
                  <TextInput style={[styles.newGroupInput, { color: textColor, borderColor: accentColor }]} autoFocus placeholder={t('newGroupPlaceholder')} placeholderTextColor={subTextColor} value={newGroupName} onChangeText={setNewGroupName} textAlign={isRTL ? 'left' : 'right'} />
                  <Pressable style={styles.primaryActionBtn} onPress={() => {
                    const trimmed = newGroupName.trim();
                    if (trimmed && !localGroups.includes(trimmed)) setLocalGroups([...localGroups, trimmed]);
                    setSelectedGroup(trimmed);
                    setNewGroupModalVisible(false);
                  }}>
                    <Text style={[styles.primaryActionBtnText, { textAlign: 'center' }]}>{t('confirm')}</Text>
                  </Pressable>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal visible={ringtoneModalVisible} transparent animationType="fade">
              <Pressable style={styles.popupOverlayCenter} onPress={() => setRingtoneModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={[styles.popupTitleCenter, { color: textColor }]}>{t('selectRingtone')}</Text>
                  <ScrollView style={{ maxHeight: 250 }}>
                    {defaultRingtones.map((r, idx) => (
                      <Pressable key={r} style={[styles.popupOption, idx === defaultRingtones.length - 1 ? { borderBottomWidth: 0 } : {}, { borderBottomColor: isDark ? '#333' : '#E5E5EA' }]} onPress={() => { setRingtone(r); setRingtoneModalVisible(false); }}>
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
      </View>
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
  
  topSection: { marginTop: '1%' },
  pickerRow: { justifyContent: 'center', alignItems: 'center', marginVertical: 8, width: '100%' },
  sideSpacer: { flex: 1, paddingHorizontal: 15 },
  wheelsCenter: { flexDirection: 'row', alignItems: 'center' },
  colon: { fontSize: 40, marginHorizontal: 0, fontWeight: 'bold', marginBottom: 4 },
  
  amPmContainer: { gap: 8 },
  amPmBtn: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, alignItems: 'center', backgroundColor: 'transparent' },
  amPmBtnActive: { backgroundColor: '#007AFF22', borderColor: '#007AFF55' },
  amPmBtnInactive: { borderColor: '#8E8E9355' },
  amPmText: { fontSize: 15, fontWeight: 'bold' },
  amPmTextActive: { color: '#007AFF' },
  amPmTextInactive: { color: '#8E8E93' },

  daysControlRow: { justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: '1.5%' },
  iconBtn: { padding: 4 },
  actionBtnDaily: { paddingVertical: 5, paddingHorizontal: 12, backgroundColor: '#007AFF15', borderColor: '#007AFF40', borderWidth: 1, borderRadius: 16 },
  actionBtnText: { color: '#007AFF', fontSize: 13, fontWeight: 'bold' },

  daysRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, direction: 'rtl' },
  dayCircle: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  
  middleFlexContainer: { height: SCREEN_HEIGHT * 0.08, paddingHorizontal: 20, justifyContent: 'space-between', alignItems: 'center' },
  statusTextWrapper: { flex: 1, alignItems: 'center', gap: 6 },
  statusTextInfo: { fontSize: 14, fontWeight: '500', opacity: 0.9, flexShrink: 1 },
  trashBtnSmall: { padding: 4, backgroundColor: '#FF3B3015', borderRadius: 6 },
  actionBtnSmall: { paddingVertical: 5, paddingHorizontal: 12, backgroundColor: '#007AFF08', borderColor: '#007AFF25', borderWidth: 1, borderRadius: 12 },
  actionBtnActive: { backgroundColor: '#007AFF' },
  actionBtnSmallText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },

  bottomSection: { flex: 1, paddingBottom: Platform.OS === 'ios' ? 30 : 20 },
  settingsBlock: { flex: 1, marginHorizontal: 16, borderRadius: 14, overflow: 'hidden', marginBottom: 20 },
  
  optionRow: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, borderBottomWidth: 0.5 },
  optionRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  inlineInput: { flex: 1, fontSize: 16, paddingHorizontal: 10, height: '100%' },
  groupBtn: { marginHorizontal: 16, borderRadius: 14, height: 60, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },

  popupOverlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  popupContentCenter: { width: '100%', borderRadius: 16, padding: 20, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  
  primaryActionBtn: { backgroundColor: '#007AFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  primaryActionBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  
  intervalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center', width: '100%' },
  intervalTable: { width: '100%', alignItems: 'center' },
  intervalTimesRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', borderBottomWidth: 0.5, borderBottomColor: '#333', paddingBottom: 15, marginBottom: 15 },
  intervalRowBottom: { alignItems: 'center', width: '100%' },
  intervalCol: { flex: 1, alignItems: 'center' },
  
  intervalHeaderBox: { alignItems: 'center', marginBottom: 2 },
  tomorrowSlot: { height: 14, justifyContent: 'center', alignItems: 'center' },
  tomorrowText: { color: '#007AFF', fontSize: 11, fontWeight: 'bold' },
  intervalPopupLabel: { fontSize: 15, fontWeight: '600' },
  
  intervalPopupWheels: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  amPmSegment: { flexDirection: 'row', direction: 'ltr', borderWidth: 1, borderRadius: 10, overflow: 'hidden', marginTop: 10 },
  amPmSegmentBtn: { minWidth: 48, height: 32, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center' },
  amPmSegmentBtnActive: { backgroundColor: '#007AFF' },
  amPmSegmentText: { fontSize: 13, fontWeight: '700', color: '#8E8E93' },
  amPmSegmentTextActive: { color: '#FFF' },
  intervalSummary: { marginTop: 14, minHeight: 34, fontSize: 13, textAlign: 'center' },
  colonSmallWrapper: { width: 14, alignItems: 'center' },
  colonSmallCentered: { fontSize: 24, fontWeight: 'bold', marginBottom: 0 },
  
  
  intervalPopupWheelsRelative: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  wheelWithLabel: { alignItems: 'center' },
  absLabel: { fontSize: 11, color: '#8E8E93', marginBottom: 5 },
  
  popupTitle: { fontSize: 18, fontWeight: 'bold' },
  popupTitleCenter: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 15 },

  calendarControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 10 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', direction: 'ltr' }, 
  calDayHeader: { width: '14.2857%', textAlign: 'center', marginBottom: 10, fontWeight: 'bold' },
  // גודל קבוע (לא תלוי ברוחב באחוזים) כדי שהעיגולים יהיו תמיד עגולים לגמרי
  calCell: { width: '14.2857%', height: 42, justifyContent: 'center', alignItems: 'center', marginBottom: 2 },
  // עיגול נבחר 33, טבעת של היום: חיצוני 40 / פנימי 37 (עובי 1.5)
  calDayDisc: { width: 33, height: 33, borderRadius: 16.5, justifyContent: 'center', alignItems: 'center' },
  calTodayOuter: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  calTodayInner: { width: 37, height: 37, borderRadius: 18.5, justifyContent: 'center', alignItems: 'center' },
  newGroupActionBtn: { paddingVertical: 12, backgroundColor: '#007AFF15', borderRadius: 10, alignItems: 'center' },
  popupOption: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 15, borderBottomWidth: 0.5 },
  newGroupInput: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 20 },
});