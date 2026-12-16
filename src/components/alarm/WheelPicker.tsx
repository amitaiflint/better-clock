import React, { useMemo, useRef } from 'react';
import { View, Pressable, Animated, Easing } from 'react-native';

const INFINITE_MULTIPLIER = 40;
// משך האנימציה שבה הגלגל "נוחת" על המספר הקרוב ביותר, אחרי שהגלילה נעצרת בין מספרים
const SETTLE_DURATION_MS = 340;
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
  const listRef = useRef<any>(null);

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

  // --- נחיתה חלקה על המספר הקרוב ---
  // במקום ה-snap הפתאומי של המערכת, כשהגלילה נעצרת בין מספרים הגלגל מתגלגל לאט ובעדינות למספר הקרוב.
  const settling = useRef(false);
  const settleRef = useRef<{ value: Animated.Value; listenerId: string } | null>(null);
  const extendedRef = useRef(extendedData);
  extendedRef.current = extendedData;
  const onChangeRef = useRef(onValueChange);
  onChangeRef.current = onValueChange;

  const finish = (y: number) => {
    // סנכרון אחרון עם המיקום הסופי, לפני שמעדכנים את הערך שנבחר
    if (isUserScrolling.current) trackBlock(y, true);
    isUserScrolling.current = false;
    const index = Math.round(y / latest.current.itemHeight) + 1;
    const value = extendedRef.current[index];
    if (value !== undefined) onChangeRef.current(value, index);
  };

  const stopSettle = () => {
    const current = settleRef.current;
    if (!current) return;
    current.value.stopAnimation();
    current.value.removeListener(current.listenerId);
    settleRef.current = null;
    settling.current = false;
  };

  const settle = (fromY: number) => {
    const h = latest.current.itemHeight;
    const target = Math.round(fromY / h) * h;
    stopSettle();
    if (Math.abs(target - fromY) < 0.5) { finish(target); return; }
    settling.current = true;
    const value = new Animated.Value(fromY);
    const listenerId = value.addListener(({ value: y }) => listRef.current?.scrollToOffset({ offset: y, animated: false }));
    settleRef.current = { value, listenerId };
    Animated.timing(value, { toValue: target, duration: SETTLE_DURATION_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false })
      .start(({ finished }) => {
        value.removeListener(listenerId);
        if (settleRef.current?.value === value) settleRef.current = null;
        if (finished) { settling.current = false; finish(target); }
      });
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
        ref={listRef}
        data={extendedData}
        style={{ width: '100%' }}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        scrollEventThrottle={16}
        initialNumToRender={10}
        windowSize={5}
        contentOffset={{ x: 0, y: (initialCenterIndex - 1) * itemHeight }}
        getItemLayout={(_, index) => ({ length: itemHeight, offset: itemHeight * index, index })}
        onScroll={handleScroll}
        onScrollBeginDrag={(e) => {
          // נוגעים בגלגל באמצע נחיתה: עוצרים אותה ומשחררים לשליטה ידנית
          stopSettle();
          // אם תפסו את הגלגל באמצע תנועה ממשיכים לדווח, אחרת מתחילים מנקודת ייחוס חדשה
          trackBlock(e.nativeEvent.contentOffset.y, isUserScrolling.current);
          isUserScrolling.current = true;
        }}
        onScrollEndDrag={(e) => {
          // עוזבים את הגלגל בלי תנופה: אין תנועה שתמשיך מעצמה, אז נוחתים מיד.
          // (אם יש תנופה, הנחיתה מתחילה כשהיא נגמרת, ב-onMomentumScrollEnd)
          const vy = e.nativeEvent.velocity?.y;
          if (vy !== undefined && Math.abs(vy) < 0.1) settle(e.nativeEvent.contentOffset.y);
        }}
        onMomentumScrollEnd={(e) => {
          if (settling.current) return;
          settle(e.nativeEvent.contentOffset.y);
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