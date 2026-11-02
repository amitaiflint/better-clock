import { getLocales } from 'expo-localization';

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
    hourlyRepeat: 'חזרה לפי שעה',
    hourlyActive: 'חזרתיות פעילה',
    startTime: 'התחלה',
    endTime: 'סיום',
    interval: 'מרווח',
    tomorrow: '(מחר)',
    specificDate: 'תאריך ספציפי',
    dateActive: 'תאריך נבחר',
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
    hourlyRepeat: 'Hourly Repeat',
    hourlyActive: 'Repeat Active',
    startTime: 'Start',
    endTime: 'End',
    interval: 'Interval',
    tomorrow: '(Tomorrow)',
    specificDate: 'Specific Date',
    dateActive: 'Date Set',
  },
};

const deviceLanguage = getLocales()[0]?.languageCode;
export const currentLang = deviceLanguage === 'en' ? 'en' : 'he';

export function t(key: keyof typeof translations['he']): any {
  return (translations[currentLang] as any)[key] || (translations['he'] as any)[key] || key;
}

export function tArray(key: keyof typeof translations['he']): string[] {
  return (translations[currentLang] as any)[key] || (translations['he'] as any)[key] || [];
}