import React, { useRef } from 'react';
import { View, Pressable, Animated } from 'react-native';

const INFINITE_MULTIPLIER = 40; // הוקטן לביצועים חלקים במעבר 5 ל-1

interface WheelPickerProps {
  data: number[];
  selectedValue: number;
  onValueChange: (value: number, absoluteIndex?: number) => void;
  textColor: string;
  onPressCenter?: () => void;
  itemHeight?: number;
  fontSize?: number;
}

export default function WheelPicker({ data, selectedValue, onValueChange, textColor, onPressCenter, itemHeight = 50, fontSize = 34 }: WheelPickerProps) {
  const extendedData = Array(INFINITE_MULTIPLIER).fill(data).flat();
  const safeValue = data.includes(selectedValue) ? selectedValue : data[0];
  const initialCenterIndex = Math.floor(INFINITE_MULTIPLIER / 2) * data.length + data.indexOf(safeValue);
  
  const scrollY = useRef(new Animated.Value((initialCenterIndex - 1) * itemHeight)).current;

  return (
    <View style={{ height: itemHeight * 3, width: fontSize > 24 ? 90 : 60, justifyContent: 'center', alignItems: 'center' }}>
      <Animated.FlatList
        data={extendedData}
        style={{ width: '100%' }}
        showsVerticalScrollIndicator={false}
        snapToInterval={itemHeight}
        decelerationRate="normal"
        scrollEventThrottle={16}
        initialNumToRender={10}
        windowSize={5}
        contentOffset={{ x: 0, y: (initialCenterIndex - 1) * itemHeight }}
        getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.y / itemHeight) + 1;
          if (extendedData[index] !== undefined) onValueChange(extendedData[index], index);
        }}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item, index }) => {
          const position = (index - 1) * itemHeight;
          const opacity = scrollY.interpolate({ inputRange: [position - itemHeight, position, position + itemHeight], outputRange: [0.25, 1, 0.25], extrapolate: 'clamp' });
          const scale = scrollY.interpolate({ inputRange: [position - itemHeight, position, position + itemHeight], outputRange: [0.75, 1.25, 0.75], extrapolate: 'clamp' });

          return (
            <Pressable style={{ height: itemHeight, justifyContent: 'center', alignItems: 'center', width: '100%' }} onPress={onPressCenter}>
              <Animated.Text style={{ fontSize: fontSize, fontWeight: 'bold', color: textColor, opacity, transform: [{ scale }] }}>
                {item.toString().padStart(2, '0')}
              </Animated.Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}