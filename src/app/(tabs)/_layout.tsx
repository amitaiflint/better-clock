import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Pressable } from 'react-native';
import { t, useLanguage } from '../../constants/translations';
import { useAppTheme } from '../../constants/appTheme';
import { openSettings } from '../../store/settingsOverlayStore';

// הכותרות של הטאבים נבנות מחדש כשמחליפים שפה בהגדרות
export default function TabsLayout() {
  const lang = useLanguage();
  return <TabsLayoutContent key={lang} />;
}

function TabsLayoutContent() {
  const { colors } = useAppTheme();
  const backgroundColor = colors.chrome;
  const textColor = colors.text;

  return (
    <Tabs screenOptions={{
      headerShown: true,
      // רקע של הטאבים עצמם (בלי זה מוצג רקע לבן לרגע בחזרה ממסך אחר)
      sceneStyle: { backgroundColor: colors.background },
      
      // עיצוב תפריט הטאבים למטה
      tabBarStyle: {
        backgroundColor: backgroundColor,
        borderTopColor: colors.chromeBorder, // קו הפרדה עדין
      },
      tabBarActiveTintColor: textColor,
      tabBarInactiveTintColor: colors.tabInactive,

      // עיצוב הכותרת העליונה
      headerStyle: {
        backgroundColor: backgroundColor,
        shadowColor: 'transparent', // מסיר את הצללית למראה נקי
        elevation: 0, // מסיר צללית באנדרואיד
      },
      headerTintColor: textColor, // צבע הטקסט של הכותרת
      
      headerRight: () => (
        <Pressable onPress={openSettings} style={{ marginHorizontal: 15 }} hitSlop={12} accessibilityRole="button" accessibilityLabel="Settings">
          <Ionicons name="settings-outline" size={24} color={textColor} />
        </Pressable>
      )
    }}>
      <Tabs.Screen 
        name="index" 
        options={{ 
          title: t('alarm'),
          tabBarIcon: ({ color }) => <Ionicons name="alarm-outline" size={24} color={color as string} />
        }} 
      />
      <Tabs.Screen 
        name="timer" 
        options={{ 
          title: t('timer'),
          tabBarIcon: ({ color }) => <Ionicons name="timer-outline" size={24} color={color as string} />
        }} 
      />
      <Tabs.Screen 
        name="stopwatch" 
        options={{ 
          title: t('stopwatch'),
          tabBarIcon: ({ color }) => <Ionicons name="stopwatch-outline" size={24} color={color as string} />
        }} 
      />
      <Tabs.Screen 
        name="world-clock" 
        options={{ 
          title: t('worldClock'),
          tabBarIcon: ({ color }) => <Ionicons name="globe-outline" size={24} color={color as string} />
        }} 
      />
    </Tabs>
  );
}