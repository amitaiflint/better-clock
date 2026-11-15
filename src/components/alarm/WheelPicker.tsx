import React, { useMemo, useRef } from 'react';
import { View, Pressable, Animated } from 'react-native';

const INFINITE_MULTIPLIER = 40;
// הבלוק (חזרה שלמה של data) שבו הגלגל מתחיל
const INITIAL_BLOCK = Math.floor(INFINITE_MULTIPLIER / 2);

interface WheelPickerProps {
  data: number[];
  selectedValue: number;
  onValueChange: (value: number, absoluteIndex?: number) => void;
  textColor: string;
  onPressCenter?: () => void;
  itemHeight?: number;
  fontSize?: number;
  containerWidth?: number;
  /** נקרא תוך כדי גלילה בכל פעם שהגלגל חוצה את הגבול בין סוף הרשימה לתחילתה (למשל בין 11 ל-12). delta = מספר הבלוקים שנחצו (שלילי = גלילה כלפי מעלה) */
  onCycleCross?: (delta: number) => void;
}

export default function WheelPicker({ data, selectedValue, onValueChange, textColor, onPressCenter, itemHeight = 40, fontSize = 26, containerWidth, onCycleCross }: WheelPickerProps) {
  // הרשימה המורחבת נבנית רק כשתוכן הנתונים משתנה (ולא בכל רינדור של המסך)
  const dataKey = data.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const extendedData = useMemo(() => Array(INFINITE_MULTIPLIER).fill(data).flat() as number[], [dataKey]);
  const safeValue = data.includes(selectedValue) ? selectedValue : data[0];
  const initialCenterIndex = Math.floor(INFINITE_MULTIPLIER / 2) * data.length + data.indexOf(safeValue);
  
  const scrollY = useRef(new Animated.Value((initialCenterIndex - 1) * itemHeight)).current;

  // --- מעקב אחרי חציית הגבול בין סוף הרשימה לתחילתה (למשל 11 -> 12) תוך כדי גלילה ---
  // הכל נשמר ב-refs כדי שהמטפלים (שנוצרים פעם אחת) תמיד יקראו את הערכים העדכניים
  const latest = useRef({ itemHeight, length: data.length, onCycleCross });
  latest.current = { itemHeight, length: data.length, onCycleCross };
  const lastBlock = useRef(INITIAL_BLOCK);
  // מדווחים רק על גלילה שהמשתמש התחיל. כך תזוזות אוטומטיות של הגלגל (איפוס מיקום אחרי בחירה) לא ייחשבו כחציה
  const isUserScrolling = useRef(false);

  const trackBlock = (offsetY: number, report: boolean) => {
    const { itemHeight: h, length, onCycleCross: cb } = latest.current;
    const block = Math.floor((Math.round(offsetY / h) + 1) / length);
    const delta = block - lastBlock.current;
    lastBlock.current = block;
    if (report && delta !== 0) cb?.(delta);
  };

  // אירוע הגלילה נוצר פעם אחת בלבד (ולא בכל רינדור), כדי לא לנתק ולחבר אותו מחדש באמצע גלילה
  const handleScroll = useMemo(
    () => Animated.event(
      [{ nativeEvent: { contentOffset: { y: scrollY } } }],
      {
        useNativeDriver: true,
        listener: (e: any) => { if (isUserScrolling.current) trackBlock(e.nativeEvent.contentOffset.y, true); },
      }
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scrollY]
  );

  return (
    <View style={{ height: itemHeight * 3, width: containerWidth || (fontSize > 24 ? 75 : 55), justifyContent: 'center', alignItems: 'center' }}>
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
        onScroll={handleScroll}
        onScrollBeginDrag={(e) => {
          // אם תפסו את הגלגל באמצע תנועה ממשיכים לדווח, אחרת מתחילים מנקודת ייחוס חדשה
          trackBlock(e.nativeEvent.contentOffset.y, isUserScrolling.current);
          isUserScrolling.current = true;
        }}
        onMomentumScrollEnd={(e) => {
          const y = e.nativeEvent.contentOffset.y;
          // סנכרון אחרון עם המיקום הסופי, לפני שמעדכנים את הערך שנבחר
          if (isUserScrolling.current) trackBlock(y, true);
          isUserScrolling.current = false;
          const index = Math.round(y / itemHeight) + 1;
          if (extendedData[index] !== undefined) onValueChange(extendedData[index], index);
        }}
        keyExtractor={(_, index) => index.toString()}
        renderItem={({ item, index }) => {
          const position = (index - 1) * itemHeight;
          const opacity = scrollY.interpolate({ inputRange: [position - itemHeight, position, position + itemHeight], outputRange: [0.3, 1, 0.3], extrapolate: 'clamp' });
          const scale = scrollY.interpolate({ inputRange: [position - itemHeight, position, position + itemHeight], outputRange: [0.8, 1.15, 0.8], extrapolate: 'clamp' });

          return (
            <Pressable style={{ height: itemHeight, justifyContent: 'center', alignItems: 'center', width: '100%' }} onPress={onPressCenter}>
              <Animated.Text allowFontScaling={false} style={{ fontSize: fontSize, fontWeight: 'bold', color: textColor, opacity, transform: [{ scale }] }}>
                {item.toString().padStart(2, '0')}
              </Animated.Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}