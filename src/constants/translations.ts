import { useSyncExternalStore } from 'react';
import { getLocales, getCalendars } from 'expo-localization';

export const translations = {
  he: {
    cancel: 'ביטול',
    delete: 'מחק',
    save: 'שמור',
    addAlarm: 'הוספת שעון',
    editAlarm: 'עריכת שעון',
    chainPosition: 'שעון {n} בשרשרת',
    chainAdd: 'שעון נוסף בשרשרת',
    chainTitleAdd: 'הוספת שעון לשרשרת',
    chainTitleEdit: 'שעון {n} בשרשרת',
    chainAfterPrevious: 'אחרי השעון הקודם',
    chainRingsAt: 'יצלצל בשעה {time}',
    chainFromFirst: '{d} אחרי השעון הראשון',
    chainOffsetInvalid: 'צריך להיות לפחות דקה',
    chainInherited: 'נקבע לפי השעון הראשון',
    chainAddShort: 'הוסף שעון אחריו',
    settings: 'הגדרות',
    languageTitle: 'שפה',
    languageSystem: 'בהתאם לשפת המערכת',
    snooze: 'נודניק',
    snoozeInterval: '{n} דק׳',
    snoozeCountMany: '{n} פעמים',
    snoozeCountOne: 'פעם אחת',
    snoozeCountUnlimited: 'ללא הגבלה',
    snoozeTimes: 'מספר פעמים',
    snoozeUnlimited: 'ללא הגבלה',
    muted: 'מושתק',
    muteWarningTitle: 'השעון הושתק',
    muteWarningSoundOff: 'השעון לא ישמיע צליל, הוא רק ירטוט.',
    muteWarningAllOff: 'השעון לא ישמיע צליל ולא ירטוט. יש סיכוי טוב שתישן ישר דרכו',
    dontShowAgain: 'אל תציג שוב',
    gotIt: 'הבנתי',
    warnVibrateOnlySetting: 'אזהרה בשמירת שעון מושתק עם רטט בלבד',
    warnSilentSetting: 'אזהרה בשמירת שעון מושתק וללא רטט',
    backToEdit: 'חזרה לעריכה',
    alarmsSection: 'שעונים',
    nextAlarmAt: 'השעון הבא הוא בשעה {time}',
    nextAlarmIn: 'בעוד {parts}',
    noActiveAlarms: 'אין שעונים פעילים',
    dayOne: 'יום', dayTwo: 'יומיים', dayMany: '{n} ימים',
    hourOne: 'שעה', hourTwo: 'שעתיים', hourMany: '{n} שעות',
    minuteOne: 'דקה', minuteTwo: 'שתי דקות', minuteMany: '{n} דקות',
    joinAnd: 'ו',
    joinAndNum: 'ו-',
    snoozeTimesUnit: 'פעמים',
    selectedCount: '{n} נבחרו',
    notificationsSection: 'התראות',
    missedAlarmNotification: 'התראה על שעון שפוספס',
    noAlarms: 'אין שעונים עדיין',
    noAlarmsHint: 'לחץ על + כדי להוסיף שעון',
    emptyGroup: 'אין שעונים בקבוצה הזו',
    name: 'שם',
    enterName: 'שם השעון',
    ringtone: 'צלצול',
    vibrate: 'רטט',
    deleteAfterRinging: 'מחק אחרי הפעלה',
    addGroup: 'הוספה לקבוצה',
    groupPrefix: 'קבוצה: ',
    noGroup: 'ללא קבוצה',
    selectGroup: 'בחר קבוצה',
    newGroup: 'קבוצה חדשה',
    newGroupPlaceholder: 'שם הקבוצה...',
    confirm: 'אישור',
    selectRingtone: 'בחר צלצול',
    daily: 'יומי',
    oneTime: 'חד-פעמי',
    alarm: 'שעון מעורר',
    defaultRingtone: 'ראדאר (ברירת מחדל)',
    wavesRingtone: 'גלים',
    classicRingtone: 'השכמה קלאסית',
    spotifyRingtone: 'Spotify',
    days: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
    fullDays: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
    hourlyRepeat: 'חזרה לפי שעה',
    hourlyActive: 'חזרתיות פעילה',
    startTime: 'התחלה',
    endTime: 'סיום',
    interval: 'מרווח',
    tomorrow: '(מחר)',
    specificDate: 'תאריך',
    exactDate: 'תאריך מדויק',
    hoursTitle: 'שעות',
    minutesTitle: 'דקות',
    secondsTitle: 'שניות',
    hoursShort: 'ש׳',
    minutesShort: 'ד׳',
    secondsShort: 'ש׳',
    intervalZeroError: 'המרווח חייב להיות גדול מאפס',
    intervalEndBeforeStartError: 'שעת הסיום חייבת להיות אחרי שעת ההתחלה',
    intervalTooLongError: 'המרווח לא יכול להיות ארוך מהטווח בין ההתחלה לסיום ({range})',
    intervalDesc: 'כל {interval} משעה {start} עד {end}',
    invalidStartTime: 'זמן התחלה לא תקין',
    timer: 'טיימר',
    stopwatch: 'סטופר',
    worldClock: 'שעון עולמי',
    defaultGroups: ['בוקר', 'עבודה'],
    appearance: 'מראה',
    themeSystem: 'לפי המכשיר',
    themeLight: 'בהיר',
    themeDark: 'כהה',
  },
  en: {
    cancel: 'Cancel',
    delete: 'Delete',
    save: 'Save',
    addAlarm: 'Add Alarm',
    editAlarm: 'Edit Alarm',
    chainPosition: 'Alarm {n} in chain',
    chainAdd: 'Add alarm to chain',
    chainTitleAdd: 'Add chain alarm',
    chainTitleEdit: 'Chain alarm {n}',
    chainAfterPrevious: 'After previous alarm',
    chainRingsAt: 'Rings at {time}',
    chainFromFirst: '{d} after the first alarm',
    chainOffsetInvalid: 'Must be at least one minute',
    chainInherited: 'Set by the first alarm',
    chainAddShort: 'Add an alarm after this one',
    settings: 'Settings',
    languageTitle: 'Language',
    languageSystem: 'Follow system language',
    snooze: 'Snooze',
    snoozeInterval: '{n} min',
    snoozeCountMany: '{n} times',
    snoozeCountOne: '1 time',
    snoozeCountUnlimited: 'unlimited',
    snoozeTimes: 'Number of times',
    snoozeUnlimited: 'Unlimited',
    muted: 'Muted',
    muteWarningTitle: 'Alarm muted',
    muteWarningSoundOff: 'This alarm won’t play a sound, it will only vibrate.',
    muteWarningAllOff: 'No sound and no vibration. You might sleep right through it',
    dontShowAgain: 'Don’t show again',
    gotIt: 'Got it',
    warnVibrateOnlySetting: 'Warn when saving a muted alarm (vibrate only)',
    warnSilentSetting: 'Warn when saving a muted alarm (no vibration)',
    backToEdit: 'Back to editing',
    alarmsSection: 'ALARMS',
    nextAlarmAt: 'Next alarm at {time}',
    nextAlarmIn: 'in {parts}',
    noActiveAlarms: 'No active alarms',
    dayOne: '1 day', dayTwo: '2 days', dayMany: '{n} days',
    hourOne: '1 hour', hourTwo: '2 hours', hourMany: '{n} hours',
    minuteOne: '1 minute', minuteTwo: '2 minutes', minuteMany: '{n} minutes',
    joinAnd: 'and ',
    joinAndNum: 'and ',
    snoozeTimesUnit: 'times',
    selectedCount: '{n} selected',
    notificationsSection: 'NOTIFICATIONS',
    missedAlarmNotification: 'Notify about missed alarms',
    noAlarms: 'No alarms yet',
    noAlarmsHint: 'Tap + to add one',
    emptyGroup: 'No alarms in this group',
    name: 'Name',
    enterName: 'Alarm name',
    ringtone: 'Ringtone',
    vibrate: 'Vibrate',
    deleteAfterRinging: 'Delete after ringing',
    addGroup: 'Add to group',
    groupPrefix: 'Group: ',
    noGroup: 'No group',
    selectGroup: 'Select group',
    newGroup: 'New group',
    newGroupPlaceholder: 'Group name...',
    confirm: 'OK',
    selectRingtone: 'Select ringtone',
    daily: 'Daily',
    oneTime: 'Once',
    alarm: 'Alarm',
    defaultRingtone: 'Radar (Default)',
    wavesRingtone: 'Waves',
    classicRingtone: 'Classic Alarm',
    spotifyRingtone: 'Spotify',
    days: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
    fullDays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    hourlyRepeat: 'Hourly Repeat',
    hourlyActive: 'Repeat Active',
    startTime: 'Start',
    endTime: 'End',
    interval: 'Interval',
    tomorrow: '(Tomorrow)',
    specificDate: 'Date',
    exactDate: 'Exact Date',
    hoursTitle: 'hrs',
    minutesTitle: 'min',
    secondsTitle: 'sec',
    hoursShort: 'h',
    minutesShort: 'm',
    secondsShort: 's',
    intervalZeroError: 'Interval must be greater than zero',
    intervalEndBeforeStartError: 'End time must be after start time',
    intervalTooLongError: "Interval can't be longer than the range between start and end ({range})",
    intervalDesc: 'Every {interval} from {start} to {end}',
    invalidStartTime: 'Invalid start time',
    timer: 'Timer',
    stopwatch: 'Stopwatch',
    worldClock: 'World Clock',
    defaultGroups: ['Morning', 'Work'],
    appearance: 'Appearance',
    themeSystem: 'System',
    themeLight: 'Light',
    themeDark: 'Dark',
  },
};

const locales = getLocales();
const calendars = getCalendars();

export type LanguageCode = 'he' | 'en';
export type LanguagePref = 'system' | LanguageCode;

// שפת המכשיר: ברירת המחדל היא אנגלית. עברית רק אם שפת המכשיר היא עברית
const deviceLang = locales[0]?.languageCode;
export const deviceLanguage: LanguageCode = deviceLang === 'he' || deviceLang === 'iw' ? 'he' : 'en';

// השפה הפעילה. משתנה כשהמשתמש בוחר שפה בהגדרות (ראו store/languageStore.ts).
// מסכים שמציגים טקסט נבנים מחדש כשהיא משתנה (useLanguage), ולכן אסור לשמור ערכים שתלויים בשפה במשתנים ברמת הקובץ
export let currentLang: LanguageCode = deviceLanguage;
export let isRTL = currentLang === 'he';

const languageListeners = new Set<() => void>();

export function setLanguage(code: LanguageCode) {
  if (code === currentLang) return;
  currentLang = code;
  isRTL = code === 'he';
  languageListeners.forEach(l => l());
}

function subscribeLanguage(listener: () => void) {
  languageListeners.add(listener);
  return () => { languageListeners.delete(listener); };
}

// מחזיר את השפה הפעילה, ומרנדר מחדש את הרכיב כשהיא משתנה
export function useLanguage(): LanguageCode {
  return useSyncExternalStore(subscribeLanguage, () => currentLang, () => currentLang);
}

// לפי ההגדרה של הטלפון. אם המכשיר לא מדווח עליה (null) - ברירת המחדל היא שעון של 24 שעות
export const uses24HourClock: boolean = calendars?.[0]?.uses24hourClock ?? true;

export function t(key: keyof typeof translations['he']): any {
  return (translations[currentLang] as any)[key] || (translations['en'] as any)[key] || key;
}

export function tArray(key: keyof typeof translations['he']): string[] {
  return (translations[currentLang] as any)[key] || (translations['en'] as any)[key] || [];
}