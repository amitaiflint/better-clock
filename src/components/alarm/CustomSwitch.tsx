import React, { useEffect, useRef } from 'react';
import { Pressable, Animated, StyleSheet, useColorScheme } from 'react-native';

interface CustomSwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}

export default function CustomSwitch({ value, onValueChange, disabled }: CustomSwitchProps) {
  const isDark = useColorScheme() === 'dark';
  const translateX = useRef(new Animated.Value(value ? 25 : 2)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: value ? 25 : 2,
      useNativeDriver: true,
      bounciness: 2,
    }).start();
  }, [value]);

  const trackColor = disabled
    ? (isDark ? '#2C2C2E' : '#D1D1D6')
    : value ? '#007AFF' : (isDark ? '#39393D' : '#E5E5EA');

  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      style={[styles.track, { backgroundColor: trackColor, opacity: disabled ? 0.5 : 1 }]}
    >
      <Animated.View style={[styles.thumb, { transform: [{ translateX }] }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: { width: 51, height: 27, borderRadius: 13.5, justifyContent: 'center' },
  thumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFF', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 2 },
});