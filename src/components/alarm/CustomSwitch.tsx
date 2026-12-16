import React, { useEffect, useRef } from 'react';
import { Pressable, Animated, StyleSheet } from 'react-native';
import { isRTL } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';

interface CustomSwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}

export default function CustomSwitch({ value, onValueChange, disabled }: CustomSwitchProps) {
  const { colors } = useAppTheme();
  // מיקום הכפתור העגול (מהקצה השמאלי של המסילה). בעברית המתג מתהפך: "פעיל" = שמאל
  const OFF_X = isRTL ? 25 : 2;
  const ON_X = isRTL ? 2 : 25;
  const translateX = useRef(new Animated.Value(value ? ON_X : OFF_X)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: value ? ON_X : OFF_X,
      useNativeDriver: true,
      bounciness: 2,
    }).start();
  }, [value]);

  const trackColor = disabled
    ? colors.switchDisabled
    : value ? colors.accent : colors.switchOff;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      onPress={() => !disabled && onValueChange(!value)}
      style={[styles.track, { backgroundColor: trackColor, opacity: disabled ? 0.5 : 1 }]}
    >
      <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 51, height: 27, borderRadius: 13.5 },
  // מיקום פיזי (left) ולא לוגי, כדי שהתנועה תהיה זהה בכל כיוון כתיבה
  thumb: { position: 'absolute', left: 0, top: 1.5, width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 2 },
});
