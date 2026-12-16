import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  Pressable,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
  PanResponder,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { t, tArray, isRTL, uses24HourClock } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { Alarm, AlarmData, ChainContext, formatClock, formatDuration } from '../../utils/alarmFormat';
import WheelPicker from './WheelPicker';
import { useSettings, setShowVibrateOnlyWarning, setShowSilentWarning } from '../../store/settingsStore';
import CustomSwitch from './CustomSwitch';

// מידות המסך נבדקות פעם אחת בפתיחת האפליקציה
const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
// מקדם התאמה לגובה המסך: מ-780dp ומעלה הכל בגודל המלא, ובמסכים נמוכים יותר הכל מתכווץ בהתאם (עד 0.78)
const VS = Math.min(1, Math.max(0.78, SCREEN_HEIGHT / 780));
const vs = (n: number) => Math.round(n * VS);
// רוחב המודאל: במסכים רחבים (טאבלט) הוא נעצר ב-600 ונמצא במרכז
const MODAL_WIDTH = Math.min(SCREEN_WIDTH, 600);
const MODAL_OFFSET_X = (SCREEN_WIDTH - MODAL_WIDTH) / 2;
// גודל עיגולי הימים: לפי הרוחב (7 עמודות) ולפי הגובה
const DAY_SIZE = Math.max(30, Math.min(vs(40), Math.floor((MODAL_WIDTH - 40) / 7 - 4)));
// כיוון הפריסה של המסך לפי שפת האפליקציה (כל הרכיבים יורשים אותו)
// ערכי ברירת המחדל של הדחייה האוטומטית בשעון חדש
const DEFAULT_SNOOZE_MINUTES = 5;
const DEFAULT_SNOOZE_COUNT = 3;
const DEFAULT_CHAIN_OFFSET_MINUTES = 5;
const OFFSET_HOURS_DATA = Array.from({ length: 24 }, (_, i) => i);
const SNOOZE_MINUTES_DATA = Array.from({ length: 60 }, (_, i) => i + 1);
const SNOOZE_COUNT_DATA = Array.from({ length: 20 }, (_, i) => i + 1);

// הצלצולים נשמרים לפי מזהה (ולא לפי הטקסט המתורגם), כדי שהבחירה לא תישבר כשהשפה משתנה
const RINGTONES = [
  { id: 'radar', labelKey: 'defaultRingtone' },
  { id: 'waves', labelKey: 'wavesRingtone' },
  { id: 'classic', labelKey: 'classicRingtone' },
  { id: 'spotify', labelKey: 'spotifyRingtone' },
] as const;

interface AddAlarmModalProps {
  visible: boolean;
  onClose: () => void;
  // offsetMinutes: רק בשעון בשרשרת, כמה דקות אחרי השעון הקודם
  onSave: (alarmData: AlarmData, offsetMinutes?: number) => void;
  globalGroups: string[];
  // שעון קיים לעריכה. אם לא נשלח, המסך הוא הוספה של שעון חדש
  initialAlarm?: Alarm | null;
  // שעון בשרשרת (אחרי הראשון): הבורר הראשי הוא "כמה זמן אחרי השעון הקודם", והימים, התאריך, הקבוצה, הנודניק ו"מחק אחרי הפעלה" נקבעים לפי השעון הראשון
  chain?: ChainContext | null;
  // קבוצה שנבחרת מראש בשעון חדש (למשל כשמוסיפים מתוך מסך של קבוצה)
  defaultGroup?: string | null;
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

interface CalendarDayProps {
  dayNum: number;
  isSel: boolean;
  isToday: boolean;
  accentColor: string;
  textColor: string;
  gapColor: string;
  disabled: boolean;
  onPress: () => void;
}

// יום בודד בלוח השנה. היום הנוכחי = טבעת, תאריך נבחר = עיגול מלא (ושניהם יחד = עיגול מלא בתוך טבעת).
// הכל בנוי מעיגולים מלאים בגודל קבוע (בלי borderWidth) ועם collapsable={false},
// והקומפוננטה מקבלת key שמשתנה עם המצב - כך אין עדכון של View קיים והעיגולים תמיד נשארים עגולים.
function CalendarDay({ dayNum, isSel, isToday, accentColor, textColor, gapColor, disabled, onPress }: CalendarDayProps) {
  const disc = (
    <View collapsable={false} style={[styles.calDayDisc, isSel && { backgroundColor: accentColor }]}>
      <Text style={{ color: isSel ? '#FFF' : isToday ? accentColor : textColor, fontWeight: isSel || isToday ? 'bold' : 'normal', fontSize: 16 }}>
        {dayNum}
      </Text>
    </View>
  );

  return (
    <Pressable style={[styles.calCell, disabled && { opacity: 0.3 }]} disabled={disabled} onPress={onPress}>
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

export default function AddAlarmModal({ visible, onClose, onSave, globalGroups, initialAlarm = null, chain = null, defaultGroup = null }: AddAlarmModalProps) {
  const { isDark, colors } = useAppTheme();
  const is24Hour = uses24HourClock;

  const cardBg = colors.sheet;
  // ההגדרות והפופאפים בהירים יותר מרקע המסך, כדי שיהיה הבדל ברור גם ב-dark mode
  const sectionBg = colors.sheetSurface;
  const disabledBg = colors.surfaceDisabled;
  const textColor = colors.text;
  const subTextColor = colors.textSecondary;
  const accentColor = colors.accent;
  const dividerColor = colors.sheetDivider;
  // גוון עדין להודעות שגיאה (במקום אדום חזק)
  const softErrorColor = colors.dangerSoft;

  const daysArray = tArray('days');
  const fullDaysArray = tArray('fullDays');
  const ringtoneLabel = (id: string): string => {
    const r = RINGTONES.find(x => x.id === id);
    return r ? t(r.labelKey) : id;
  };

  const [hour, setHour] = useState(new Date().getHours());
  const [minute, setMinute] = useState(0);
  const [minuteStep, setMinuteStep] = useState<5 | 1>(5);
  const mainAm = useAmPm(hour < 12);
  const isAm = mainAm.isAm;

  // הרגע שבו נפתח מסך הוספת ההתראה (בדקות מחצות). "מחר" נקבע ביחס אליו, כדי ששעת ההתחלה לא תהפוך למחר אחרי דקה
  const [intervalRefMinutes, setIntervalRefMinutes] = useState<number | null>(null);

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
  const [ringtone, setRingtone] = useState<string>(RINGTONES[0].id);
  const [repeatDays, setRepeatDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [localGroups, setLocalGroups] = useState<string[]>([]);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [newGroupModalVisible, setNewGroupModalVisible] = useState(false);
  const [ringtoneModalVisible, setRingtoneModalVisible] = useState(false);
  // מתג הצלצול: כבוי = בלי צליל (רק רטט, אם הוא דלוק)
  const [soundEnabled, setSoundEnabled] = useState(true);
  // פופאפ אזהרה כשמשתיקים שעון (כל עוד לא ביקשו לא להציג אותו שוב)
  const settings = useSettings();
  const [muteWarning, setMuteWarning] = useState<null | 'vibrateOnly' | 'silent'>(null);
  const [muteDontShowAgain, setMuteDontShowAgain] = useState(false);

  // דחייה אוטומטית: הערכים השמורים, וטיוטה בתוך הפופאפ (נשמרת רק באישור)
  const [snoozeEnabled, setSnoozeEnabled] = useState(true);
  const [snoozeMinutes, setSnoozeMinutes] = useState(DEFAULT_SNOOZE_MINUTES);
  const [snoozeCount, setSnoozeCount] = useState(DEFAULT_SNOOZE_COUNT);
  const [snoozeUnlimited, setSnoozeUnlimited] = useState(false);
  const [snoozeModalVisible, setSnoozeModalVisible] = useState(false);
  const [dSnoozeMinutes, setDSnoozeMinutes] = useState(DEFAULT_SNOOZE_MINUTES);
  const [dSnoozeCount, setDSnoozeCount] = useState(DEFAULT_SNOOZE_COUNT);
  const [dSnoozeUnlimited, setDSnoozeUnlimited] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // שעון בשרשרת: כמה זמן אחרי השעון הקודם (שעות ודקות)
  const [offH, setOffH] = useState(0);
  const [offM, setOffM] = useState(DEFAULT_CHAIN_OFFSET_MINUTES);
  const [offMStep, setOffMStep] = useState<5 | 1>(5);

  // בכל פתיחה של המודאל כל השדות נטענים מחדש: מהשעון הקיים (עריכה), או ערכי ברירת מחדל (הוספה).
  // בהוספה הבורר הראשי מתחיל מהשעה הנוכחית, מעוגלת כלפי מעלה לכפולה של 5 דקות.
  // כלפי מעלה (ולא לקרוב ביותר) כדי שהשעה לא תהיה קודם לעכשיו, אחרת היא הייתה מסומנת "מחר" בחזרה לפי שעה.
  // העדכון נעשה תוך כדי רינדור (ולא ב-useEffect) כדי שהגלגלים ייבנו מההתחלה עם הערכים הנכונים, בלי הבהוב.
  const [prevVisible, setPrevVisible] = useState(visible);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      const n = new Date();
      const a = initialAlarm;
      // מקור ההגדרות: השעון הקיים. בשעון חדש בשרשרת: השעון הראשון
      const src = a ?? chain?.head ?? null;
      let h = n.getHours();
      let m = Math.ceil(n.getMinutes() / 5) * 5;
      if (m === 60) { m = 0; h = (h + 1) % 24; }
      if (a) { h = a.hour; m = a.minute; }
      setHour(h);
      setMinute(m);
      setMinuteStep(m % 5 === 0 ? 5 : 1);
      mainAm.set(h < 12);

      // לוח השנה: התאריך של השעון, ובהוספה היום
      const base = src?.date ? new Date(src.date.year, src.date.month - 1, src.date.day) : n;
      setIsDateActive(!!src?.date);
      setSelDate(base);
      setCalMonth(base.getMonth());
      setCalYear(base.getFullYear());

      setLabel(a ? a.label : '');
      setSelectedGroup(src ? (src.group ?? null) : defaultGroup);
      setIsOneTime(src ? src.isOneTime : false);
      setIsVibrate(src ? src.isVibrate : true);
      setRingtone(src ? src.ringtone : RINGTONES[0].id);
      setSoundEnabled(src ? src.soundEnabled !== false : true);
      setRepeatDays(src ? src.repeatDays : [0, 1, 2, 3, 4]);

      // שעון בשרשרת: ההפרש מהשעון הקודם
      const off = a?.chainOffset ?? DEFAULT_CHAIN_OFFSET_MINUTES;
      setOffH(Math.floor(off / 60));
      setOffM(off % 60);
      setOffMStep(off % 5 === 0 ? 5 : 1);

      // דחייה אוטומטית: בשעון חדש מופעלת כברירת מחדל. בשעון קיים - לפי מה ששמור (אין = כבויה)
      const sn = src ? src.snooze : { intervalMinutes: DEFAULT_SNOOZE_MINUTES, count: DEFAULT_SNOOZE_COUNT };
      setSnoozeEnabled(!!sn);
      setSnoozeMinutes(sn?.intervalMinutes ?? DEFAULT_SNOOZE_MINUTES);
      setSnoozeUnlimited(!!sn && sn.count === null);
      setSnoozeCount(sn?.count ?? DEFAULT_SNOOZE_COUNT);

      // חזרה לפי שעה
      const iv = a?.interval;
      setIsIntervalActive(!!iv);
      setIntStartH(h); setIntStartM(m); setIntStartMStep(m % 5 === 0 ? 5 : 1);
      startAm.set(h < 12);
      const endH = iv ? iv.endHour : 20;
      const endM = iv ? iv.endMinute : 0;
      setIntEndH(endH); setIntEndM(endM); setIntEndMStep(endM % 5 === 0 ? 5 : 1);
      endAm.set(endH < 12);
      const stepSec = iv ? iv.stepSeconds : 30 * 60;
      const stepM = Math.floor((stepSec % 3600) / 60);
      const stepS = stepSec % 60;
      setIntStepH(Math.floor(stepSec / 3600)); setIntStepM(stepM); setIntStepMStep(stepM % 5 === 0 ? 5 : 1);
      setIntStepS(stepS); setIntStepSStep(stepS % 5 === 0 ? 5 : 1);

      // "מחר" בחזרה לפי שעה נקבע ביחס לרגע הזה. בעריכה של חזרה קיימת הטווח נמדד מההתחלה השמורה,
      // אחרת שעון תקין שהתחלתו כבר עברה היום היה נחסם בשמירה
      setIntervalRefMinutes(iv ? h * 60 + m : n.getHours() * 60 + n.getMinutes());
    }
  }

  // הגובה המלא של המודאל (נמדד כשהמקלדת סגורה) - כדי שהמקלדת לא תכווץ את המסך באנדרואיד
  const [modalRootHeight, setModalRootHeight] = useState(0);

  const panY = useRef(new Animated.Value(0)).current;
  const repeatDaysRef = useRef(repeatDays);
  const lastIndexRef = useRef<number | null>(null);
  const swipeStartRef = useRef<number | null>(null);
  const swipeInitialDaysRef = useRef<number[]>([]);
  const swipeMovedRef = useRef(false);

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
  
  // איפוס המיקום של המסך והקבוצות בכל פתיחה
  useEffect(() => { 
    if (visible) { 
      panY.setValue(0); 
      setLocalGroups(globalGroups); 
    } else {
      setModalRootHeight(0);
    }
  }, [visible, globalGroups]);

  const toggleStep = (currentValue: number, currentStep: 5 | 1, setStep: (v: 5 | 1) => void, setValue: (v: number) => void) => {
    if (currentStep === 5) {
      setStep(1);
    } else {
      // 58 הופך ל-55 (ולא ל-00 של אותה שעה, שזה קפיצה של כמעט שעה אחורה)
      const rounded = Math.min(55, Math.round(currentValue / 5) * 5);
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

  // טיוטה של לוח השנה: ביטול מחזיר את מה שהיה לפני הפתיחה (ולא מכבה תאריך שכבר אושר)
  const dateDraftRef = useRef<{ sel: Date; month: number; year: number } | null>(null);
  const openDateModal = () => {
    dateDraftRef.current = { sel: selDate, month: calMonth, year: calYear };
    setDateModalVisible(true);
  };
  const cancelDateModal = () => {
    const d = dateDraftRef.current;
    if (d) { setSelDate(d.sel); setCalMonth(d.month); setCalYear(d.year); }
    setDateModalVisible(false);
  };

  // בורר התאריך המדויק: מוודאים שהיום/החודש/השנה תמיד תקינים (למשל 31 בפברואר)
  const openFullDatePicker = () => {
    const thisYear = new Date().getFullYear();
    const y = Math.min(Math.max(calYear, thisYear), thisYear + 9);
    setPickerYear(y);
    setPickerMonth(calMonth + 1);
    setPickerDay(Math.min(selDate.getDate(), new Date(y, calMonth + 1, 0).getDate()));
    setFullDateModalVisible(true);
  };
  const onPickerMonthChange = (m: number) => {
    setPickerMonth(m);
    setPickerDay(d => Math.min(d, new Date(pickerYear, m, 0).getDate()));
  };
  const onPickerYearChange = (y: number) => {
    setPickerYear(y);
    setPickerDay(d => Math.min(d, new Date(y, pickerMonth, 0).getDate()));
  };

  // טיוטה של חזרה לפי שעה: ביטול מחזיר את הערכים שהיו לפני הפתיחה
  const intervalDraftRef = useRef<any>(null);
  const cancelIntervalModal = () => {
    const d = intervalDraftRef.current;
    if (d) {
      setIntStartH(d.intStartH); setIntStartM(d.intStartM); setIntStartMStep(d.intStartMStep);
      setIntEndH(d.intEndH); setIntEndM(d.intEndM); setIntEndMStep(d.intEndMStep);
      setIntStepH(d.intStepH); setIntStepM(d.intStepM); setIntStepMStep(d.intStepMStep);
      setIntStepS(d.intStepS); setIntStepSStep(d.intStepSStep);
    }
    setIntervalModalVisible(false);
  };

  const closeNewGroup = () => { setNewGroupName(''); setNewGroupModalVisible(false); };

  const openIntervalModal = () => {
    intervalDraftRef.current = { intStartH, intStartM, intStartMStep, intEndH, intEndM, intEndMStep, intStepH, intStepM, intStepMStep, intStepS, intStepSStep };
    // ההתחלה תמיד לפי הבורר הראשי
    const sH = hour;
    const sM = minute;
    // חזרה חדשה: הסיום שעה אחרי ההתחלה. עריכה של חזרה קיימת: ממשיכים מהסיום שנבחר
    const eH = isIntervalActive ? intEndH : (sH + 1) % 24;
    const eM = isIntervalActive ? intEndM : sM;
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
    setHour(8); setMinute(0); setMinuteStep(5); setLabel(''); setSelectedGroup(null); setNewGroupName('');
    setIsOneTime(false); setIsVibrate(true); setRingtone(RINGTONES[0].id);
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
        if (gestureState.dy > 120) Animated.timing(panY, { toValue: SCREEN_HEIGHT, duration: 250, useNativeDriver: true }).start(() => resetAndClose());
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
        // שומרים את המצב ההתחלתי. בזמן ההחלקה הבחירה תמיד מחושבת מחדש ממנו לפי המקום הנוכחי של האצבע,
        // ולכן חזרה אחורה מסירה את מה שנבחר (בלי להרים את היד)
        swipeStartRef.current = getDayIndexFromX(e.nativeEvent.pageX);
        swipeInitialDaysRef.current = [...repeatDaysRef.current];
        swipeMovedRef.current = false;
        lastIndexRef.current = swipeStartRef.current;
      },
      onPanResponderMove: (e) => {
        if (hasDeadlineRef.current) return;
        const start = swipeStartRef.current;
        const currIdx = getDayIndexFromX(e.nativeEvent.pageX);
        if (start === null || currIdx === null || currIdx === lastIndexRef.current) return;
        lastIndexRef.current = currIdx;
        swipeMovedRef.current = true;

        const lo = Math.min(start, currIdx);
        const hi = Math.max(start, currIdx);
        let days = [...swipeInitialDaysRef.current];
        if (currIdx > start) {
          // לכיוון שבת (האינדקס עולה): בוחרים את כל הימים מההתחלה עד האצבע
          for (let i = lo; i <= hi; i++) if (!days.includes(i)) days.push(i);
        } else if (currIdx < start) {
          // לכיוון ראשון: מסירים את כל הימים מההתחלה עד האצבע
          days = days.filter(d => d < lo || d > hi);
        }
        // (אם האצבע חזרה ליום ההתחלה, הכל חוזר למצב המקורי)
        // האינדקס הוא היום עצמו ולא צד המסך, ולכן זה נכון בכל שפה (בעברית ראשון בימין, באנגלית בשמאל)
        days.sort();
        if (days.join(',') !== repeatDaysRef.current.join(',')) {
          repeatDaysRef.current = days;
          setRepeatDays(days);
        }
      },
      onPanResponderRelease: () => {
        // לחיצה (בלי לעבור ליום אחר) מחליפה את היום
        const start = swipeStartRef.current;
        if (start !== null && !swipeMovedRef.current && !hasDeadlineRef.current) {
          applyDayChange(start, repeatDaysRef.current.includes(start) ? 'deselect' : 'select');
        }
        swipeStartRef.current = null; swipeMovedRef.current = false; lastIndexRef.current = null;
      },
      onPanResponderTerminate: () => {
        // אם המחווה בוטלה באמצע, חוזרים למצב שהיה לפני ההחלקה
        if (swipeMovedRef.current && swipeStartRef.current !== null) {
          repeatDaysRef.current = [...swipeInitialDaysRef.current];
          setRepeatDays([...swipeInitialDaysRef.current]);
        }
        swipeStartRef.current = null; swipeMovedRef.current = false; lastIndexRef.current = null;
      },
    })
  ).current;

  const getDayIndexFromX = (pageX: number): number | null => {
    const padding = 20;
    const contentW = MODAL_WIDTH - padding * 2;
    const relativeX = pageX - MODAL_OFFSET_X - padding;
    if (relativeX < 0 || relativeX > contentW) return null;
    const dayWidth = contentW / 7;
    const indexFromLeft = Math.max(0, Math.min(6, Math.floor(relativeX / dayWidth)));
    // בעברית ראשון בצד ימין, באנגלית בצד שמאל
    return isRTL ? 6 - indexFromLeft : indexFromLeft;
  };

  const applyDayChange = (dayIdx: number, mode: 'select' | 'deselect') => {
    setRepeatDays(prev => {
      if (mode === 'select' && !prev.includes(dayIdx)) return [...prev, dayIdx].sort();
      if (mode === 'deselect' && prev.includes(dayIdx)) return prev.filter(d => d !== dayIdx);
      return prev;
    });
  };

  const pad = (num: number) => num.toString().padStart(2, '0');

  // בחזרה לפי שעה, שעת ההתחלה היא תמיד השעה בבורר הראשי (רק כשהחלון של החזרה פתוח עורכים טיוטה)
  const startH = intervalModalVisible ? intStartH : hour;
  const startM = intervalModalVisible ? intStartM : minute;

  const now = new Date();
  const currH = now.getHours();
  const currM = now.getMinutes();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // המדידה היא מרגע פתיחת המסך ועד 23:59 קדימה: שעה שכבר עברה היום מתייחסת למחר
  const nowMinutes = intervalRefMinutes ?? (currH * 60 + currM);
  const isStartTomorrow = startH * 60 + startM < nowMinutes;
  const isEndTomorrow = intEndH * 60 + intEndM < nowMinutes;

  // בדיקת תקינות לחזרה לפי שעה
  const intervalSec = intStepH * 3600 + intStepM * 60 + intStepS;
  const startSec = startH * 3600 + startM * 60 + (isStartTomorrow ? 86400 : 0);
  const endSec = intEndH * 3600 + intEndM * 60 + (isEndTomorrow ? 86400 : 0);
  const rangeSec = endSec - startSec;
  let intervalError: string | null = null;
  if (intervalSec === 0) intervalError = t('intervalZeroError');
  else if (rangeSec <= 0) intervalError = t('intervalEndBeforeStartError');
  else if (intervalSec > rangeSec) intervalError = t('intervalTooLongError').replace('{range}', formatDuration(rangeSec));
  const isIntervalInvalid = intervalError !== null;
  // אחרי שחזרה לפי שעה אושרה, שינוי השעה בבורר הראשי יכול להפוך אותה ללא תקינה, ואז אי אפשר לשמור
  const hasInvalidStart = isIntervalActive && isIntervalInvalid;

  // שעון בשרשרת: השעה שלו היא השעה של השעון הקודם + ההפרש
  const isChain = chain !== null;
  const offsetTotal = offH * 60 + offM;
  const chainInvalid = isChain && offsetTotal < 1;
  const chainMinutes = chain ? (chain.previous.hour * 60 + chain.previous.minute + offsetTotal) % 1440 : 0;
  const chainHour = Math.floor(chainMinutes / 60);
  const chainMinute = chainMinutes % 60;

  const isInfiniteRecurring = repeatDays.length > 0 && !hasDeadline;

  // סיכום הדחייה בכחול ליד הכותרת: "5 דק׳, 3 פעמים"
  const snoozeCountText = snoozeUnlimited
    ? t('snoozeCountUnlimited')
    : snoozeCount === 1 ? t('snoozeCountOne') : t('snoozeCountMany').replace('{n}', String(snoozeCount));
  const snoozeSummary = `${t('snoozeInterval').replace('{n}', String(snoozeMinutes))}, ${snoozeCountText}`;
  const openSnoozeModal = () => {
    setDSnoozeMinutes(snoozeMinutes);
    setDSnoozeCount(snoozeCount);
    setDSnoozeUnlimited(snoozeUnlimited);
    setSnoozeModalVisible(true);
  };
  // אישור הפופאפ מדליק את הדחייה (אם עורכים אותה, כנראה רוצים אותה)
  const confirmSnoozeModal = () => {
    setSnoozeEnabled(true);
    setSnoozeMinutes(dSnoozeMinutes);
    setSnoozeCount(dSnoozeCount);
    setSnoozeUnlimited(dSnoozeUnlimited);
    setSnoozeModalVisible(false);
  };


  const buildIntervalText = () => {
    const intStr = formatDuration(intervalSec);
    return t('intervalDesc')
      .replace('{interval}', intStr)
      .replace('{start}', formatClock(startH, startM))
      .replace('{end}', formatClock(intEndH, intEndM));
  };

  let statusText = '';
  if (isDateActive) {
    const dayName = fullDaysArray[selDate.getDay()];
    statusText = `${dayName}, ${pad(selDate.getDate())}/${pad(selDate.getMonth()+1)}/${selDate.getFullYear()}`;
  } else if (isIntervalActive) {
    statusText = hasInvalidStart ? t('invalidStartTime') : buildIntervalText();
  }

  // שמירה: שעון מושתק מציג קודם פופאפ שמסביר מה נבחר (אלא אם ביקשו לא להציג אותו שוב, בהגדרות)
  const handleSave = () => {
    if (!soundEnabled) {
      const kind = isVibrate ? 'vibrateOnly' : 'silent';
      const enabled = kind === 'vibrateOnly' ? settings.showVibrateOnlyWarning : settings.showSilentWarning;
      if (enabled) {
        setMuteDontShowAgain(false);
        setMuteWarning(kind);
        return;
      }
    }
    doSave();
  };
  // confirm = true: ממשיכים ושומרים. false: חוזרים לעריכה
  const closeMuteWarning = (confirm: boolean) => {
    if (confirm && muteDontShowAgain) {
      if (muteWarning === 'vibrateOnly') setShowVibrateOnlyWarning(false);
      else setShowSilentWarning(false);
    }
    setMuteWarning(null);
    if (confirm) doSave();
  };

  const doSave = () => {
    if (hasInvalidStart || chainInvalid) return;
    const data: AlarmData = {
      hour: isChain ? chainHour : hour,
      minute: isChain ? chainMinute : minute,
      // שם ריק נשמר ריק, ובכרטיס מוצג "שעון מעורר" בשפה הנוכחית
      label: label.trim(),
      repeatDays: hasDeadline ? [] : repeatDays,
      group: selectedGroup || undefined,
      // "מחק אחרי הפעלה" רלוונטי לכל התראה שלא חוזרת כל שבוע (גם תאריך מסוים וגם חזרה לפי שעה)
      isOneTime: isInfiniteRecurring ? false : isOneTime,
      snooze: snoozeEnabled ? { intervalMinutes: snoozeMinutes, count: snoozeUnlimited ? null : snoozeCount } : undefined,
      isVibrate,
      ringtone,
      soundEnabled,
      date: isDateActive ? { year: selDate.getFullYear(), month: selDate.getMonth() + 1, day: selDate.getDate() } : undefined,
      interval: isIntervalActive ? { endHour: intEndH, endMinute: intEndM, stepSeconds: intervalSec } : undefined,
    };
    onSave(data, isChain ? offsetTotal : undefined);
    resetAndClose();
  };

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const firstDayIndex = new Date(calYear, calMonth, 1).getDay();
  const calendarGrid = Array.from({ length: 42 }, (_, i) => {
    const dayNum = i - firstDayIndex + 1;
    return dayNum > 0 && dayNum <= daysInMonth ? dayNum : null;
  });

  // בורר AM/PM קומפקטי (מתחת לגלגלים) עם אזור לחיצה גדול יותר
  const renderAmPmSegment = (isAmValue: boolean, onChange: (toAm: boolean) => void) => (
    <View style={[styles.amPmSegment, { borderColor: colors.segmentBorder }]}>
      <Pressable onPress={() => onChange(true)} hitSlop={{ top: 6, bottom: 6 }} style={[styles.amPmSegmentBtn, isAmValue && styles.amPmSegmentBtnActive]}>
        <Text style={[styles.amPmSegmentText, isAmValue && styles.amPmSegmentTextActive]}>AM</Text>
      </Pressable>
      <Pressable onPress={() => onChange(false)} hitSlop={{ top: 6, bottom: 6 }} style={[styles.amPmSegmentBtn, !isAmValue && styles.amPmSegmentBtnActive]}>
        <Text style={[styles.amPmSegmentText, !isAmValue && styles.amPmSegmentTextActive]}>PM</Text>
      </Pressable>
    </View>
  );

  return (
    <Modal supportedOrientations={['portrait']} visible={visible} animationType="slide" onRequestClose={resetAndClose} transparent={true}>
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
              { backgroundColor: cardBg, direction: isRTL ? 'rtl' : 'ltr', transform: [{ translateY: panY }] },
              modalRootHeight > 0 && { flex: 0, height: modalRootHeight - (Platform.OS === 'ios' ? 0 : 20) },
            ]}
          >
            
            <View {...modalPanResponder.panHandlers} style={styles.dragHandleAreaWrapper}>
              <View style={styles.dragHandleArea}><View style={styles.dragIndicator} /></View>
              <View style={styles.header}>
                <Pressable onPress={resetAndClose} hitSlop={15}><Text style={{ color: accentColor, fontSize: 18 }}>{t('cancel')}</Text></Pressable>
                <Text style={[styles.headerTitle, { color: textColor }]}>{chain ? (initialAlarm ? t('chainTitleEdit').replace('{n}', String(chain.position)) : t('chainTitleAdd')) : (initialAlarm ? t('editAlarm') : t('addAlarm'))}</Text>
                <Pressable onPress={handleSave} disabled={hasInvalidStart || chainInvalid} hitSlop={15} style={(hasInvalidStart || chainInvalid) && { opacity: 0.4 }}><Text style={{ color: accentColor, fontSize: 18, fontWeight: 'bold' }}>{t('save')}</Text></Pressable>
              </View>
            </View>

            <View style={styles.topSection}>
              {isChain ? (
                // שעון בשרשרת: במקום שעה - כמה זמן אחרי השעון הקודם
                <View style={styles.pickerRow}>
                  <View style={styles.sideSpacer} />
                  <View style={styles.wheelsCenter}>
                    <View style={styles.wheelWithLabel}>
                      <Text style={styles.absLabel}>{t('hoursTitle')}</Text>
                      <WheelPicker itemHeight={vs(40)} fontSize={vs(26)} data={OFFSET_HOURS_DATA} selectedValue={offH} onValueChange={setOffH} textColor={textColor} />
                    </View>
                    <Text style={[styles.colon, { color: textColor, marginTop: 16 }]}>:</Text>
                    <View style={styles.wheelWithLabel}>
                      <Text style={styles.absLabel}>{t('minutesTitle')}</Text>
                      <WheelPicker key={`off-min-${offMStep}`} itemHeight={vs(40)} fontSize={vs(26)} data={offMStep === 5 ? mins5Data : mins1Data} selectedValue={offM} onValueChange={setOffM} textColor={textColor} onPressCenter={() => toggleStep(offM, offMStep, setOffMStep, setOffM)} />
                    </View>
                  </View>
                  <View style={styles.sideSpacer} />
                </View>
              ) : (
              <View style={styles.pickerRow}>
                <View style={styles.sideSpacer} />
                <View style={styles.wheelsCenter}>
                  <WheelPicker itemHeight={vs(40)} fontSize={vs(26)} data={displayHoursData} selectedValue={getDisplayHour(hour)} onValueChange={handleHourChange} textColor={textColor} onCycleCross={is24Hour ? undefined : mainAm.flipOnCross} />
                  <Text style={[styles.colon, { color: textColor }]}>:</Text>
                  <WheelPicker key={`min-wheel-${minuteStep}`} itemHeight={vs(40)} fontSize={vs(26)} data={minuteStep === 5 ? mins5Data : mins1Data} selectedValue={minute} onValueChange={setMinute} textColor={textColor} onPressCenter={() => toggleStep(minute, minuteStep, setMinuteStep, setMinute)} />
                </View>
                <View style={styles.sideSpacer}>
                  {!is24Hour && (
                    <View style={[styles.amPmContainer, { alignItems: 'flex-start' }]}>
                      <Pressable onPress={() => handleAmPmToggle(true)} style={[styles.amPmBtn, isAm ? styles.amPmBtnActive : styles.amPmBtnInactive]}><Text style={[styles.amPmText, isAm ? styles.amPmTextActive : styles.amPmTextInactive]}>AM</Text></Pressable>
                      <Pressable onPress={() => handleAmPmToggle(false)} style={[styles.amPmBtn, !isAm ? styles.amPmBtnActive : styles.amPmBtnInactive]}><Text style={[styles.amPmText, !isAm ? styles.amPmTextActive : styles.amPmTextInactive]}>PM</Text></Pressable>
                    </View>
                  )}
                </View>
              </View>
              )}

              <View style={[styles.daysControlRow, isChain && { opacity: 0.35 }]} pointerEvents={isChain ? 'none' : 'auto'}>
                <Pressable style={styles.iconBtn} onPress={openDateModal} accessibilityRole="button" accessibilityLabel={t('specificDate')}>
                  <Ionicons name="calendar-outline" size={24} color={isDateActive ? accentColor : subTextColor} />
                </Pressable>
                <Pressable style={styles.actionBtnDaily} onPress={() => { setRepeatDays(repeatDays.length === daysArray.length ? [] : [0, 1, 2, 3, 4, 5, 6]); setIsDateActive(false); setIsIntervalActive(false); }}>
                  <Text style={styles.actionBtnText}>{repeatDays.length === daysArray.length ? t('oneTime') : t('daily')}</Text>
                </Pressable>
              </View>
            </View>

            <View {...daysPanResponder.panHandlers} pointerEvents={isChain ? 'none' : 'auto'} style={[styles.daysRow, (hasDeadline || isChain) && { opacity: 0.3 }]}>
              {daysArray.map((day, index) => {
                const isActive = repeatDays.includes(index) && !hasDeadline;
                return (
                  <View key={index} style={styles.dayCell}>
                    <View style={[styles.dayCircle, { width: DAY_SIZE, height: DAY_SIZE, borderRadius: DAY_SIZE / 2, backgroundColor: isActive ? accentColor : sectionBg }]}>
                      <Text style={{ color: isActive ? '#FFF' : textColor, fontSize: 14, fontWeight: 'bold' }}>{day}</Text>
                    </View>
                  </View>
                );
              })}
            </View>

            {isChain && chain ? (
              // שעון בשרשרת: מתי הוא יצלצל, ומה ההפרש מהשעון הראשון
              <View style={[styles.middleFlexContainer, { flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }]}>
                {chainInvalid ? (
                  <Text style={{ color: softErrorColor, fontSize: 14, fontWeight: '600' }}>{t('chainOffsetInvalid')}</Text>
                ) : (
                  <>
                    <Text style={{ color: textColor, fontSize: 18, fontWeight: '700' }}>{t('chainRingsAt').replace('{time}', formatClock(chainHour, chainMinute))}</Text>
                    <Text style={{ color: subTextColor, fontSize: 13, marginTop: 2 }}>{t('chainFromFirst').replace('{d}', formatDuration((chain.previousCumulative + offsetTotal) * 60))}</Text>
                  </>
                )}
              </View>
            ) : (
            <View style={styles.middleFlexContainer}>
               <View style={styles.statusTextWrapper}>
                 {hasDeadline && (
                   <>
                     <Text style={[styles.statusTextInfo, { color: hasInvalidStart ? softErrorColor : textColor }]} numberOfLines={1} adjustsFontSizeToFit>
                       {statusText}
                     </Text>
                     <Pressable style={styles.trashBtnSmall} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('delete')} onPress={() => { setIsIntervalActive(false); setIsDateActive(false); setRepeatDays([]); }}>
                       <Ionicons name="trash-outline" size={18} color={colors.danger} />
                     </Pressable>
                   </>
                 )}
               </View>
               <Pressable style={[styles.actionBtnSmall, isIntervalActive && styles.actionBtnActive]} onPress={openIntervalModal}>
                 <Text style={[styles.actionBtnSmallText, isIntervalActive && { color: '#FFF' }]}>{isIntervalActive ? t('hourlyActive') : t('hourlyRepeat')}</Text>
               </Pressable>
            </View>
            )}

            {/* שם השעון: שדה דק משלו, מעל ההגדרות */}
            <View style={[styles.nameField, { backgroundColor: sectionBg }]}>
              <Ionicons name="pricetag-outline" size={18} color={subTextColor} />
              <TextInput style={[styles.nameInput, { color: textColor }]} placeholder={t('enterName')} placeholderTextColor={subTextColor} returnKeyType="done" value={label} onChangeText={setLabel} />
            </View>

            <View style={[styles.bottomSection, { paddingBottom: Math.round(SCREEN_HEIGHT * (Platform.OS === 'ios' ? 0.035 : 0.022)) }]}>
              <View style={[styles.settingsBlock, { backgroundColor: sectionBg }]}>
                <View style={[styles.optionRow, { borderBottomColor: dividerColor }]}>
                  <Pressable style={styles.optionMain} onPress={() => setRingtoneModalVisible(true)}>
                    <Text style={{ color: textColor, fontSize: 16 }}>{t('ringtone')}</Text>
                    <Text style={{ color: soundEnabled ? accentColor : colors.danger, fontSize: 16, flexShrink: 1 }} numberOfLines={1}>{soundEnabled ? ringtoneLabel(ringtone) : t('muted')}</Text>
                  </Pressable>
                  <CustomSwitch value={soundEnabled} onValueChange={setSoundEnabled} />
                </View>

                <View style={[styles.optionRow, { borderBottomColor: dividerColor }]}>
                  <Text style={{ color: textColor, fontSize: 16 }}>{t('vibrate')}</Text>
                  <CustomSwitch value={isVibrate} onValueChange={setIsVibrate} />
                </View>

                <View style={[styles.optionRow, { borderBottomColor: dividerColor }, isChain && { opacity: 0.5 }]}>
                  <Pressable style={styles.optionMain} onPress={openSnoozeModal} disabled={isChain}>
                    <Text style={{ color: textColor, fontSize: 16 }}>{t('snooze')}</Text>
                    {snoozeEnabled && <Text style={{ color: accentColor, fontSize: 16, flexShrink: 1 }} numberOfLines={1}>{snoozeSummary}</Text>}
                  </Pressable>
                  <CustomSwitch disabled={isChain} value={snoozeEnabled} onValueChange={setSnoozeEnabled} />
                </View>

                <View style={[styles.optionRow, { borderBottomWidth: 0, backgroundColor: isInfiniteRecurring ? disabledBg : 'transparent' }, isChain && { opacity: 0.5 }]}>
                  <Text style={{ color: textColor, fontSize: 16, opacity: isInfiniteRecurring ? 0.4 : 1 }}>{t('deleteAfterRinging')}</Text>
                  <CustomSwitch disabled={isInfiniteRecurring || isChain} value={isInfiniteRecurring ? false : isOneTime} onValueChange={setIsOneTime} />
                </View>
              </View>

              <Pressable style={[styles.groupBtn, { backgroundColor: sectionBg }, isChain && { opacity: 0.5 }]} onPress={() => setGroupModalVisible(true)} disabled={isChain}>
                <Ionicons name="folder-outline" size={20} color={accentColor} />
                <Text style={{ color: accentColor, fontSize: 16, fontWeight: '600' }}>
                  {selectedGroup ? `${t('groupPrefix')}${selectedGroup}` : t('addGroup')}
                </Text>
              </Pressable>
            </View>

            <Modal supportedOrientations={['portrait']} visible={intervalModalVisible} transparent animationType="fade" onRequestClose={cancelIntervalModal}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={cancelIntervalModal}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg, paddingBottom: 25 }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={cancelIntervalModal}><Text style={{ color: accentColor, fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('hourlyRepeat')}</Text>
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
                    <View style={[styles.intervalTimesRow, { borderBottomColor: dividerColor }]}>
                      <View style={styles.intervalCol}>
                        <View style={styles.intervalHeaderBox}>
                          <Text style={[styles.intervalPopupLabel, { color: textColor }]}>{t('startTime')}</Text>
                          <View style={styles.tomorrowSlot}>{isStartTomorrow && <Text style={styles.tomorrowText}>{t('tomorrow')}</Text>}</View>
                        </View>
                        <View style={styles.intervalPopupWheels}>
                          <WheelPicker containerWidth={45} itemHeight={vs(38)} fontSize={vs(22)} data={displayHoursData} selectedValue={getDisplayHour(intStartH)} onValueChange={handleIntStartHourChange} textColor={textColor} onCycleCross={is24Hour ? undefined : startAm.flipOnCross} />
                          <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor }]}>:</Text></View>
                          <WheelPicker key={`start-m-${intStartMStep}`} containerWidth={45} itemHeight={vs(38)} fontSize={vs(22)} data={intStartMStep === 5 ? mins5Data : mins1Data} selectedValue={intStartM} onValueChange={setIntStartM} textColor={textColor} onPressCenter={() => toggleStep(intStartM, intStartMStep, setIntStartMStep, setIntStartM)} />
                        </View>
                        {!is24Hour && renderAmPmSegment(intStartIsAm, toggleIntStartAmPm)}
                      </View>

                      <View style={styles.intervalCol}>
                        <View style={styles.intervalHeaderBox}>
                          <Text style={[styles.intervalPopupLabel, { color: textColor }]}>{t('endTime')}</Text>
                          <View style={styles.tomorrowSlot}>{isEndTomorrow && <Text style={styles.tomorrowText}>{t('tomorrow')}</Text>}</View>
                        </View>
                        <View style={styles.intervalPopupWheels}>
                          <WheelPicker containerWidth={45} itemHeight={vs(38)} fontSize={vs(22)} data={displayHoursData} selectedValue={getDisplayHour(intEndH)} onValueChange={handleIntEndHourChange} textColor={textColor} onCycleCross={is24Hour ? undefined : endAm.flipOnCross} />
                          <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor }]}>:</Text></View>
                          <WheelPicker key={`end-m-${intEndMStep}`} containerWidth={45} itemHeight={vs(38)} fontSize={vs(22)} data={intEndMStep === 5 ? mins5Data : mins1Data} selectedValue={intEndM} onValueChange={setIntEndM} textColor={textColor} onPressCenter={() => toggleStep(intEndM, intEndMStep, setIntEndMStep, setIntEndM)} />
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
                          <WheelPicker containerWidth={55} itemHeight={vs(38)} fontSize={vs(22)} data={hours24Data} selectedValue={intStepH} onValueChange={setIntStepH} textColor={textColor} />
                        </View>
                        <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor, marginTop: 15 }]}>:</Text></View>
                        <View style={styles.wheelWithLabel}>
                          <Text style={styles.absLabel}>{t('minutesTitle')}</Text>
                          <WheelPicker key={`step-m-${intStepMStep}`} containerWidth={55} itemHeight={vs(38)} fontSize={vs(22)} data={intStepMStep === 5 ? mins5Data : mins1Data} selectedValue={intStepM} onValueChange={setIntStepM} textColor={textColor} onPressCenter={() => toggleStep(intStepM, intStepMStep, setIntStepMStep, setIntStepM)} />
                        </View>
                        <View style={styles.colonSmallWrapper}><Text style={[styles.colonSmallCentered, { color: textColor, marginTop: 15 }]}>:</Text></View>
                        <View style={styles.wheelWithLabel}>
                          <Text style={styles.absLabel}>{t('secondsTitle')}</Text>
                          <WheelPicker key={`step-s-${intStepSStep}`} containerWidth={55} itemHeight={vs(38)} fontSize={vs(22)} data={intStepSStep === 5 ? mins5Data : mins1Data} selectedValue={intStepS} onValueChange={setIntStepS} textColor={textColor} onPressCenter={() => toggleStep(intStepS, intStepSStep, setIntStepSStep, setIntStepS)} />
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

            <Modal supportedOrientations={['portrait']} visible={dateModalVisible} transparent animationType="fade" onRequestClose={cancelDateModal}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={cancelDateModal}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg, paddingBottom: 20 }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={cancelDateModal}>
                      <Text style={{ color: accentColor, fontSize: 16 }}>{t('cancel')}</Text>
                    </Pressable>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('specificDate')}</Text>
                    <View style={{flex: 1, alignItems: 'flex-end'}}>
                      <Pressable style={styles.primaryActionBtn} onPress={() => { setIsDateActive(true); setIsIntervalActive(false); setRepeatDays([]); setIsOneTime(true); setDateModalVisible(false); }}>
                        <Text style={styles.primaryActionBtnText}>{t('confirm')}</Text>
                      </Pressable>
                    </View>
                  </View>
                  
                  <View style={styles.calendarControls}>
                    <Pressable onPress={() => { if (calMonth === 0) { setCalMonth(11); setCalYear(y=>y-1); } else setCalMonth(m=>m-1); }}><Ionicons name={isRTL ? 'chevron-forward' : 'chevron-back'} size={24} color={accentColor} /></Pressable>
                    
                    {/* מסגרת כדי שיהיה ברור שאפשר ללחוץ ולבחור תאריך מדויק */}
                    <Pressable
                      collapsable={false}
                      onPress={openFullDatePicker}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel={t('exactDate')}
                      style={[styles.calTitleBtn, { borderColor: subTextColor }]}
                    >
                      <Text style={{ fontSize: 18, color: textColor, fontWeight: 'bold' }}>{pad(calMonth+1)} / {calYear}</Text>
                    </Pressable>
                    
                    <Pressable onPress={() => { if (calMonth === 11) { setCalMonth(0); setCalYear(y=>y+1); } else setCalMonth(m=>m+1); }}><Ionicons name={isRTL ? 'chevron-back' : 'chevron-forward'} size={24} color={accentColor} /></Pressable>
                  </View>

                  <View style={styles.calendarGrid}>
                    {daysArray.map((d, i) => <Text key={`h-${i}`} style={[styles.calDayHeader, { color: subTextColor }]}>{d}</Text>)}
                    {calendarGrid.map((dayNum, i) => {
                      if (!dayNum) return <View key={`d-${i}`} style={styles.calCell} />;
                      const isSel = dayNum === selDate.getDate() && calMonth === selDate.getMonth() && calYear === selDate.getFullYear();
                      const isToday = dayNum === now.getDate() && calMonth === now.getMonth() && calYear === now.getFullYear();
                      // תאריכים שכבר עברו מעומעמים ואי אפשר ללחוץ עליהם
                      const isPast = new Date(calYear, calMonth, dayNum) < todayStart;
                      return (
                        <CalendarDay
                          // ה-key כולל את המצב, כך שבכל שינוי בחירה היום נבנה מחדש מאפס (עיגול תקין)
                          key={`d-${i}-${isSel ? 's' : 'n'}${isToday ? 't' : ''}${isPast ? 'p' : ''}`}
                          dayNum={dayNum}
                          isSel={isSel}
                          isToday={isToday}
                          accentColor={accentColor}
                          textColor={textColor}
                          gapColor={sectionBg}
                          disabled={isPast}
                          onPress={() => setSelDate(new Date(calYear, calMonth, dayNum))}
                        />
                      );
                    })}
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal supportedOrientations={['portrait']} visible={fullDateModalVisible} transparent animationType="fade" onRequestClose={() => setFullDateModalVisible(false)}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={() => setFullDateModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => setFullDateModalVisible(false)}><Text style={{ color: accentColor, fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('exactDate')}</Text>
                    <View style={{flex: 1, alignItems: 'flex-end'}}>
                      <Pressable style={styles.primaryActionBtn} onPress={() => {
                        let picked = new Date(pickerYear, pickerMonth - 1, Math.min(pickerDay, daysInPickerMonth));
                        // תאריך שכבר עבר מתעגל להיום
                        if (picked < todayStart) picked = new Date(todayStart);
                        setCalYear(picked.getFullYear());
                        setCalMonth(picked.getMonth());
                        setSelDate(picked);
                        setFullDateModalVisible(false);
                      }}><Text style={styles.primaryActionBtnText}>{t('confirm')}</Text></Pressable>
                    </View>
                  </View>
                  
                  <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', paddingVertical: 10 }}>
                     <WheelPicker key={`pd-${daysInPickerMonth}`} itemHeight={vs(40)} fontSize={vs(22)} data={pickerDaysData} selectedValue={pickerDay} onValueChange={setPickerDay} textColor={textColor} />
                     <Text style={{ fontSize: 24, marginHorizontal: 10, color: textColor }}>/</Text>
                     <WheelPicker itemHeight={vs(40)} fontSize={vs(22)} data={pickerMonthsData} selectedValue={pickerMonth} onValueChange={onPickerMonthChange} textColor={textColor} />
                     <Text style={{ fontSize: 24, marginHorizontal: 10, color: textColor }}>/</Text>
                     <WheelPicker itemHeight={vs(40)} fontSize={vs(22)} data={pickerYearsData} selectedValue={pickerYear} onValueChange={onPickerYearChange} textColor={textColor} />
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal supportedOrientations={['portrait']} visible={groupModalVisible} transparent animationType="fade" onRequestClose={() => setGroupModalVisible(false)}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={() => setGroupModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={[styles.popupTitleCenter, { color: textColor }]}>{t('selectGroup')}</Text>
                  <ScrollView style={{ maxHeight: 200 }}>
                    <Pressable style={[styles.popupOption, { borderBottomColor: dividerColor }]} onPress={() => { setSelectedGroup(null); setGroupModalVisible(false); }}>
                      <Text style={{ color: textColor, fontSize: 16 }}>{t('noGroup')}</Text>
                      {selectedGroup === null && <Ionicons name="checkmark" size={24} color={accentColor} />}
                    </Pressable>
                    {localGroups.map((g, idx) => (
                      <Pressable key={g} style={[styles.popupOption, idx === localGroups.length - 1 ? { borderBottomWidth: 0 } : {}, { borderBottomColor: dividerColor }]} onPress={() => { setSelectedGroup(g); setGroupModalVisible(false); }}>
                        <Text style={{ color: textColor, fontSize: 16 }}>{g}</Text>
                        {selectedGroup === g && <Ionicons name="checkmark" size={24} color={accentColor} />}
                      </Pressable>
                    ))}
                  </ScrollView>
                  <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.dividerStrong, paddingTop: 15, marginTop: 5 }}>
                    <Pressable style={styles.newGroupActionBtn} onPress={() => { setGroupModalVisible(false); setNewGroupModalVisible(true); }}>
                      <Text style={{ color: accentColor, fontSize: 16, fontWeight: 'bold' }}>+ {t('newGroup')}</Text>
                    </Pressable>
                  </View>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal supportedOrientations={['portrait']} visible={newGroupModalVisible} transparent animationType="fade" onRequestClose={closeNewGroup}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={closeNewGroup}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={[styles.popupTitleCenter, { color: textColor }]}>{t('newGroup')}</Text>
                  <TextInput style={[styles.newGroupInput, { color: textColor, borderColor: accentColor }]} autoFocus placeholder={t('newGroupPlaceholder')} placeholderTextColor={subTextColor} value={newGroupName} onChangeText={setNewGroupName} textAlign={isRTL ? 'left' : 'right'} />
                  <Pressable style={styles.primaryActionBtn} onPress={() => {
                    const trimmed = newGroupName.trim();
                    // שם ריק לא משנה את הקבוצה שנבחרה
                    if (trimmed) {
                      if (!localGroups.includes(trimmed)) setLocalGroups([...localGroups, trimmed]);
                      setSelectedGroup(trimmed);
                    }
                    closeNewGroup();
                  }}>
                    <Text style={[styles.primaryActionBtnText, { textAlign: 'center' }]}>{t('confirm')}</Text>
                  </Pressable>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal supportedOrientations={['portrait']} visible={ringtoneModalVisible} transparent animationType="fade" onRequestClose={() => setRingtoneModalVisible(false)}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={() => setRingtoneModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={[styles.popupTitleCenter, { color: textColor }]}>{t('selectRingtone')}</Text>
                  <ScrollView style={{ maxHeight: 250 }}>
                    {RINGTONES.map((r, idx) => (
                      <Pressable key={r.id} style={[styles.popupOption, idx === RINGTONES.length - 1 ? { borderBottomWidth: 0 } : {}, { borderBottomColor: dividerColor }]} onPress={() => { setRingtone(r.id); setSoundEnabled(true); setRingtoneModalVisible(false); }}>
                        <Text style={{ color: r.id === ringtone ? accentColor : textColor, fontSize: 16, fontWeight: r.id === ringtone ? 'bold' : 'normal' }}>{t(r.labelKey)}</Text>
                        {ringtone === r.id && <Ionicons name="checkmark" size={24} color={accentColor} />}
                      </Pressable>
                    ))}
                  </ScrollView>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal supportedOrientations={['portrait']} visible={muteWarning !== null} transparent animationType="fade" onRequestClose={() => closeMuteWarning(false)}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={() => closeMuteWarning(false)}>
                <Pressable style={[styles.muteCard, { backgroundColor: sectionBg }]} onPress={() => {}}>
                  <Text style={styles.muteEmoji}>{muteWarning === 'silent' ? '😴' : '📳'}</Text>
                  <Text style={[styles.muteTitle, { color: textColor }]}>{t('muteWarningTitle')}</Text>
                  <Text style={[styles.muteBody, { color: subTextColor }]}>{muteWarning === 'silent' ? t('muteWarningAllOff') : t('muteWarningSoundOff')}</Text>
                  <Pressable style={styles.muteCheckRow} onPress={() => setMuteDontShowAgain(v => !v)} accessibilityRole="checkbox" accessibilityState={{ checked: muteDontShowAgain }}>
                    <Ionicons name={muteDontShowAgain ? 'checkbox' : 'square-outline'} size={22} color={muteDontShowAgain ? accentColor : subTextColor} />
                    <Text style={{ color: textColor, fontSize: 15 }}>{t('dontShowAgain')}</Text>
                  </Pressable>
                  <Pressable style={[styles.primaryActionBtn, styles.muteBtn]} onPress={() => closeMuteWarning(true)}>
                    <Text style={styles.primaryActionBtnText}>{t('gotIt')}</Text>
                  </Pressable>
                  <Pressable onPress={() => closeMuteWarning(false)} hitSlop={8} style={{ marginTop: 14 }}>
                    <Text style={{ color: subTextColor, fontSize: 14 }}>{t('backToEdit')}</Text>
                  </Pressable>
                </Pressable>
              </Pressable>
            </Modal>

            <Modal supportedOrientations={['portrait']} visible={snoozeModalVisible} transparent animationType="fade" onRequestClose={() => setSnoozeModalVisible(false)}>
              <Pressable style={[styles.popupOverlayCenter, { direction: isRTL ? 'rtl' : 'ltr' }]} onPress={() => setSnoozeModalVisible(false)}>
                <Pressable style={[styles.popupContentCenter, { backgroundColor: sectionBg, paddingBottom: 20 }]} onPress={() => {}}>
                  <View style={styles.intervalHeader}>
                    <Pressable style={{flex: 1, alignItems: 'flex-start'}} onPress={() => setSnoozeModalVisible(false)}><Text style={{ color: accentColor, fontSize: 16 }}>{t('cancel')}</Text></Pressable>
                    <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.popupTitle, { flex: 2, textAlign: 'center', marginBottom: 0, color: textColor }]}>{t('snooze')}</Text>
                    <View style={{flex: 1, alignItems: 'flex-end'}}>
                      <Pressable style={styles.primaryActionBtn} onPress={confirmSnoozeModal}>
                        <Text style={styles.primaryActionBtnText}>{t('confirm')}</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.snoozeBoxes}>
                    {/* כל כמה זמן */}
                    <View style={[styles.snoozeBox, { borderColor: dividerColor }]}>
                      <Text style={[styles.snoozeBoxTitle, { color: textColor }]}>{t('interval')}</Text>
                      <View style={styles.wheelWithLabel}>
                        <Text style={styles.absLabel}>{t('minutesTitle')}</Text>
                        <WheelPicker containerWidth={80} itemHeight={vs(38)} fontSize={vs(22)} data={SNOOZE_MINUTES_DATA} selectedValue={dSnoozeMinutes} onValueChange={setDSnoozeMinutes} textColor={textColor} />
                      </View>
                      <View style={styles.unlimitedRowSpacer} />
                    </View>

                    {/* כמה פעמים: המתג "ללא הגבלה" נמצא בתוך אותו קוביה, מתחת לגלגל */}
                    <View style={[styles.snoozeBox, { borderColor: dividerColor }]}>
                      <Text style={[styles.snoozeBoxTitle, { color: textColor }]} numberOfLines={1} adjustsFontSizeToFit>{t('snoozeTimes')}</Text>
                      <View style={styles.wheelWithLabel}>
                        <Text style={styles.absLabel}>{t('snoozeTimesUnit')}</Text>
                        {dSnoozeUnlimited ? (
                          <View style={{ width: 80, height: vs(38) * 3, justifyContent: 'center', alignItems: 'center' }}>
                            <Text style={{ color: accentColor, fontSize: vs(40), fontWeight: 'bold' }}>∞</Text>
                          </View>
                        ) : (
                          <WheelPicker containerWidth={80} itemHeight={vs(38)} fontSize={vs(22)} data={SNOOZE_COUNT_DATA} selectedValue={dSnoozeCount} onValueChange={setDSnoozeCount} textColor={textColor} />
                        )}
                      </View>
                      <View style={styles.unlimitedRow}>
                        <Text style={{ color: textColor, fontSize: 13, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit>{t('snoozeUnlimited')}</Text>
                        <CustomSwitch value={dSnoozeUnlimited} onValueChange={setDSnoozeUnlimited} />
                      </View>
                    </View>
                  </View>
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
  modalContainer: { flex: 1, width: '100%', maxWidth: 600, alignSelf: 'center', paddingTop: Platform.OS === 'ios' ? 40 : 10, marginTop: Platform.OS === 'ios' ? 0 : 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  dragHandleAreaWrapper: { backgroundColor: 'transparent', zIndex: 10 },
  dragHandleArea: { width: '100%', paddingTop: vs(10), paddingBottom: vs(15), alignItems: 'center' },
  dragIndicator: { width: 45, height: 6, backgroundColor: '#8E8E93', borderRadius: 3, opacity: 0.4 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 18, fontWeight: 'bold' },
  
  topSection: { marginTop: '1%' },
  pickerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginVertical: vs(8), width: '100%' },
  sideSpacer: { flex: 1, paddingHorizontal: 8 },
  // מספרי השעה תמיד משמאל לימין (שעות : דקות), גם בעברית
  wheelsCenter: { flexDirection: 'row', direction: 'ltr', alignItems: 'center' },
  colon: { fontSize: vs(40), marginHorizontal: 0, fontWeight: 'bold', marginBottom: 4 },
  
  amPmContainer: { gap: 8 },
  amPmBtn: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, alignItems: 'center', backgroundColor: 'transparent' },
  amPmBtnActive: { backgroundColor: '#007AFF22', borderColor: '#007AFF55' },
  amPmBtnInactive: { borderColor: '#8E8E9355' },
  amPmText: { fontSize: 15, fontWeight: 'bold' },
  amPmTextActive: { color: '#007AFF' },
  amPmTextInactive: { color: '#8E8E93' },

  daysControlRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginBottom: '1.5%' },
  // רוחב זהה לתא של יום בשורת הימים, כדי שהאייקון יהיה בדיוק מעל יום ראשון
  iconBtn: { width: '14.2857%', alignItems: 'center', paddingVertical: 4 },
  actionBtnDaily: { paddingVertical: 5, paddingHorizontal: 12, backgroundColor: '#007AFF15', borderColor: '#007AFF40', borderWidth: 1, borderRadius: 16 },
  actionBtnText: { color: '#007AFF', fontSize: 13, fontWeight: 'bold' },

  daysRow: { flexDirection: 'row', paddingHorizontal: 20 },
  dayCell: { flex: 1, alignItems: 'center' },
  dayCircle: { justifyContent: 'center', alignItems: 'center' },
  
  middleFlexContainer: { height: SCREEN_HEIGHT * 0.08, flexDirection: 'row', paddingHorizontal: 20, justifyContent: 'space-between', alignItems: 'center' },
  statusTextWrapper: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingEnd: 10 },
  statusTextInfo: { fontSize: 14, fontWeight: '500', opacity: 0.9, flexShrink: 1 },
  trashBtnSmall: { padding: 4, backgroundColor: '#FF3B3015', borderRadius: 6 },
  actionBtnSmall: { paddingVertical: 5, paddingHorizontal: 12, backgroundColor: '#007AFF08', borderColor: '#007AFF25', borderWidth: 1, borderRadius: 12 },
  actionBtnActive: { backgroundColor: '#007AFF' },
  actionBtnSmallText: { color: '#007AFF', fontSize: 12, fontWeight: '600' },

  bottomSection: { flex: 1 },
  settingsBlock: { flex: 1, marginHorizontal: 16, borderRadius: 14, overflow: 'hidden', marginBottom: vs(20) },
  
  optionRow: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, borderBottomWidth: 0.5 },
  optionRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  nameField: { marginHorizontal: 16, marginBottom: vs(10), borderRadius: 12, height: vs(42), flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 },
  nameInput: { flex: 1, fontSize: 16, paddingVertical: 0, height: '100%' },
  // שורת הגדרה עם כותרת (ערך בכחול לידה) ומתג: לחיצה על הכותרת פותחת פופאפ, והמתג נמצא בשורה עצמה
  optionMain: { flex: 1, alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, marginEnd: 10 },
  snoozeBoxes: { flexDirection: 'row', direction: 'ltr', gap: 12, alignItems: 'stretch' },
  snoozeBox: { flex: 1, borderWidth: 1, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'space-between' },
  snoozeBoxTitle: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  unlimitedRowSpacer: { height: 34 },
  muteCard: { width: '84%', maxWidth: 360, borderRadius: 24, paddingVertical: 24, paddingHorizontal: 22, alignItems: 'center' },
  muteEmoji: { fontSize: 48, marginBottom: 8 },
  muteTitle: { fontSize: 19, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  muteBody: { fontSize: 15, lineHeight: 21, textAlign: 'center', marginBottom: 18 },
  muteCheckRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 18 },
  muteBtn: { alignSelf: 'stretch', alignItems: 'center', paddingVertical: 12 },
  unlimitedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, maxWidth: '100%' },
  groupBtn: { marginHorizontal: 16, borderRadius: 14, height: vs(60), flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },

  popupOverlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 },
  popupContentCenter: { width: '100%', maxWidth: 420, borderRadius: 16, padding: 20, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4 },
  
  primaryActionBtn: { backgroundColor: '#007AFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  primaryActionBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  
  intervalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: vs(20), alignItems: 'center', width: '100%' },
  intervalTable: { width: '100%', alignItems: 'center' },
  intervalTimesRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', borderBottomWidth: 0.5, borderBottomColor: '#333', paddingBottom: vs(15), marginBottom: vs(15) },
  intervalRowBottom: { alignItems: 'center', width: '100%' },
  intervalCol: { flex: 1, alignItems: 'center' },
  
  intervalHeaderBox: { alignItems: 'center', marginBottom: 2 },
  tomorrowSlot: { height: 14, justifyContent: 'center', alignItems: 'center' },
  tomorrowText: { color: '#007AFF', fontSize: 11, fontWeight: 'bold' },
  intervalPopupLabel: { fontSize: 15, fontWeight: '600' },
  
  intervalPopupWheels: { flexDirection: 'row', direction: 'ltr', alignItems: 'center', justifyContent: 'center' },
  amPmSegment: { flexDirection: 'row', direction: 'ltr', borderWidth: 1, borderRadius: 10, overflow: 'hidden', marginTop: 10 },
  amPmSegmentBtn: { minWidth: 48, height: 32, paddingHorizontal: 8, justifyContent: 'center', alignItems: 'center' },
  amPmSegmentBtnActive: { backgroundColor: '#007AFF' },
  amPmSegmentText: { fontSize: 13, fontWeight: '700', color: '#8E8E93' },
  amPmSegmentTextActive: { color: '#FFF' },
  intervalSummary: { marginTop: 14, minHeight: 34, fontSize: 13, textAlign: 'center' },
  colonSmallWrapper: { width: 14, alignItems: 'center' },
  colonSmallCentered: { fontSize: 24, fontWeight: 'bold', marginBottom: 0 },
  
  
  intervalPopupWheelsRelative: { flexDirection: 'row', direction: 'ltr', alignItems: 'center', justifyContent: 'center' },
  wheelWithLabel: { alignItems: 'center' },
  absLabel: { fontSize: 11, color: '#8E8E93', marginBottom: 5 },
  
  popupTitle: { fontSize: 18, fontWeight: 'bold' },
  popupTitleCenter: { fontSize: 18, fontWeight: 'bold', textAlign: 'center', marginBottom: 15 },

  calTitleBtn: { borderWidth: 1.5, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
  calendarControls: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, paddingHorizontal: 10 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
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