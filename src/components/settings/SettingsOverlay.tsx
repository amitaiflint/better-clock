import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SettingsContent from './SettingsContent';
import { t, useLanguage } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { closeSettings, useSettingsOverlayOpen } from '../../store/settingsOverlayStore';

// מסך ההגדרות: שכבה שמחליקה מלמטה מעל כל האפליקציה. הכותרת והתוכן הם חלק מאותו מסך, ולכן נעים ונסגרים יחד
// (במעבר המסכים של המערכת הכותרת והתוכן נראו נפרדים בסגירה)
export default function SettingsOverlay() {
  const open = useSettingsOverlayOpen();
  const lang = useLanguage();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const slide = useRef(new Animated.Value(height)).current;
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setShown(true);
      Animated.timing(slide, { toValue: 0, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else {
      Animated.timing(slide, { toValue: height, duration: 260, easing: Easing.in(Easing.cubic), useNativeDriver: true })
        .start(({ finished }) => { if (finished) setShown(false); });
    }
  }, [open, slide, height]);

  // כפתור החזרה של אנדרואיד סוגר את ההגדרות
  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { closeSettings(); return true; });
    return () => sub.remove();
  }, [open]);

  if (!shown) return null;

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, transform: [{ translateY: slide }] }]}
      pointerEvents={open ? 'auto' : 'none'}
    >
      <View style={[styles.header, { paddingTop: insets.top, backgroundColor: colors.chrome, borderBottomColor: colors.chromeBorder }]}>
        <Pressable onPress={closeSettings} hitSlop={12} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel={t('cancel')}>
          <Ionicons name="close" size={26} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>{t('settings')}</Text>
      </View>
      {/* כשמחליפים שפה התוכן נבנה מחדש, כדי שהטקסטים והכיוון יתעדכנו */}
      <SettingsContent key={lang} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  closeBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '600', marginStart: 8 },
});
