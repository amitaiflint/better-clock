import { getLocales, getCalendars } from 'expo-localization';

export const translations = {
  he: {
    cancel: 'ביטול',
    save: 'שמור',
    addAlarm: 'הוספת שעון',
    name: 'שם',
    enterName: 'הכנס שם',
    ringtone: 'צלצול',
    vibrate: 'רטט בעת צלצול',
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
    intervalZeroError: 'המרווח חייב להיות גדול מאפס',
    intervalEndBeforeStartError: 'שעת הסיום חייבת להיות אחרי שעת ההתחלה',
    intervalTooLongError: 'המרווח לא יכול להיות ארוך מהטווח בין ההתחלה לסיום ({range})',
    intervalDesc: 'כל {interval} משעה {start} עד {end}',
  },
  en: {
    cancel: 'Cancel',
    save: 'Save',
    addAlarm: 'Add Alarm',
    name: 'Name',
    enterName: 'Enter name',
    ringtone: 'Ringtone',
    vibrate: 'Vibrate on alarm',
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
    oneTime: 'One-time',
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
    intervalZeroError: 'Interval must be greater than zero',
    intervalEndBeforeStartError: 'End time must be after start time',
    intervalTooLongError: "Interval can't be longer than the range between start and end ({range})",
    intervalDesc: 'Every {interval} from {start} to {end}',
  },
};

const locales = getLocales();
const calendars = getCalendars();

export const currentLang = locales[0]?.languageCode === 'en' ? 'en' : 'he';
export const uses24HourClock = calendars && calendars.length > 0 
  ? calendars[0].uses24hourClock 
  : !new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions().hour12;

export function t(key: keyof typeof translations['he']): any {
  return (translations[currentLang] as any)[key] || (translations['he'] as any)[key] || key;
}

export function tArray(key: keyof typeof translations['he']): string[] {
  return (translations[currentLang] as any)[key] || (translations['he'] as any)[key] || [];
}